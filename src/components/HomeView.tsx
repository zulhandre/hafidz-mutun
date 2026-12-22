import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Moon,
  Sun,
  Repeat,
  RefreshCw,
  Clock,
  User,
  Cloud,
  CloudOff,
} from 'lucide-react';
import {
  KITAB_LIST,
  MUSTAWA_LIST,
  READY_KITAB_LIST,
  findMaqtha,
} from '../data';
import type { KitabData, KitabId, LastOpened, MustawaId } from '../types/mutun';
import type { KitabStat, MustawaStat } from '../hooks/useHafidzStore';
import { BottomSheet } from './BottomSheet';

interface HomeViewProps {
  stats: {
    totalMaqtha: number;
    totalKitab: number;
    readyKitabCount: number;
    mutqinCount: number;
    raguCount: number;
    dueCount: number;
    belumCount: number;
    totalTikrar: number;
    overallPercent: number;
    perKitab: Record<KitabId, KitabStat>;
    perMustawa: Record<MustawaId, MustawaStat>;
  };
  lastOpened: LastOpened;
  darkMode: boolean;
  isSignedIn: boolean;
  syncState: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  onToggleDarkMode: () => void;
  onOpenKitab: (kitabId: KitabId, maqthaId?: string) => void;
  onOpenMurajaah: () => void;
  onOpenKitabList: () => void;
  onOpenAccount: () => void;
}

const THEME_CARD_CLASS: Record<string, string> = {
  sage: 'theme-sage',
  lavender: 'theme-lavender',
  butter: 'theme-butter',
  periwinkle: 'theme-periwinkle',
};

const THEME_ACCENT_CLASS: Record<string, string> = {
  sage: 'theme-sage-accent',
  lavender: 'theme-lavender-accent',
  butter: 'theme-butter-accent',
  periwinkle: 'theme-periwinkle-accent',
};

type FilterTab = 'semua' | MustawaId;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'semua', label: 'Semua' },
  { id: 'tamhidi', label: 'Tamhidi' },
  { id: 'mustawa-1', label: 'Mustawa 1' },
  { id: 'mustawa-2', label: 'Mustawa 2' },
  { id: 'mustawa-3', label: 'Mustawa 3' },
  { id: 'mustawa-4', label: 'Mustawa 4' },
  { id: 'pilihan', label: 'Matan Pilihan' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  stats,
  lastOpened,
  darkMode,
  isSignedIn,
  syncState,
  onToggleDarkMode,
  onOpenKitab,
  onOpenMurajaah,
  onOpenKitabList,
  onOpenAccount,
}) => {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('semua');
  const [plannedModalKitab, setPlannedModalKitab] = useState<KitabData | null>(null);

  const lastFound = findMaqtha(lastOpened.kitabId, lastOpened.maqthaId);
  const lastKitab = lastFound?.kitab ?? READY_KITAB_LIST[0];
  const lastMaqtha = lastFound?.maqtha ?? READY_KITAB_LIST[0].maqtha[0];

  const displayOrder: MustawaId[] = [
    'tamhidi',
    'mustawa-1',
    'mustawa-2',
    'mustawa-3',
    'mustawa-4',
    'pilihan',
  ];

  const visibleMustawaIds: MustawaId[] =
    activeFilter === 'semua' ? displayOrder : [activeFilter];

  const getMustawaMeta = (id: MustawaId) =>
    MUSTAWA_LIST.find((m) => m.id === id) ?? MUSTAWA_LIST[0];

  const handleCardClick = (kitab: KitabData) => {
    if (!kitab.ready) {
      setPlannedModalKitab(kitab);
      return;
    }
    const isLast = kitab.id === lastKitab.id;
    const targetMaqthaId = isLast ? lastMaqtha.id : kitab.maqtha[0].id;
    onOpenKitab(kitab.id, targetMaqthaId);
  };

  return (
    <main className="space-y-5 px-5 pt-5 pb-28">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl theme-lavender">
            <BookOpen aria-hidden="true" className="h-5 w-5 theme-lavender-accent" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-extrabold tracking-[-0.015em] text-[var(--ink-primary)] truncate">
              Hafidz Mutun
            </h1>
            <p className="text-xs text-[var(--ink-secondary)] truncate">
              Mutun Thalibil &apos;Ilmi
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={isSignedIn ? 'Akun dan status sinkronisasi' : 'Masuk akun atau cadangkan progres'}
            className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition active:scale-95 ${
              isSignedIn
                ? 'border-transparent theme-sage theme-sage-accent'
                : 'border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {isSignedIn ? (
              syncState === 'offline' ? (
                <CloudOff aria-hidden="true" className="h-[18px] w-[18px]" />
              ) : (
                <Cloud aria-hidden="true" className="h-[18px] w-[18px]" />
              )
            ) : (
              <User aria-hidden="true" className="h-[18px] w-[18px]" />
            )}
            {isSignedIn && (
              <span
                aria-hidden="true"
                className={`absolute top-2 right-2 h-2 w-2 rounded-full ring-2 ring-[var(--bg-canvas)] ${
                  syncState === 'error'
                    ? 'bg-rose-500'
                    : syncState === 'offline'
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                }`}
              />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition active:scale-95 hover:bg-[var(--bg-subtle)]"
          >
            {darkMode ? (
              <Sun aria-hidden="true" className="h-[18px] w-[18px]" />
            ) : (
              <Moon aria-hidden="true" className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
      </header>

      <section
        aria-label="Lanjutkan hafalan terakhir"
        className="rounded-[26px] theme-lavender p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold theme-lavender-accent">
            Lanjutkan Hafalan
          </span>
          <span className="text-xs font-bold theme-lavender-accent tabular-nums">
            {lastKitab.maqtha.findIndex((m) => m.id === lastMaqtha.id) + 1}/{lastKitab.maqtha.length}
          </span>
        </div>

        <p
          dir="rtl"
          className="font-arabic mt-3 text-right text-[24px] font-bold leading-[1.6] text-[var(--ink-primary)]"
        >
          {lastKitab.arabicTitle}
        </p>
        <h2 className="mt-1 text-lg font-extrabold leading-snug text-[var(--ink-primary)]">
          {lastKitab.latinTitle}
        </h2>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          {lastMaqtha.bab} • {lastMaqtha.judul}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenKitab(lastKitab.id, lastMaqtha.id)}
            className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#18191F] px-5 text-xs font-bold text-white transition active:scale-95 dark:bg-[#F5F5FA] dark:text-[#18191F]"
          >
            Lanjut Hafal
          </button>

          {stats.dueCount > 0 && (
            <button
              type="button"
              onClick={onOpenMurajaah}
              className="flex min-h-11 items-center gap-1.5 rounded-full theme-butter px-4 text-xs font-extrabold theme-butter-accent transition active:scale-95"
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Muraja&apos;ah ({stats.dueCount})</span>
            </button>
          )}
        </div>
      </section>

      <section aria-label="Ringkasan progres hafalan" className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenKitabList}
            className="rounded-[22px] theme-sage p-4 text-left transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface)] theme-sage-accent">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold text-[var(--ink-primary)]">Mutqin</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <div>
                <span className="text-[28px] font-extrabold leading-none tracking-tight text-[var(--ink-primary)] tabular-nums">
                  {stats.mutqinCount}
                </span>
                <span className="ml-1 text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
                  / {stats.totalMaqtha}
                </span>
              </div>
              <span className="text-xs font-bold theme-sage-accent tabular-nums">
                {stats.overallPercent}%
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenMurajaah}
            className="rounded-[22px] theme-butter p-4 text-left transition active:scale-[0.98]"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface)] theme-butter-accent">
                <Repeat aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold text-[var(--ink-primary)]">Tikrar</span>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <div>
                <span className="text-[28px] font-extrabold leading-none tracking-tight text-[var(--ink-primary)] tabular-nums">
                  {stats.totalTikrar}
                </span>
                <span className="ml-1 text-xs font-semibold text-[var(--ink-secondary)]">
                  kali
                </span>
              </div>
              {stats.dueCount > 0 && (
                <span className="text-xs font-bold theme-butter-accent tabular-nums">
                  {stats.dueCount} jatuh tempo
                </span>
              )}
            </div>
          </button>
        </div>
      </section>

      <section aria-label="Daftar kitab" className="space-y-4">
        <div
          role="tablist"
          aria-label="Filter Mustawa dan Matan Pilihan"
          className="flex gap-2 overflow-x-auto pb-1 no-scrollbar -mx-5 px-5"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.id)}
                className={`min-h-11 shrink-0 rounded-xl px-4 text-xs font-bold transition active:scale-95 ${
                  active
                    ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-soft)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-6">
          {visibleMustawaIds.map((mustawaId) => {
            const meta = getMustawaMeta(mustawaId);
            const kitabs = KITAB_LIST.filter((k) => k.mustawa === mustawaId);

            return (
              <div key={mustawaId} className="space-y-2.5">
                <div className="px-0.5">
                  <h2 className="text-base font-extrabold text-[var(--ink-primary)]">
                    {meta.title}
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {meta.subtitle}
                  </p>
                </div>

                <div className="space-y-3">
                  {kitabs.map((kitab) => {
                    const p = stats.perKitab[kitab.id];

                    if (!kitab.ready) {
                      return (
                        <button
                          key={kitab.id}
                          type="button"
                          onClick={() => handleCardClick(kitab)}
                          className="block w-full rounded-[22px] border border-dashed border-[var(--border-soft)] bg-[var(--bg-surface)] p-4 text-left transition active:scale-[0.99] hover:border-[#6D55B3]/50"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${THEME_CARD_CLASS[kitab.theme]} ${THEME_ACCENT_CLASS[kitab.theme]}`}
                              >
                                {kitab.order}
                              </span>
                              <span className="truncate text-xs font-semibold text-[var(--ink-secondary)]">
                                {kitab.plannedCountLabel}
                              </span>
                            </div>

                            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-secondary)]">
                              <Clock aria-hidden="true" className="h-3 w-3" />
                              <span>Segera</span>
                            </span>
                          </div>

                          <p
                            dir="rtl"
                            className="font-arabic mt-2.5 w-full text-right text-[21px] font-bold leading-[1.55] text-[var(--ink-primary)]"
                          >
                            {kitab.arabicTitle}
                          </p>
                          <h3 className="mt-0.5 text-[15px] font-bold text-[var(--ink-primary)]">
                            {kitab.latinTitle}
                          </h3>
                          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] truncate">
                            {kitab.author}
                          </p>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={kitab.id}
                        type="button"
                        onClick={() => handleCardClick(kitab)}
                        className={`block w-full rounded-[26px] p-5 text-left transition active:scale-[0.985] ${THEME_CARD_CLASS[kitab.theme]}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-surface)] text-sm font-extrabold tabular-nums ${THEME_ACCENT_CLASS[kitab.theme]}`}
                            >
                              {kitab.order}
                            </span>
                            <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                              {kitab.maqtha.length} Maqtha&apos;
                            </span>
                          </div>

                          <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1 text-xs font-bold text-[var(--ink-primary)] tabular-nums">
                            {p.mutqin}/{p.total} Mutqin
                          </span>
                        </div>

                        <p
                          dir="rtl"
                          className="font-arabic mt-3 text-right text-[23px] font-bold leading-[1.55] text-[var(--ink-primary)]"
                        >
                          {kitab.arabicTitle}
                        </p>
                        <h3 className="mt-0.5 text-[17px] font-extrabold tracking-[-0.01em] text-[var(--ink-primary)]">
                          {kitab.latinTitle}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {kitab.shortDesc}
                        </p>

                        <div className="mt-3.5 flex items-center gap-2.5">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface)]/80">
                            <div
                              className="h-full rounded-full bg-[#18191F] transition-all duration-300 dark:bg-[#F5F5FA]"
                              style={{ width: `${p.percent}%` }}
                            />
                          </div>
                          <span className="shrink-0 text-xs font-bold text-[var(--ink-secondary)] tabular-nums">
                            {p.percent}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <BottomSheet
        open={plannedModalKitab !== null}
        onClose={() => setPlannedModalKitab(null)}
        title={plannedModalKitab?.latinTitle ?? ''}
        subtitle={plannedModalKitab?.author ?? ''}
      >
        {plannedModalKitab && (
          <div className="space-y-4 pb-4">
            <div
              className={`rounded-[22px] p-5 text-center ${THEME_CARD_CLASS[plannedModalKitab.theme]}`}
            >
              <p
                dir="rtl"
                className="font-arabic text-2xl font-bold leading-snug text-[var(--ink-primary)]"
              >
                {plannedModalKitab.arabicTitle}
              </p>
              <p className="mt-2 text-xs font-semibold text-[var(--ink-secondary)]">
                Cakupan: {plannedModalKitab.plannedCountLabel}
              </p>
            </div>
            <p className="text-sm leading-relaxed text-[var(--ink-primary)]">
              {plannedModalKitab.shortDesc}
            </p>
            <div className="rounded-[18px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Matan ini sedang disiapkan bersama rujukan syarahnya ({plannedModalKitab.syarahBook}). Naskah berharakat, kamus kata, dan syarah lengkapnya akan segera tersedia untuk dihafal.
            </div>
            <button
              type="button"
              onClick={() => setPlannedModalKitab(null)}
              className="min-h-11 w-full rounded-full bg-[#18191F] text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
            >
              Tutup
            </button>
          </div>
        )}
      </BottomSheet>
    </main>
  );
};
