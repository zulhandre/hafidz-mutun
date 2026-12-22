import React from 'react';
import { ChevronLeft, ChevronRight, BookMarked, Layers, BookOpenText } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { WordPair } from '../types/mutun';
import { getWordLughatan } from '../utils/lughatan';

interface WordDetailSheetProps {
  open: boolean;
  onClose: () => void;
  words: WordPair[];
  wordIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  maqthaJudul: string;
}

export const WordDetailSheet: React.FC<WordDetailSheetProps> = ({
  open,
  onClose,
  words,
  wordIndex,
  onChangeIndex,
  maqthaJudul,
}) => {
  const safeIndex = Math.max(0, Math.min(words.length - 1, wordIndex));
  const current = words[safeIndex];

  if (!current) return null;

  const lughatan = getWordLughatan(current.ar, current.id);
  const hasPrev = safeIndex > 0;
  const hasNext = safeIndex < words.length - 1;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Lughatan & Asal Kata"
      subtitle={`${maqthaJudul} • Kata ${safeIndex + 1} dari ${words.length}`}
    >
      <div className="space-y-4 pb-3">
        <div className="rounded-[24px] theme-lavender p-5 text-center">
          <div
            dir="rtl"
            className="font-arabic text-[38px] font-bold leading-[1.85] text-[var(--ink-primary)]"
          >
            {current.ar}
          </div>

          <p className="mt-1 text-base font-extrabold text-[var(--ink-primary)]">
            {current.id}
          </p>

          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)]/90 px-3 py-1 text-xs font-bold theme-lavender-accent">
            <BookMarked aria-hidden="true" className="h-3.5 w-3.5" />
            <span>{lughatan.wordType}</span>
          </div>
        </div>

        {(lughatan.root || lughatan.baseForm) && (
          <div className="grid grid-cols-2 gap-2.5">
            {lughatan.root && (
              <div className="rounded-[18px] theme-sage p-3.5 text-center">
                <p className="text-xs font-semibold theme-sage-accent">
                  Akar Kata (Jadzr)
                </p>
                <p
                  dir="rtl"
                  className="font-arabic mt-1 text-xl font-bold leading-snug text-[var(--ink-primary)]"
                >
                  {lughatan.root}
                </p>
              </div>
            )}
            {lughatan.baseForm && (
              <div
                className={`rounded-[18px] theme-butter p-3.5 text-center ${
                  !lughatan.root ? 'col-span-2' : ''
                }`}
              >
                <p className="text-xs font-semibold theme-butter-accent">
                  Bentuk / Asal Kata
                </p>
                <p
                  dir="rtl"
                  className="font-arabic mt-1 text-lg font-bold leading-snug text-[var(--ink-primary)]"
                >
                  {lughatan.baseForm}
                </p>
              </div>
            )}
          </div>
        )}

        {(lughatan.prefixes?.length || lughatan.suffix) && (
          <div className="rounded-[18px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-4 py-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
              <Layers aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Struktur Kata</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lughatan.prefixes?.map((p, i) => (
                <span
                  key={i}
                  className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-soft)]"
                >
                  Awalan: {p}
                </span>
              ))}
              {lughatan.suffix && (
                <span className="rounded-lg bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] border border-[var(--border-soft)]">
                  Akhiran: {lughatan.suffix}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-muted)]">
            <BookOpenText aria-hidden="true" className="h-3.5 w-3.5 theme-lavender-accent" />
            <span>Penjelasan Lughatan</span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-primary)]">
            {lughatan.lughatan}
          </p>
        </div>

        <div
          dir="rtl"
          className="flex flex-wrap items-center justify-center gap-1.5 rounded-[18px] bg-[var(--bg-subtle)] px-3 py-2"
        >
          {words
            .slice(Math.max(0, safeIndex - 2), Math.min(words.length, safeIndex + 3))
            .map((w, offset) => {
              const actualIdx = Math.max(0, safeIndex - 2) + offset;
              const isCurrent = actualIdx === safeIndex;
              return (
                <button
                  key={actualIdx}
                  type="button"
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => onChangeIndex(actualIdx)}
                  className={`font-arabic min-h-11 rounded-xl px-3 text-lg leading-[1.9] transition ${
                    isCurrent
                      ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F] font-bold'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  {w.ar}
                </button>
              );
            })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => hasPrev && onChangeIndex(safeIndex - 1)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-primary)] transition active:scale-95 disabled:opacity-40"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            <span>Sebelumnya</span>
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => hasNext && onChangeIndex(safeIndex + 1)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#18191F] px-4 text-sm font-semibold text-white transition active:scale-95 disabled:opacity-40 dark:bg-[#C9B6FA] dark:text-[#18191F]"
          >
            <span>Berikutnya</span>
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>
    </BottomSheet>
  );
};
