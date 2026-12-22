import React from 'react';
import { RefreshCw, CheckCircle2, BookOpen, Clock } from 'lucide-react';
import type { KitabId } from '../types/mutun';
import type { ReviewQueueItem } from '../hooks/useHafidzStore';
import { MUSTAWA_LIST, READY_KITAB_LIST } from '../data';
import { formatRelativeDue } from '../utils/ankiSrs';

interface MurajaahViewProps {
  dueList: ReviewQueueItem[];
  upcomingList: ReviewQueueItem[];
  mutqinCount: number;
  totalMaqtha: number;
  nowTick: number;
  onOpenMaqtha: (kitabId: KitabId, maqthaId: string) => void;
  onStartFirstKitab: () => void;
}

export const MurajaahView: React.FC<MurajaahViewProps> = ({
  dueList,
  upcomingList,
  mutqinCount,
  totalMaqtha,
  nowTick,
  onOpenMaqtha,
  onStartFirstKitab,
}) => {
  return (
    <main className="space-y-5 px-5 pt-6 pb-28">
      <header className="space-y-1">
        <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-[var(--ink-primary)]">
          Muraja&apos;ah
        </h1>
        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          Halaman yang jatuh tempo atau ditandai <strong>Lupa</strong> / <strong>Ragu</strong> otomatis masuk antrean pengulangan berjarak.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[22px] theme-butter p-4">
          <p className="text-xs font-bold theme-butter-accent">Jatuh Tempo</p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--ink-primary)] tabular-nums">
            {dueList.length}
          </p>
        </div>
        <div className="rounded-[22px] theme-sage p-4">
          <p className="text-xs font-bold theme-sage-accent">Sudah Mutqin</p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--ink-primary)] tabular-nums">
            {mutqinCount}
            <span className="ml-1 text-xs font-semibold text-[var(--ink-secondary)]">
              /{totalMaqtha}
            </span>
          </p>
        </div>
      </div>

      {dueList.length === 0 ? (
        <section className="rounded-[24px] border border-[var(--border-soft)] bg-[var(--bg-surface)] p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full theme-sage theme-sage-accent">
            <CheckCircle2 aria-hidden="true" className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-extrabold text-[var(--ink-primary)]">
            Antrean Jatuh Tempo Bersih
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Belum ada halaman yang jatuh tempo sekarang. Nilai kekuatan hafalan tiap halaman di panel <strong>Jadwal Muraja&apos;ah</strong> ruang baca agar otomatis terjadwal.
          </p>
          <button
            type="button"
            onClick={onStartFirstKitab}
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#18191F] px-6 text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
          >
            <BookOpen aria-hidden="true" className="h-4 w-4" />
            <span>Buka Ruang Hafal</span>
          </button>
        </section>
      ) : (
        <section aria-label="Antrean muraja'ah jatuh tempo" className="space-y-3">
          <button
            type="button"
            onClick={() => onOpenMaqtha(dueList[0].kitabId, dueList[0].maqthaId)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#18191F] px-5 text-xs font-bold text-white transition active:scale-[0.98] dark:bg-[#C9B6FA] dark:text-[#18191F]"
          >
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            <span>Mulai Muraja&apos;ah ({dueList.length} Halaman)</span>
          </button>

          {dueList.map((item, idx) => {
            const isAgain = item.srs?.lastRating === 'again';
            return (
              <button
                key={item.maqthaId}
                type="button"
                onClick={() => onOpenMaqtha(item.kitabId, item.maqthaId)}
                className="flex min-h-16 w-full items-center justify-between gap-3 rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 text-left transition active:scale-[0.99] hover:border-[#6D55B3]/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                      isAgain
                        ? 'theme-again'
                        : 'theme-butter theme-butter-accent'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--ink-muted)] truncate">
                      {item.kitabTitle} • {item.bab}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)] truncate">
                      {item.judul}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      {item.srs
                        ? formatRelativeDue(item.srs.nextReviewAt, nowTick)
                        : `Ragu • Tikrar ${item.tikrar}×`}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    isAgain
                      ? 'theme-again'
                      : 'theme-butter theme-butter-accent'
                  }`}
                >
                  {isAgain ? 'Ulang' : 'Jatuh Tempo'}
                </span>
              </button>
            );
          })}
        </section>
      )}

      {upcomingList.length > 0 && (
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              Jadwal Mendatang
            </h2>
            <span className="text-xs font-semibold text-[var(--ink-muted)] tabular-nums">
              {upcomingList.length} halaman
            </span>
          </div>
          <div className="space-y-2">
            {upcomingList.map((item) => (
              <button
                key={item.maqthaId}
                type="button"
                onClick={() => onOpenMaqtha(item.kitabId, item.maqthaId)}
                className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[18px] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3 text-left transition active:scale-[0.99] hover:border-[#6D55B3]/40"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] truncate">
                    {item.kitabTitle} • {item.bab}
                  </p>
                  <p className="text-xs font-bold text-[var(--ink-primary)] truncate">
                    {item.judul}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="inline-flex items-center gap-1 rounded-full theme-lavender px-2.5 py-0.5 text-[11px] font-bold theme-lavender-accent tabular-nums">
                    <Clock aria-hidden="true" className="h-3 w-3" />
                    <span>
                      {item.srs ? formatRelativeDue(item.srs.nextReviewAt, nowTick) : ''}
                    </span>
                  </span>
                  {item.srs && item.srs.repetitions > 0 && (
                    <p className="mt-0.5 text-[10px] font-semibold text-[var(--ink-muted)] tabular-nums">
                      Rep {item.srs.repetitions}×
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2.5 pt-2">
        <h2 className="px-1 text-sm font-bold text-[var(--ink-primary)]">
          Muraja&apos;ah Bebas per Kitab
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {READY_KITAB_LIST.map((kitab) => {
            const mLabel =
              MUSTAWA_LIST.find((m) => m.id === kitab.mustawa)?.shortLabel ?? '';
            return (
              <button
                key={kitab.id}
                type="button"
                onClick={() => onOpenMaqtha(kitab.id, kitab.maqtha[0].id)}
                className="min-h-14 rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-surface)] p-3.5 text-left transition active:scale-95 hover:border-[#6D55B3]/40"
              >
                <span className="text-[11px] font-semibold text-[var(--ink-muted)]">
                  {mLabel}
                </span>
                <p
                  dir="rtl"
                  className="font-arabic mt-0.5 text-right text-base font-bold leading-snug text-[var(--ink-primary)] truncate"
                >
                  {kitab.arabicTitle}
                </p>
                <p className="mt-0.5 text-xs font-bold text-[var(--ink-secondary)] truncate">
                  {kitab.latinTitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
