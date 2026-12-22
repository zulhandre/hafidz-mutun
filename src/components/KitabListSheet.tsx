import React, { useState, useEffect } from 'react';
import { CheckCircle2, HelpCircle, Circle } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { MUSTAWA_LIST, READY_KITAB_LIST, TOTAL_MAQTHA_COUNT } from '../data';
import type { HafalanStatus, KitabId, MaqthaProgress } from '../types/mutun';

interface KitabListSheetProps {
  open: boolean;
  onClose: () => void;
  currentKitabId: KitabId;
  currentMaqthaId: string;
  getMaqthaProgress: (maqthaId: string) => MaqthaProgress;
  onSelectMaqtha: (kitabId: KitabId, maqthaId: string) => void;
}

export const KitabListSheet: React.FC<KitabListSheetProps> = ({
  open,
  onClose,
  currentKitabId,
  currentMaqthaId,
  getMaqthaProgress,
  onSelectMaqtha,
}) => {
  const [selectedKitabId, setSelectedKitabId] = useState<KitabId>(currentKitabId);
  const [filterMode, setFilterMode] = useState<'semua' | 'murajaah'>('semua');

  useEffect(() => {
    if (open) {
      setSelectedKitabId(currentKitabId);
    }
  }, [open, currentKitabId]);

  const activeKitab =
    READY_KITAB_LIST.find((k) => k.id === selectedKitabId) ?? READY_KITAB_LIST[0];

  const activeMustawaLabel =
    MUSTAWA_LIST.find((m) => m.id === activeKitab.mustawa)?.shortLabel ?? '';

  const filteredList = activeKitab.maqtha.filter((m) => {
    if (filterMode === 'semua') return true;
    return getMaqthaProgress(m.id).status === 'ragu';
  });

  const renderStatusBadge = (status: HafalanStatus) => {
    if (status === 'mutqin') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full theme-sage px-2.5 py-0.5 text-[11px] font-bold theme-sage-accent">
          <CheckCircle2 aria-hidden="true" className="h-3 w-3" />
          Mutqin
        </span>
      );
    }
    if (status === 'ragu') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full theme-butter px-2.5 py-0.5 text-[11px] font-bold theme-butter-accent">
          <HelpCircle aria-hidden="true" className="h-3 w-3" />
          Ragu
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-muted)]">
        <Circle aria-hidden="true" className="h-3 w-3" />
        Belum
      </span>
    );
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Daftar Kitab & Maqtha'"
      subtitle={`${READY_KITAB_LIST.length} Kitab Siap Hafal • ${TOTAL_MAQTHA_COUNT} Maqtha'`}
      maxHeightClass="max-h-[86dvh]"
    >
      <div className="space-y-4 pb-4">
        <div
          role="tablist"
          aria-label="Pilih kitab"
          className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
        >
          {READY_KITAB_LIST.map((kitab) => {
            const isSelected = kitab.id === selectedKitabId;
            const mTag =
              kitab.mustawa === 'tamhidi'
                ? 'Tmd'
                : kitab.mustawa === 'mustawa-1'
                  ? 'M1'
                  : kitab.mustawa === 'mustawa-2'
                    ? 'M2'
                    : kitab.mustawa === 'mustawa-3'
                      ? 'M3'
                      : kitab.mustawa === 'mustawa-4'
                        ? 'M4'
                        : 'Pilihan';
            return (
              <button
                key={kitab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedKitabId(kitab.id)}
                className={`shrink-0 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition active:scale-95 ${
                  isSelected
                    ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isSelected
                      ? 'bg-white/20 dark:bg-black/15'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-muted)]'
                  }`}
                >
                  {mTag}
                </span>
                <span>{kitab.latinTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <p
            dir="rtl"
            className="font-arabic w-full text-right text-xl font-bold leading-snug text-[var(--ink-primary)]"
          >
            {activeKitab.arabicTitle}
          </p>
          <div className="flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs text-[var(--ink-secondary)]">
              {activeMustawaLabel} • {filteredList.length} dari {activeKitab.maqtha.length} maqtha&apos;
            </p>

            <div
              role="tablist"
              aria-label="Filter daftar maqtha"
              className="flex shrink-0 rounded-2xl bg-[var(--bg-subtle)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'semua'}
                onClick={() => setFilterMode('semua')}
                className={`min-h-11 rounded-xl px-3.5 text-xs font-bold transition ${
                  filterMode === 'semua'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Semua
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filterMode === 'murajaah'}
                onClick={() => setFilterMode('murajaah')}
                className={`min-h-11 rounded-xl px-3.5 text-xs font-bold transition ${
                  filterMode === 'murajaah'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Muraja&apos;ah
              </button>
            </div>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-[22px] border border-dashed border-[var(--border-soft)] bg-[var(--bg-canvas)] px-5 py-8 text-center">
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              Tidak ada antrean muraja&apos;ah di kitab ini
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Tandai maqtha&apos; berstatus &ldquo;Ragu&rdquo; saat menghafal agar muncul di sini.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredList.map((item) => {
              const prog = getMaqthaProgress(item.id);
              const isCurrent = item.id === currentMaqthaId;
              const numIndex = activeKitab.maqtha.findIndex((x) => x.id === item.id) + 1;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectMaqtha(activeKitab.id, item.id);
                    onClose();
                  }}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-[20px] border p-3.5 text-left transition active:scale-[0.99] ${
                    isCurrent
                      ? 'border-[#6D55B3] theme-lavender'
                      : 'border-[var(--border-soft)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        isCurrent
                          ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                          : 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                      }`}
                    >
                      {numIndex}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--ink-secondary)] truncate">
                        {item.bab}
                      </p>
                      <p className="text-sm font-bold text-[var(--ink-primary)] truncate">
                        {item.judul}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col items-end gap-1">
                    {renderStatusBadge(prog.status)}
                    {prog.tikrar > 0 && (
                      <span className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                        {prog.tikrar}× tikrar
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
