import { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  AnkiSrsData,
  HafalanStatus,
  HafidzStoreState,
  KitabId,
  MaqthaProgress,
  UserSettings,
} from '../types/mutun';
import { DEFAULT_SETTINGS, type StoreMutation } from './useHafidzStore';
import { findMaqtha } from '../data';

export type SyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

interface RemoteProfileRow {
  user_id: string;
  display_name: string | null;
  last_opened_kitab_id: string | null;
  last_opened_maqtha_id: string | null;
  settings: Partial<UserSettings> | null;
  client_updated_at: number | null;
}

interface RemoteProgressRow {
  user_id: string;
  maqtha_id: string;
  status: string;
  tikrar: number;
  hasyiyah: string;
  srs: AnkiSrsData | null;
  client_updated_at: number | null;
}

export interface AuthActionResult {
  ok: boolean;
  needsEmailConfirm?: boolean;
  message: string;
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau kata sandi belum cocok. Periksa kembali lalu coba lagi.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Buka kotak masuk atau folder spam email kamu untuk klik tautan verifikasi.';
  }
  if (lower.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan pindah ke tab Masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal 6 karakter.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.';
  }
  return message;
}

function hasProgressData(p: MaqthaProgress): boolean {
  return (
    p.status !== 'belum' ||
    p.tikrar > 0 ||
    p.hasyiyah.trim().length > 0 ||
    Boolean(p.srs)
  );
}

export function useCloudSync(
  store: HafidzStoreState,
  lastMutation: StoreMutation | null,
  replaceStoreFromSync: (next: HafidzStoreState) => void
) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const storeRef = useRef(store);
  storeRef.current = store;

  const dirtyMaqthaRef = useRef<Set<string>>(new Set());
  const dirtyProfileRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<number | null>(null);
  const syncingRef = useRef<boolean>(false);
  const initialSyncedUserRef = useRef<string | null>(null);

  const buildProgressPayload = useCallback(
    (userId: string, ids: string[], currentStore: HafidzStoreState) => {
      const rows: Array<{
        user_id: string;
        maqtha_id: string;
        status: HafalanStatus;
        tikrar: number;
        hasyiyah: string;
        srs: AnkiSrsData | null;
        client_updated_at: number;
      }> = [];

      for (const maqthaId of ids) {
        const entry = currentStore.progress[maqthaId];
        if (!entry) continue;
        rows.push({
          user_id: userId,
          maqtha_id: maqthaId,
          status: entry.status,
          tikrar: Math.max(0, Math.floor(entry.tikrar || 0)),
          hasyiyah: entry.hasyiyah ?? '',
          srs: entry.srs ?? null,
          client_updated_at: entry.updatedAt ?? Date.now(),
        });
      }
      return rows;
    },
    []
  );

  const flushDirty = useCallback(
    async (activeUser: User) => {
      if (!supabase) return;
      if (!navigator.onLine) {
        setSyncState('offline');
        return;
      }

      const dirtyIds = Array.from(dirtyMaqthaRef.current);
      const shouldPushProfile = dirtyProfileRef.current;
      if (dirtyIds.length === 0 && !shouldPushProfile) return;
      if (syncingRef.current) return;

      syncingRef.current = true;
      setSyncState('syncing');
      setSyncError(null);

      try {
        const snap = storeRef.current;

        if (shouldPushProfile) {
          const { error: profileErr } = await supabase.from('user_profiles').upsert(
            {
              user_id: activeUser.id,
              display_name:
                typeof activeUser.user_metadata?.display_name === 'string'
                  ? activeUser.user_metadata.display_name
                  : null,
              last_opened_kitab_id: snap.lastOpened.kitabId,
              last_opened_maqtha_id: snap.lastOpened.maqthaId,
              settings: snap.settings,
              client_updated_at: snap.profileUpdatedAt ?? Date.now(),
            },
            { onConflict: 'user_id' }
          );
          if (profileErr) throw profileErr;
          dirtyProfileRef.current = false;
        }

        if (dirtyIds.length > 0) {
          const rows = buildProgressPayload(activeUser.id, dirtyIds, snap);
          if (rows.length > 0) {
            const { error: progErr } = await supabase
              .from('maqtha_progress')
              .upsert(rows, { onConflict: 'user_id,maqtha_id' });
            if (progErr) throw progErr;
          }
          for (const id of dirtyIds) {
            dirtyMaqthaRef.current.delete(id);
          }
        }

        setLastSyncedAt(Date.now());
        setSyncState('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan data';
        setSyncError(msg);
        setSyncState(navigator.onLine ? 'error' : 'offline');
      } finally {
        syncingRef.current = false;
      }
    },
    [buildProgressPayload]
  );

  const pullAndMerge = useCallback(
    async (activeUser: User) => {
      if (!supabase) return;
      if (!navigator.onLine) {
        setSyncState('offline');
        return;
      }
      if (syncingRef.current) return;

      syncingRef.current = true;
      setSyncState('syncing');
      setSyncError(null);

      try {
        const [{ data: profileData, error: profileErr }, { data: progressData, error: progErr }] =
          await Promise.all([
            supabase
              .from('user_profiles')
              .select(
                'user_id, display_name, last_opened_kitab_id, last_opened_maqtha_id, settings, client_updated_at'
              )
              .eq('user_id', activeUser.id)
              .maybeSingle<RemoteProfileRow>(),
            supabase
              .from('maqtha_progress')
              .select('user_id, maqtha_id, status, tikrar, hasyiyah, srs, client_updated_at')
              .eq('user_id', activeUser.id)
              .returns<RemoteProgressRow[]>(),
          ]);

        if (profileErr) throw profileErr;
        if (progErr) throw progErr;

        const local = storeRef.current;
        const mergedProgress: Record<string, MaqthaProgress> = { ...local.progress };
        const toPushIds: string[] = [];

        const remoteMap = new Map<string, RemoteProgressRow>();
        for (const row of progressData ?? []) {
          remoteMap.set(row.maqtha_id, row);
        }

        for (const [maqthaId, remote] of remoteMap.entries()) {
          const localEntry = local.progress[maqthaId];
          const remoteTs = remote.client_updated_at ?? 0;
          const localTs = localEntry?.updatedAt ?? 0;

          if (!localEntry || remoteTs > localTs) {
            const validStatus: HafalanStatus =
              remote.status === 'mutqin' || remote.status === 'ragu'
                ? remote.status
                : 'belum';
            mergedProgress[maqthaId] = {
              status: validStatus,
              tikrar: Math.max(0, remote.tikrar ?? 0),
              hasyiyah: remote.hasyiyah ?? '',
              ...(remote.srs ? { srs: remote.srs } : {}),
              updatedAt: remoteTs,
            };
          } else if (localTs > remoteTs) {
            toPushIds.push(maqthaId);
          }
        }

        for (const [maqthaId, localEntry] of Object.entries(local.progress)) {
          if (!remoteMap.has(maqthaId) && hasProgressData(localEntry)) {
            toPushIds.push(maqthaId);
          }
        }

        const localProfileTs = local.profileUpdatedAt ?? 0;
        const remoteProfileTs = profileData?.client_updated_at ?? 0;
        let mergedLastOpened = local.lastOpened;
        let mergedSettings = local.settings;
        let mergedProfileTs = localProfileTs;
        let shouldPushProfile = !profileData || localProfileTs > remoteProfileTs;

        if (profileData && remoteProfileTs > localProfileTs) {
          if (
            profileData.last_opened_kitab_id &&
            profileData.last_opened_maqtha_id &&
            findMaqtha(
              profileData.last_opened_kitab_id as KitabId,
              profileData.last_opened_maqtha_id
            )
          ) {
            mergedLastOpened = {
              kitabId: profileData.last_opened_kitab_id as KitabId,
              maqthaId: profileData.last_opened_maqtha_id,
            };
          }
          if (profileData.settings && typeof profileData.settings === 'object') {
            mergedSettings = {
              ...DEFAULT_SETTINGS,
              ...local.settings,
              ...profileData.settings,
            };
          }
          mergedProfileTs = remoteProfileTs;
          shouldPushProfile = false;
        }

        const mergedStore: HafidzStoreState = {
          progress: mergedProgress,
          lastOpened: mergedLastOpened,
          settings: mergedSettings,
          profileUpdatedAt: mergedProfileTs,
        };

        replaceStoreFromSync(mergedStore);

        if (shouldPushProfile) {
          const { error: upsertProfErr } = await supabase.from('user_profiles').upsert(
            {
              user_id: activeUser.id,
              display_name:
                typeof activeUser.user_metadata?.display_name === 'string'
                  ? activeUser.user_metadata.display_name
                  : null,
              last_opened_kitab_id: mergedStore.lastOpened.kitabId,
              last_opened_maqtha_id: mergedStore.lastOpened.maqthaId,
              settings: mergedStore.settings,
              client_updated_at: mergedStore.profileUpdatedAt || Date.now(),
            },
            { onConflict: 'user_id' }
          );
          if (upsertProfErr) throw upsertProfErr;
        }

        if (toPushIds.length > 0) {
          const rows = buildProgressPayload(activeUser.id, toPushIds, mergedStore);
          if (rows.length > 0) {
            const { error: upsertProgErr } = await supabase
              .from('maqtha_progress')
              .upsert(rows, { onConflict: 'user_id,maqtha_id' });
            if (upsertProgErr) throw upsertProgErr;
          }
        }

        dirtyMaqthaRef.current.clear();
        dirtyProfileRef.current = false;
        setLastSyncedAt(Date.now());
        setSyncState('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi cloud';
        setSyncError(msg);
        setSyncState(navigator.onLine ? 'error' : 'offline');
      } finally {
        syncingRef.current = false;
      }
    },
    [buildProgressPayload, replaceStoreFromSync]
  );

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (user) {
        void flushDirty(user);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (user) {
        setSyncState('offline');
      }
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user, flushDirty]);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ?? null);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (!nextUser) {
        initialSyncedUserRef.current = null;
        dirtyMaqthaRef.current.clear();
        dirtyProfileRef.current = false;
        setSyncState('idle');
        setLastSyncedAt(null);
        setSyncError(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    if (initialSyncedUserRef.current === user.id) return;
    initialSyncedUserRef.current = user.id;
    void pullAndMerge(user);
  }, [user, pullAndMerge]);

  useEffect(() => {
    if (!lastMutation || !user) return;

    if (lastMutation.type === 'maqtha') {
      dirtyMaqthaRef.current.add(lastMutation.maqthaId);
    } else if (lastMutation.type === 'profile') {
      dirtyProfileRef.current = true;
    } else if (lastMutation.type === 'full') {
      dirtyProfileRef.current = true;
      for (const id of Object.keys(storeRef.current.progress)) {
        dirtyMaqthaRef.current.add(id);
      }
    }

    if (!navigator.onLine) {
      setSyncState('offline');
      return;
    }

    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void flushDirty(user);
    }, 1200);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [lastMutation, user, flushDirty]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, message: 'Konfigurasi cloud belum aktif.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        return {
          ok: false,
          needsEmailConfirm: error.message.toLowerCase().includes('email not confirmed'),
          message: translateAuthError(error.message),
        };
      }
      return { ok: true, message: 'Berhasil masuk. Progres hafalan sedang disinkronkan.' };
    },
    []
  );

  const signUpWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string
    ): Promise<AuthActionResult> => {
      if (!supabase) {
        return { ok: false, message: 'Konfigurasi cloud belum aktif.' };
      }
      const cleanName = displayName?.trim();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin + window.location.pathname,
          ...(cleanName ? { data: { display_name: cleanName } } : {}),
        },
      });
      if (error) {
        return { ok: false, message: translateAuthError(error.message) };
      }
      if (data.session) {
        return {
          ok: true,
          message: 'Akun aktif! Progres hafalanmu mulai tersimpan otomatis ke cloud.',
        };
      }
      return {
        ok: true,
        needsEmailConfirm: true,
        message:
          'Akun berhasil dibuat. Cek kotak masuk (atau folder spam) email kamu untuk klik tautan konfirmasi, lalu kembali masuk.',
      };
    },
    []
  );

  const resendConfirmationEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { ok: false, message: 'Konfigurasi cloud belum aktif.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
    });
    if (error) {
      return { ok: false, message: translateAuthError(error.message) };
    }
    return {
      ok: true,
      message: 'Tautan konfirmasi telah dikirim ulang. Silakan cek email kamu.',
    };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    if (user && navigator.onLine) {
      await flushDirty(user);
    }
    await supabase.auth.signOut();
  }, [user, flushDirty]);

  const syncNow = useCallback(async () => {
    if (!user) return;
    if (dirtyMaqthaRef.current.size > 0 || dirtyProfileRef.current) {
      await flushDirty(user);
    }
    await pullAndMerge(user);
  }, [user, flushDirty, pullAndMerge]);

  return {
    isConfigured: isSupabaseConfigured,
    user,
    authLoading,
    syncState,
    lastSyncedAt,
    syncError,
    isOnline,
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    signOut,
    syncNow,
  };
}
