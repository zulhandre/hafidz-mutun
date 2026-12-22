import { useState, useEffect, useCallback, useMemo } from 'react';
import type {
  AnkiRating,
  AnkiSrsData,
  HafalanStatus,
  HafidzStoreState,
  KitabId,
  MaqthaProgress,
  MustawaId,
  UserSettings,
} from '../types/mutun';
import {
  KITAB_LIST,
  MUSTAWA_LIST,
  READY_KITAB_LIST,
  TOTAL_MAQTHA_COUNT,
  findMaqtha,
} from '../data';
import {
  applyAnkiRating,
  applyCustomAnkiSchedule,
  isMaqthaDue,
} from '../utils/ankiSrs';

const STORAGE_KEY = 'hafidz_mutun_mustawa1_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  showHarakat: true,
  showTranslation: true,
  showInterlinear: false,
  darkMode: false,
  arabicFontSize: 28,
  tikrarTarget: 10,
  autoAdvance: false,
  layoutMode: 'kutaib',
};

export const DEFAULT_PROGRESS: MaqthaProgress = {
  status: 'belum',
  tikrar: 0,
  hasyiyah: '',
};

export type StoreMutation =
  | { type: 'maqtha'; maqthaId: string; ts: number }
  | { type: 'profile'; ts: number }
  | { type: 'full'; ts: number };

function createInitialState(): HafidzStoreState {
  const firstKitab = READY_KITAB_LIST[0] ?? KITAB_LIST[0];
  const firstMaqtha = firstKitab.maqtha[0];
  return {
    progress: {},
    lastOpened: {
      kitabId: firstKitab.id,
      maqthaId: firstMaqtha?.id ?? 'nq-01',
    },
    settings: DEFAULT_SETTINGS,
  };
}

function loadStore(): HafidzStoreState {
  const fallback = createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<HafidzStoreState>;
    const validLast =
      parsed.lastOpened && findMaqtha(parsed.lastOpened.kitabId, parsed.lastOpened.maqthaId)
        ? parsed.lastOpened
        : fallback.lastOpened;

    return {
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      lastOpened: validLast,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      profileUpdatedAt:
        typeof parsed.profileUpdatedAt === 'number' ? parsed.profileUpdatedAt : 0,
    };
  } catch {
    return fallback;
  }
}

export interface KitabStat {
  total: number;
  mutqin: number;
  ragu: number;
  tikrar: number;
  percent: number;
}

export interface MustawaStat {
  totalKitab: number;
  readyKitab: number;
  totalMaqtha: number;
  mutqin: number;
  ragu: number;
  percent: number;
}

export interface ReviewQueueItem {
  kitabId: KitabId;
  kitabTitle: string;
  maqthaId: string;
  bab: string;
  judul: string;
  tikrar: number;
  status: HafalanStatus;
  srs?: AnkiSrsData;
}

export function useHafidzStore() {
  const [store, setStore] = useState<HafidzStoreState>(() => loadStore());
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [lastMutation, setLastMutation] = useState<StoreMutation | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [store]);

  useEffect(() => {
    const root = document.documentElement;
    if (store.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [store.settings.darkMode]);

  const getMaqthaProgress = useCallback(
    (maqthaId: string): MaqthaProgress => {
      return store.progress[maqthaId] ?? DEFAULT_PROGRESS;
    },
    [store.progress]
  );

  const setStatus = useCallback((maqthaId: string, status: HafalanStatus) => {
    const now = Date.now();
    setStore((prev) => ({
      ...prev,
      progress: {
        ...prev.progress,
        [maqthaId]: {
          ...(prev.progress[maqthaId] ?? DEFAULT_PROGRESS),
          status,
          updatedAt: now,
        },
      },
    }));
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const rateAnki = useCallback((maqthaId: string, rating: AnkiRating) => {
    const now = Date.now();
    setNowTick(now);
    setStore((prev) => {
      const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
      const { srs, suggestedStatus } = applyAnkiRating(current.srs, rating, now);
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [maqthaId]: {
            ...current,
            status: suggestedStatus,
            srs,
            updatedAt: now,
          },
        },
      };
    });
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const scheduleAnkiCustom = useCallback(
    (maqthaId: string, amount: number, unit: 'jam' | 'hari') => {
      const now = Date.now();
      setNowTick(now);
      setStore((prev) => {
        const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
        const { srs, suggestedStatus } = applyCustomAnkiSchedule(
          current.srs,
          amount,
          unit,
          now
        );
        return {
          ...prev,
          progress: {
            ...prev.progress,
            [maqthaId]: {
              ...current,
              status: suggestedStatus,
              srs,
              updatedAt: now,
            },
          },
        };
      });
      setLastMutation({ type: 'maqtha', maqthaId, ts: now });
    },
    []
  );

  const resetAnkiSchedule = useCallback((maqthaId: string) => {
    const now = Date.now();
    setStore((prev) => {
      const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
      const { srs: _removed, ...rest } = current;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [maqthaId]: {
            ...rest,
            updatedAt: now,
          },
        },
      };
    });
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const incrementTikrar = useCallback((maqthaId: string) => {
    const now = Date.now();
    setStore((prev) => {
      const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [maqthaId]: {
            ...current,
            tikrar: current.tikrar + 1,
            updatedAt: now,
          },
        },
      };
    });
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const resetTikrar = useCallback((maqthaId: string) => {
    const now = Date.now();
    setStore((prev) => {
      const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [maqthaId]: {
            ...current,
            tikrar: 0,
            updatedAt: now,
          },
        },
      };
    });
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const setHasyiyah = useCallback((maqthaId: string, hasyiyah: string) => {
    const now = Date.now();
    setStore((prev) => {
      const current = prev.progress[maqthaId] ?? DEFAULT_PROGRESS;
      return {
        ...prev,
        progress: {
          ...prev.progress,
          [maqthaId]: {
            ...current,
            hasyiyah,
            updatedAt: now,
          },
        },
      };
    });
    setLastMutation({ type: 'maqtha', maqthaId, ts: now });
  }, []);

  const setLastOpened = useCallback((kitabId: KitabId, maqthaId: string) => {
    const now = Date.now();
    setStore((prev) => {
      if (prev.lastOpened.kitabId === kitabId && prev.lastOpened.maqthaId === maqthaId) {
        return prev;
      }
      return {
        ...prev,
        lastOpened: { kitabId, maqthaId },
        profileUpdatedAt: now,
      };
    });
    setLastMutation({ type: 'profile', ts: now });
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    const now = Date.now();
    setStore((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
      profileUpdatedAt: now,
    }));
    setLastMutation({ type: 'profile', ts: now });
  }, []);

  /**
   * Terapkan store hasil merge dari cloud tanpa memicu loop push balik.
   */
  const replaceStoreFromSync = useCallback((next: HafidzStoreState) => {
    setStore(next);
    setNowTick(Date.now());
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(
      {
        app: 'hafidz-mutun',
        version: 1,
        exportedAt: new Date().toISOString(),
        data: store,
      },
      null,
      2
    );
  }, [store]);

  const importBackupJson = useCallback(
    (rawText: string): { ok: boolean; count?: number; message: string } => {
      try {
        type BackupPayload = {
          progress?: Record<string, MaqthaProgress>;
          lastOpened?: HafidzStoreState['lastOpened'];
          settings?: Partial<UserSettings>;
        };
        const parsed = JSON.parse(rawText) as {
          app?: string;
          data?: BackupPayload;
        } & BackupPayload;

        const payload: BackupPayload =
          parsed && typeof parsed === 'object' && parsed.data ? parsed.data : parsed;

        if (!payload || typeof payload !== 'object' || typeof payload.progress !== 'object') {
          return {
            ok: false,
            message: 'Format file backup tidak dikenali. Pilih file JSON ekspor Hafidz Mutun.',
          };
        }

        const now = Date.now();
        const sanitizedProgress: Record<string, MaqthaProgress> = {};
        let count = 0;

        for (const [id, entry] of Object.entries(payload.progress)) {
          if (!entry || typeof entry !== 'object') continue;
          const validStatus: HafalanStatus =
            entry.status === 'mutqin' || entry.status === 'ragu' ? entry.status : 'belum';
          sanitizedProgress[id] = {
            status: validStatus,
            tikrar: typeof entry.tikrar === 'number' && entry.tikrar >= 0 ? Math.floor(entry.tikrar) : 0,
            hasyiyah: typeof entry.hasyiyah === 'string' ? entry.hasyiyah : '',
            ...(entry.srs && typeof entry.srs === 'object' ? { srs: entry.srs } : {}),
            updatedAt: typeof entry.updatedAt === 'number' ? entry.updatedAt : now,
          };
          count += 1;
        }

        setStore((prev) => {
          const mergedProgress = { ...prev.progress, ...sanitizedProgress };
          const validLast =
            payload.lastOpened &&
            findMaqtha(payload.lastOpened.kitabId, payload.lastOpened.maqthaId)
              ? payload.lastOpened
              : prev.lastOpened;
          return {
            progress: mergedProgress,
            lastOpened: validLast,
            settings: {
              ...DEFAULT_SETTINGS,
              ...prev.settings,
              ...(payload.settings ?? {}),
            },
            profileUpdatedAt: now,
          };
        });
        setNowTick(now);
        setLastMutation({ type: 'full', ts: now });

        return {
          ok: true,
          count,
          message: `Berhasil memulihkan ${count} catatan progres hafalan.`,
        };
      } catch {
        return {
          ok: false,
          message: 'File backup gagal dibaca. Pastikan file berupa JSON yang valid.',
        };
      }
    },
    []
  );

  const stats = useMemo(() => {
    let mutqinCount = 0;
    let raguCount = 0;
    let totalTikrar = 0;

    const perKitab = {} as Record<KitabId, KitabStat>;
    const perMustawa = {} as Record<MustawaId, MustawaStat>;

    for (const m of MUSTAWA_LIST) {
      perMustawa[m.id] = {
        totalKitab: 0,
        readyKitab: 0,
        totalMaqtha: 0,
        mutqin: 0,
        ragu: 0,
        percent: 0,
      };
    }

    const dueList: ReviewQueueItem[] = [];
    const upcomingList: ReviewQueueItem[] = [];

    for (const kitab of KITAB_LIST) {
      const bucket: KitabStat = {
        total: kitab.maqtha.length,
        mutqin: 0,
        ragu: 0,
        tikrar: 0,
        percent: 0,
      };

      const mBucket = perMustawa[kitab.mustawa];
      mBucket.totalKitab += 1;
      if (kitab.ready) mBucket.readyKitab += 1;
      mBucket.totalMaqtha += kitab.maqtha.length;

      for (const m of kitab.maqtha) {
        const p = store.progress[m.id];
        if (!p) continue;
        totalTikrar += p.tikrar;
        bucket.tikrar += p.tikrar;
        if (p.status === 'mutqin') {
          mutqinCount += 1;
          bucket.mutqin += 1;
          mBucket.mutqin += 1;
        } else if (p.status === 'ragu') {
          raguCount += 1;
          bucket.ragu += 1;
          mBucket.ragu += 1;
        }

        const item: ReviewQueueItem = {
          kitabId: kitab.id,
          kitabTitle: kitab.latinTitle,
          maqthaId: m.id,
          bab: m.bab,
          judul: m.judul,
          tikrar: p.tikrar,
          status: p.status,
          srs: p.srs,
        };

        if (isMaqthaDue(p, nowTick)) {
          dueList.push(item);
        } else if (p.srs && p.srs.nextReviewAt > nowTick) {
          upcomingList.push(item);
        }
      }

      bucket.percent = bucket.total > 0 ? Math.round((bucket.mutqin / bucket.total) * 100) : 0;
      perKitab[kitab.id] = bucket;
    }

    // Urutkan jatuh tempo: Lupa/overdue terlama di paling atas
    dueList.sort((a, b) => {
      const aAgain = a.srs?.lastRating === 'again' ? 0 : 1;
      const bAgain = b.srs?.lastRating === 'again' ? 0 : 1;
      if (aAgain !== bAgain) return aAgain - bAgain;
      const aDue = a.srs?.nextReviewAt ?? 0;
      const bDue = b.srs?.nextReviewAt ?? 0;
      return aDue - bDue;
    });

    upcomingList.sort(
      (a, b) => (a.srs?.nextReviewAt ?? Infinity) - (b.srs?.nextReviewAt ?? Infinity)
    );

    for (const m of MUSTAWA_LIST) {
      const mb = perMustawa[m.id];
      mb.percent = mb.totalMaqtha > 0 ? Math.round((mb.mutqin / mb.totalMaqtha) * 100) : 0;
    }

    const overallPercent =
      TOTAL_MAQTHA_COUNT > 0 ? Math.round((mutqinCount / TOTAL_MAQTHA_COUNT) * 100) : 0;

    return {
      totalMaqtha: TOTAL_MAQTHA_COUNT,
      totalKitab: KITAB_LIST.length,
      readyKitabCount: READY_KITAB_LIST.length,
      mutqinCount,
      raguCount,
      belumCount: TOTAL_MAQTHA_COUNT - mutqinCount - raguCount,
      totalTikrar,
      overallPercent,
      perKitab,
      perMustawa,
      dueList,
      upcomingList,
      dueCount: dueList.length,
      scheduledCount: upcomingList.length,
      nowTick,
    };
  }, [store.progress, nowTick]);

  return {
    store,
    stats,
    lastMutation,
    getMaqthaProgress,
    setStatus,
    rateAnki,
    scheduleAnkiCustom,
    resetAnkiSchedule,
    incrementTikrar,
    resetTikrar,
    setHasyiyah,
    setLastOpened,
    updateSettings,
    replaceStoreFromSync,
    exportBackupJson,
    importBackupJson,
  };
}
