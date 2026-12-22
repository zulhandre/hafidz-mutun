import React, { useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Mail,
} from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { AuthActionResult, SyncState } from '../hooks/useCloudSync';

interface AccountSheetProps {
  open: boolean;
  onClose: () => void;
  isConfigured: boolean;
  user: User | null;
  syncState: SyncState;
  lastSyncedAt: number | null;
  syncError: string | null;
  isOnline: boolean;
  onSignIn: (email: string, password: string) => Promise<AuthActionResult>;
  onSignUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<AuthActionResult>;
  onResendConfirm: (email: string) => Promise<AuthActionResult>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
}

export const AccountSheet: React.FC<AccountSheetProps> = ({
  open,
  onClose,
  isConfigured,
  user,
  syncState,
  syncError,
  isOnline,
  onSignIn,
  onSignUp,
  onResendConfirm,
  onSignOut,
  onSyncNow,
}) => {
  const [authTab, setAuthTab] = useState<'masuk' | 'daftar'>('masuk');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authNotice, setAuthNotice] = useState<{
    type: 'success' | 'error';
    text: string;
    canResend?: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthNotice(null);

    if (!email.trim() || !email.includes('@')) {
      setAuthNotice({ type: 'error', text: 'Masukkan alamat email yang valid.' });
      return;
    }
    if (password.length < 6) {
      setAuthNotice({ type: 'error', text: 'Kata sandi minimal 6 karakter.' });
      return;
    }

    setSubmitting(true);
    try {
      const res =
        authTab === 'masuk'
          ? await onSignIn(email, password)
          : await onSignUp(email, password, displayName);

      if (res.ok) {
        if (!res.needsEmailConfirm) {
          setPassword('');
          onClose();
        } else {
          setAuthNotice({
            type: 'success',
            text: res.message,
            canResend: true,
          });
        }
      } else {
        setAuthNotice({
          type: 'error',
          text: res.message,
          canResend: res.needsEmailConfirm,
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await onResendConfirm(email);
      setAuthNotice({
        type: res.ok ? 'success' : 'error',
        text: res.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const userName =
    (typeof user?.user_metadata?.display_name === 'string' &&
      user.user_metadata.display_name.trim()) ||
    user?.email?.split('@')[0] ||
    'Akun';

  const initial = userName.slice(0, 1).toUpperCase();

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={user ? 'Akun' : authTab === 'masuk' ? 'Masuk' : 'Daftar'}
    >
      <div className="space-y-4 pb-4">
        {!isConfigured ? (
          <p className="text-sm text-[var(--ink-secondary)]">
            Layanan akun sedang tidak tersedia.
          </p>
        ) : user ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full theme-lavender text-sm font-extrabold theme-lavender-accent">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--ink-primary)] truncate">
                    {userName}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                  !isOnline || syncState === 'offline'
                    ? 'theme-butter theme-butter-accent'
                    : syncState === 'error'
                      ? 'theme-again'
                      : 'theme-sage theme-sage-accent'
                }`}
              >
                {!isOnline || syncState === 'offline' ? (
                  <CloudOff aria-hidden="true" className="h-3 w-3" />
                ) : (
                  <Cloud aria-hidden="true" className="h-3 w-3" />
                )}
                <span>
                  {syncState === 'syncing'
                    ? 'Menyimpan...'
                    : !isOnline || syncState === 'offline'
                      ? 'Offline'
                      : syncState === 'error'
                        ? 'Gagal'
                        : 'Tersimpan'}
                </span>
              </span>
            </div>

            {syncError && (
              <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                {syncError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={syncState === 'syncing' || !isOnline}
                onClick={() => void onSyncNow()}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-4 text-xs font-bold text-[var(--ink-primary)] transition active:scale-95 disabled:opacity-50"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 ${syncState === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>Sinkronkan</span>
              </button>

              <button
                type="button"
                onClick={() => void onSignOut()}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#18191F] px-4 text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
              >
                <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div
              role="tablist"
              aria-label="Masuk atau Daftar"
              className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-subtle)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'masuk'}
                onClick={() => {
                  setAuthTab('masuk');
                  setAuthNotice(null);
                }}
                className={`min-h-11 rounded-xl text-xs font-bold transition ${
                  authTab === 'masuk'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authTab === 'daftar'}
                onClick={() => {
                  setAuthTab('daftar');
                  setAuthNotice(null);
                }}
                className={`min-h-11 rounded-xl text-xs font-bold transition ${
                  authTab === 'daftar'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Daftar
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {authTab === 'daftar' && (
                <div>
                  <label
                    htmlFor="acc-name"
                    className="mb-1 block text-xs font-bold text-[var(--ink-primary)]"
                  >
                    Nama
                  </label>
                  <input
                    id="acc-name"
                    type="text"
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Nama kamu"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#6D55B3] focus-visible:ring-2 focus-visible:ring-[#6D55B3]/35 focus-visible:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="acc-email"
                  className="mb-1 block text-xs font-bold text-[var(--ink-primary)]"
                >
                  Email
                </label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#6D55B3] focus-visible:ring-2 focus-visible:ring-[#6D55B3]/35 focus-visible:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="acc-pass"
                  className="mb-1 block text-xs font-bold text-[var(--ink-primary)]"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="acc-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={authTab === 'masuk' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="min-h-11 w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] pr-11 pl-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#6D55B3] focus-visible:ring-2 focus-visible:ring-[#6D55B3]/35 focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                    className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-[var(--ink-secondary)]"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="h-4 w-4" />
                    ) : (
                      <Eye aria-hidden="true" className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {authNotice && (
                <div
                  role="status"
                  className={`rounded-xl px-3.5 py-2.5 text-xs leading-relaxed font-medium ${
                    authNotice.type === 'success'
                      ? 'theme-sage theme-sage-accent'
                      : 'theme-again'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {authNotice.type === 'success' ? (
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{authNotice.text}</span>
                  </div>
                  {authNotice.canResend && (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleResend()}
                      className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] px-3.5 text-xs font-bold text-[var(--ink-primary)]"
                    >
                      <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                      <span>Kirim ulang email</span>
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="min-h-11 w-full rounded-full bg-[#18191F] text-sm font-bold text-white transition active:scale-95 disabled:opacity-50 dark:bg-[#C9B6FA] dark:text-[#18191F]"
              >
                {submitting
                  ? 'Memproses...'
                  : authTab === 'masuk'
                    ? 'Masuk'
                    : 'Daftar'}
              </button>
            </form>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
