import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Minimize2,
  Shuffle,
  Eye,
  EyeOff,
  BookOpenText,
  RotateCcw,
  Check,
  Repeat,
  Mic,
  Square,
  X,
  Play,
  Pause,
  Clock,
} from 'lucide-react';
import type {
  AnkiRating,
  HafalanStatus,
  KitabData,
  KitabId,
  Maqtha,
  MaqthaProgress,
  RecallMode,
  UserSettings,
} from '../types/mutun';
import type { ReviewQueueItem } from '../hooks/useHafidzStore';
import {
  stripHarakat,
  getClauseStarterIndices,
  getHalfHiddenIndices,
} from '../utils/arabic';
import { buildKutaibLayout } from '../utils/kutaibLayout';
import {
  previewAnkiIntervals,
  formatRelativeDue,
} from '../utils/ankiSrs';
import { useQariAudio } from '../hooks/useQariAudio';
import { useTasmiSpeech } from '../hooks/useTasmiSpeech';
import { AudioPlayerStrip } from './AudioPlayerStrip';
import { TasmiLiveBar } from './TasmiLiveBar';
import { WordDetailSheet } from './WordDetailSheet';
import { SyarahHasyiyahSheet } from './SyarahHasyiyahSheet';
import { AnkiScheduleSheet } from './AnkiScheduleSheet';

interface ReaderViewProps {
  kitab: KitabData;
  maqtha: Maqtha;
  maqthaIndex: number;
  progress: MaqthaProgress;
  settings: UserSettings;
  focusMode: boolean;
  onExitFocusMode: () => void;
  nextDueItem: ReviewQueueItem | null;
  remainingDueCount: number;
  onBackHome: () => void;
  onOpenKitabSheet: () => void;
  onOpenSettingsSheet: () => void;
  onOpenMaqtha: (kitabId: KitabId, maqthaId: string) => void;
  onPrevMaqtha: () => void;
  onNextMaqtha: () => void;
  onSetStatus: (status: HafalanStatus) => void;
  onRateAnki: (rating: AnkiRating) => void;
  onScheduleAnkiCustom: (amount: number, unit: 'jam' | 'hari') => void;
  onResetAnkiSchedule: () => void;
  onIncrementTikrar: () => void;
  onResetTikrar: () => void;
  onSaveHasyiyah: (value: string) => void;
}

const RECALL_MODES: Array<{ id: RecallMode; label: string }> = [
  { id: 'baca', label: 'Baca' },
  { id: 'awal', label: 'Awal' },
  { id: 'lima-puluh', label: '50%' },
  { id: 'uji', label: 'Uji' },
];

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toArabicNumeral(n: number): string {
  return String(n)
    .split('')
    .map((d) => ARABIC_DIGITS[Number(d)] ?? d)
    .join('');
}

export const ReaderView: React.FC<ReaderViewProps> = ({
  kitab,
  maqtha,
  maqthaIndex,
  progress,
  settings,
  focusMode,
  onExitFocusMode,
  nextDueItem,
  remainingDueCount,
  onBackHome,
  onOpenKitabSheet,
  onOpenSettingsSheet,
  onOpenMaqtha,
  onPrevMaqtha,
  onNextMaqtha,
  onSetStatus,
  onRateAnki,
  onScheduleAnkiCustom,
  onResetAnkiSchedule,
  onIncrementTikrar,
  onResetTikrar,
  onSaveHasyiyah,
}) => {
  const [recallMode, setRecallMode] = useState<RecallMode>('baca');
  const [recallMenuOpen, setRecallMenuOpen] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set());
  const [peekAll, setPeekAll] = useState(false);

  const [selectedWord, setSelectedWord] = useState<{
    index: number;
    anchorTop: number;
    anchorBottom: number;
    anchorCenterX: number;
    cardWidth: number;
  } | null>(null);
  const [wordSheetIndex, setWordSheetIndex] = useState<number | null>(null);
  const [syarahOpen, setSyarahOpen] = useState(false);
  const [ankiSheetOpen, setAnkiSheetOpen] = useState(false);
  const [justRated, setJustRated] = useState<AnkiRating | 'custom' | null>(null);
  const [kutaibFontPx, setKutaibFontPx] = useState<number>(20.5);

  const matnCardRef = useRef<HTMLElement | null>(null);
  const kutaibPageRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const isKutaibMode = settings.layoutMode !== 'fleksibel';
  const hasPrev = maqthaIndex > 0;
  const hasNext = maqthaIndex < kitab.maqtha.length - 1;

  const kutaibLayout = useMemo(
    () => buildKutaibLayout(kitab.id, maqtha.id, maqtha.words, maqtha.kutaibLines),
    [kitab.id, maqtha.id, maqtha.words, maqtha.kutaibLines]
  );

  const ankiPreviews = useMemo(
    () => previewAnkiIntervals(progress.srs),
    [progress.srs]
  );

  // Hitung satu ukuran font proporsional agar seluruh baris baku padat dan pas tanpa overflow di semua lebar layar
  const fitKutaibTypography = useCallback(() => {
    const pageEl = kutaibPageRef.current;
    if (!pageEl || !isKutaibMode) return;

    const innerStyle = window.getComputedStyle(pageEl);
    const padX =
      parseFloat(innerStyle.paddingLeft || '0') +
      parseFloat(innerStyle.paddingRight || '0');
    const availableWidth = Math.max(180, pageEl.clientWidth - padX);
    const idealPx = Math.min(25, Math.max(15.5, availableWidth * 0.068));

    pageEl.style.setProperty('--kutaib-px', `${idealPx}px`);

    const lineNodes = pageEl.querySelectorAll<HTMLElement>('[data-kutaib-line="true"]');
    let worstRatio = 1;
    lineNodes.forEach((lineEl) => {
      if (lineEl.scrollWidth > lineEl.clientWidth + 1 && lineEl.scrollWidth > 0) {
        const ratio = lineEl.clientWidth / lineEl.scrollWidth;
        if (ratio < worstRatio) worstRatio = ratio;
      }
    });

    const fittedPx =
      worstRatio < 1
        ? Math.max(13.5, Math.floor(idealPx * worstRatio * 0.985 * 10) / 10)
        : Math.round(idealPx * 10) / 10;

    pageEl.style.setProperty('--kutaib-px', `${fittedPx}px`);
    setKutaibFontPx(fittedPx);
  }, [isKutaibMode]);

  useLayoutEffect(() => {
    if (!isKutaibMode) return;
    fitKutaibTypography();

    const pageEl = kutaibPageRef.current;
    if (!pageEl || typeof ResizeObserver === 'undefined') return;

    let rafId = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        fitKutaibTypography();
      });
    });
    observer.observe(pageEl);

    let cancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) fitKutaibTypography();
      });
    }

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [isKutaibMode, maqtha.id, settings.showHarakat, focusMode, fitKutaibTypography]);

  useEffect(() => {
    setRevealedIndices(new Set());
    setPeekAll(false);
    setSelectedWord(null);
    setWordSheetIndex(null);
    setJustRated(null);
  }, [maqtha.id, recallMode, shuffleSeed]);

  useEffect(() => {
    if (selectedWord === null && !recallMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedWord(null);
        setRecallMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedWord, recallMenuOpen]);

  const clauseStarters = useMemo(
    () => getClauseStarterIndices(maqtha.words),
    [maqtha.words]
  );

  const halfHidden = useMemo(
    () => getHalfHiddenIndices(maqtha.words.length, shuffleSeed + maqthaIndex * 13),
    [maqtha.words.length, shuffleSeed, maqthaIndex]
  );

  const audio = useQariAudio({
    kitabId: kitab.id,
    maqtha,
  });

  const tasmi = useTasmiSpeech(maqtha.id, maqtha.words);

  const handleToggleAudioQuick = () => {
    if (!audio.isPlaying && tasmi.isListening) {
      tasmi.stop();
    }
    audio.togglePlay();
  };

  const handleToggleTasmi = () => {
    if (tasmi.isListening) {
      tasmi.stop();
      return;
    }
    // Otomatis pindah ke mode Uji agar lafaz tersamar sebelum penghafal membacanya
    if (recallMode === 'baca') {
      setRecallMode('uji');
    }
    if (audio.isPlaying) {
      audio.togglePlay();
    }
    tasmi.start();
  };

  const handleAnkiRate = (rating: AnkiRating) => {
    onRateAnki(rating);
    setJustRated(rating);
    if (rating === 'again') {
      setRevealedIndices(new Set());
      setPeekAll(false);
      setSelectedWord(null);
    }
  };

  const handleImmediateRetry = () => {
    setRevealedIndices(new Set());
    setPeekAll(false);
    setSelectedWord(null);
    setRecallMode('uji');
    tasmi.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isWordMasked = (index: number): boolean => {
    if (recallMode === 'baca' || peekAll) return false;
    if (revealedIndices.has(index)) return false;
    if (
      tasmi.matchedIndices.has(index) ||
      tasmi.skippedIndices.has(index) ||
      tasmi.hintedIndices.has(index)
    ) {
      return false;
    }

    if (recallMode === 'awal') {
      return !clauseStarters.has(index);
    }
    if (recallMode === 'lima-puluh') {
      return halfHidden.has(index);
    }
    return true;
  };

  const handleWordClick = (
    index: number,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (isWordMasked(index)) {
      // Ketukan pertama membuka kata samar, ketukan kedua baru membuka popup arti
      setRevealedIndices((prev) => {
        const next = new Set(prev);
        next.add(index);
        return next;
      });
      return;
    }

    if (selectedWord?.index === index) {
      setSelectedWord(null);
      return;
    }

    const cardEl = matnCardRef.current;
    const btnRect = e.currentTarget.getBoundingClientRect();
    if (cardEl) {
      const cardRect = cardEl.getBoundingClientRect();
      setSelectedWord({
        index,
        anchorTop: btnRect.top - cardRect.top,
        anchorBottom: btnRect.bottom - cardRect.top,
        anchorCenterX: btnRect.left - cardRect.left + btnRect.width / 2,
        cardWidth: cardRect.width,
      });
    } else {
      setSelectedWord({
        index,
        anchorTop: 120,
        anchorBottom: 160,
        anchorCenterX: 160,
        cardWidth: 320,
      });
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) >= 58 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0 && hasNext) {
        onNextMaqtha();
      } else if (dx > 0 && hasPrev) {
        onPrevMaqtha();
      }
    }
  };

  const renderWordButton = (idx: number, compact = false) => {
    const word = maqtha.words[idx];
    if (!word) return null;

    const masked = isWordMasked(idx);
    const displayArabic = settings.showHarakat ? word.ar : stripHarakat(word.ar);
    const isManuallyRevealed =
      recallMode !== 'baca' && !peekAll && revealedIndices.has(idx);
    const isSelected = selectedWord?.index === idx && !masked;
    const isTasmiMatched = tasmi.matchedIndices.has(idx);
    const isTasmiSkipped = tasmi.skippedIndices.has(idx);
    const isTasmiHinted = tasmi.hintedIndices.has(idx);
    const isTasmiCursor =
      tasmi.isListening && idx === tasmi.cursor && masked;
    const isRubric = compact && kutaibLayout.rubricIndices.has(idx);
    const isCompactHonorific = compact && kutaibLayout.compactHonorificIndices.has(idx);

    let wordBgClass = 'hover:bg-[var(--bg-subtle)]';
    if (isSelected) {
      wordBgClass =
        'theme-lavender ring-2 ring-[#6D55B3] dark:ring-[#C9B6FA]';
    } else if (isTasmiSkipped) {
      wordBgClass =
        'bg-rose-500/15 ring-1 ring-rose-500/45 dark:bg-rose-500/20';
    } else if (isTasmiMatched) {
      wordBgClass =
        'bg-[#D2E5E2]/65 ring-1 ring-[#1F5B52]/35 dark:bg-[#1D2E2C]';
    } else if (isTasmiHinted) {
      wordBgClass = 'theme-butter ring-1 ring-[#7A580B]/35';
    } else if (isTasmiCursor) {
      wordBgClass =
        'bg-[#ECFDF5] ring-2 ring-[#047857] dark:bg-[#0F2922] dark:ring-[#34D399]';
    } else if (masked) {
      wordBgClass =
        'bg-[var(--bg-subtle)] hover:bg-[var(--pastel-lavender-bg)]';
    } else if (isManuallyRevealed) {
      wordBgClass = 'theme-lavender/60';
    }

    const textColorClass = isTasmiSkipped
      ? 'text-rose-800 dark:text-rose-200'
      : isRubric
        ? 'kutaib-rubric'
        : 'text-[var(--ink-primary)]';

    return (
      <button
        key={`${maqtha.id}-${idx}`}
        type="button"
        onClick={(e) => handleWordClick(idx, e)}
        style={isCompactHonorific ? { fontSize: '0.84em' } : undefined}
        className={`group inline-flex shrink-0 items-baseline whitespace-nowrap rounded-md text-right transition ${
          compact ? 'px-[2px] py-0' : 'px-1.5 py-0.5'
        } ${wordBgClass}`}
      >
        <span
          className={`select-none ${masked ? 'word-hidden' : 'word-revealed'} ${textColorClass}`}
        >
          {displayArabic}
        </span>
      </button>
    );
  };

  const tikrarReached = progress.tikrar >= settings.tikrarTarget;
  const tikrarPct = Math.min(100, Math.round((progress.tikrar / settings.tikrarTarget) * 100));

  const ratingBtnStyles: Record<AnkiRating, string> = {
    again: 'theme-again',
    hard: 'theme-butter theme-butter-accent',
    good: 'theme-sage theme-sage-accent',
    easy: 'theme-lavender theme-lavender-accent',
  };

  return (
    <div className={`min-h-[100dvh] flex flex-col ${focusMode ? 'justify-center px-4 py-12' : ''}`}>
      {focusMode && (
        <div className="fixed top-4 right-4 z-40 sm:right-[calc(50%-204px)]">
          <button
            type="button"
            onClick={onExitFocusMode}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[#18191F] px-4 text-xs font-bold text-white shadow-[var(--shadow-float)] transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
          >
            <Minimize2 aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Keluar Fokus</span>
          </button>
        </div>
      )}

      {!focusMode && (
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border-soft)] bg-[var(--bg-canvas)] px-4 py-2">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Kembali ke Beranda"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition active:scale-95 hover:bg-[var(--bg-subtle)]"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenKitabSheet}
            className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 transition active:scale-[0.98] hover:bg-[var(--bg-subtle)]"
          >
            <span className="truncate text-xs font-extrabold text-[var(--ink-primary)]">
              {kitab.latinTitle}
            </span>
            <span className="shrink-0 rounded-full theme-lavender px-2 py-0.5 text-[11px] font-extrabold theme-lavender-accent tabular-nums">
              {maqthaIndex + 1}/{kitab.maqtha.length}
            </span>
            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--ink-secondary)]" />
          </button>

          <div className="relative flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setRecallMenuOpen((v) => !v)}
              aria-expanded={recallMenuOpen}
              aria-haspopup="true"
              aria-label={`Mode uji hafalan: ${
                RECALL_MODES.find((m) => m.id === recallMode)?.label ?? 'Baca'
              }`}
              className={`flex h-11 items-center justify-center gap-1 rounded-full text-xs font-extrabold transition active:scale-95 ${
                recallMode === 'baca'
                  ? 'w-11 border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
                  : peekAll
                    ? 'theme-butter theme-butter-accent px-2.5'
                    : 'theme-lavender theme-lavender-accent px-2.5'
              }`}
            >
              {recallMode === 'baca' || peekAll ? (
                <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
              ) : (
                <EyeOff aria-hidden="true" className="h-4 w-4 shrink-0" />
              )}
              {recallMode !== 'baca' && (
                <span>
                  {peekAll
                    ? 'Intip'
                    : RECALL_MODES.find((m) => m.id === recallMode)?.label}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRecallMenuOpen(false);
                onOpenSettingsSheet();
              }}
              aria-label="Pengaturan Tampilan Aa"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] text-xs font-extrabold text-[var(--ink-primary)] transition active:scale-95 hover:bg-[var(--bg-subtle)]"
            >
              Aa
            </button>
          </div>
        </header>
      )}

      {!focusMode && recallMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setRecallMenuOpen(false)}
            className="fixed inset-0 z-20"
          />
          <div className="fixed top-[66px] left-1/2 z-30 w-[calc(100%-32px)] max-w-[408px] -translate-x-1/2 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-float)]">
            <div
              role="tablist"
              aria-label="Mode Active Recall"
              className="grid grid-cols-4 gap-1"
            >
              {RECALL_MODES.map((m) => {
                const active = recallMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (m.id === 'baca' && tasmi.isListening) {
                        tasmi.stop();
                      }
                      setRecallMode(m.id);
                      setRecallMenuOpen(false);
                    }}
                    className={`min-h-11 rounded-xl text-xs font-bold transition-colors active:scale-95 ${
                      active
                        ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {recallMode !== 'baca' && (
              <div className="mt-2 flex items-center gap-1.5 border-t border-[var(--border-soft)] pt-2">
                {recallMode === 'lima-puluh' && (
                  <button
                    type="button"
                    onClick={() => {
                      setShuffleSeed((s) => s + 1);
                      setRecallMenuOpen(false);
                    }}
                    className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-3 text-xs font-bold text-[var(--ink-primary)] transition active:scale-95"
                  >
                    <Shuffle aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>Acak Ulang</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={peekAll}
                  onClick={() => {
                    setPeekAll((v) => !v);
                    setRecallMenuOpen(false);
                  }}
                  className={`flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                    peekAll
                      ? 'theme-butter theme-butter-accent'
                      : 'border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)]'
                  }`}
                >
                  {peekAll ? (
                    <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>{peekAll ? 'Samarkan Lagi' : 'Intip Semua'}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <main className={focusMode ? 'w-full' : 'flex-1 space-y-3 px-4 pt-3 pb-48'}>
        {!focusMode && (
          <TasmiLiveBar
            tasmi={tasmi}
            totalWords={maqtha.words.length}
            onMarkMutqin={() => {
              onRateAnki('good');
              tasmi.reset();
            }}
          />
        )}

        <h1 className="sr-only">
          {kitab.latinTitle} - {maqtha.bab}: {maqtha.judul}
        </h1>

        <article
          ref={matnCardRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`relative rounded-[22px] transition-all ${
            isKutaibMode
              ? 'kutaib-page'
              : 'border border-[var(--border-soft)] bg-[var(--bg-surface)]'
          } ${focusMode ? 'p-4 sm:p-6' : 'px-3.5 py-4'}`}
        >
          {isKutaibMode ? (
            <div
              ref={kutaibPageRef}
              dir="rtl"
              style={{ '--kutaib-px': `${kutaibFontPx}px` } as React.CSSProperties}
            >
              {kutaibLayout.headingAr && (
                <p className="font-arabic kutaib-rubric mb-1.5 text-center text-[21px] font-bold leading-snug">
                  {kutaibLayout.headingAr}
                </p>
              )}

              <div
                className="font-arabic"
                style={{
                  fontSize: 'var(--kutaib-px)',
                  lineHeight: 1.9,
                }}
              >
                {kutaibLayout.rows.map((row, rowIdx) => {
                  if (row.kind === 'basmalah') {
                    return (
                      <div
                        key={`row-basmalah-${rowIdx}`}
                        data-kutaib-line="true"
                        className="mb-1 flex flex-nowrap items-baseline justify-center gap-1 pb-0.5"
                      >
                        {row.indices.map((idx) => renderWordButton(idx, true))}
                      </div>
                    );
                  }

                  if (row.kind === 'heading') {
                    return (
                      <div
                        key={`row-heading-${rowIdx}`}
                        data-kutaib-line="true"
                        className="my-1 flex flex-nowrap items-baseline justify-center gap-1 font-bold"
                      >
                        {row.indices.map((idx) => renderWordButton(idx, true))}
                      </div>
                    );
                  }

                  if (row.kind === 'bait') {
                    return (
                      <div
                        key={`row-bait-${row.baitNumber}-${rowIdx}`}
                        className={
                          rowIdx > 0
                            ? 'border-t border-[var(--kutaib-rule)]/75 pt-1'
                            : ''
                        }
                      >
                        <div
                          data-kutaib-line="true"
                          className="flex flex-nowrap items-baseline justify-start gap-1"
                        >
                          <span
                            aria-hidden="true"
                            className="ml-1 shrink-0 text-[12px] font-sans font-bold text-[var(--ink-muted)] tabular-nums"
                          >
                            {toArabicNumeral(row.baitNumber)}
                          </span>
                          {row.shadr.map((idx) => renderWordButton(idx, true))}
                        </div>
                        {row.ajuz.length > 0 && (
                          <div
                            data-kutaib-line="true"
                            className="flex flex-nowrap items-baseline justify-end gap-1"
                          >
                            {row.ajuz.map((idx) => renderWordButton(idx, true))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`row-prose-${row.lineNumber}-${rowIdx}`}
                      data-kutaib-line="true"
                      className={`flex flex-nowrap items-baseline ${
                        row.justified ? 'justify-between' : 'justify-start gap-1'
                      }`}
                    >
                      {row.indices.map((idx) => renderWordButton(idx, true))}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              dir="rtl"
              className="font-arabic flex flex-wrap items-start justify-start gap-x-1.5 gap-y-0.5"
              style={{
                fontSize: `${settings.arabicFontSize}px`,
                lineHeight: 2.15,
              }}
            >
              {maqtha.words.map((_, idx) => renderWordButton(idx, false))}
            </div>
          )}

          {selectedWord !== null && maqtha.words[selectedWord.index] && (() => {
            const wordObj = maqtha.words[selectedWord.index];
            const popupWidth = Math.min(256, Math.max(216, selectedWord.cardWidth - 28));
            const rawLeft = selectedWord.anchorCenterX - popupWidth / 2;
            const clampedLeft = Math.max(
              12,
              Math.min(selectedWord.cardWidth - popupWidth - 12, rawLeft)
            );
            const showAbove = selectedWord.anchorTop > 130;
            const arrowLeft = Math.max(
              18,
              Math.min(popupWidth - 18, selectedWord.anchorCenterX - clampedLeft)
            );

            return (
              <>
                <div
                  aria-hidden="true"
                  className="fixed inset-0 z-30"
                  onClick={() => setSelectedWord(null)}
                />
                <div
                  role="dialog"
                  aria-label={`Arti kata ${wordObj.ar}`}
                  style={{
                    width: `${popupWidth}px`,
                    left: `${clampedLeft}px`,
                    top: showAbove
                      ? `${selectedWord.anchorTop - 10}px`
                      : `${selectedWord.anchorBottom + 10}px`,
                    transform: showAbove ? 'translateY(-100%)' : 'translateY(0)',
                  }}
                  className="absolute z-40 rounded-[18px] border border-[#6D55B3]/40 bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[var(--shadow-float)] animate-backdrop"
                >
                  <span
                    aria-hidden="true"
                    style={{ left: `${arrowLeft}px` }}
                    className={`absolute h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-[#6D55B3]/40 bg-[var(--bg-surface)] ${
                      showAbove
                        ? '-bottom-[5px] border-r border-b'
                        : '-top-[5px] border-t border-l'
                    }`}
                  />

                  <div className="relative z-10 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 pt-0.5">
                      <span
                        dir="rtl"
                        className="font-arabic block text-left text-[22px] font-bold leading-[1.35] text-[var(--ink-primary)]"
                      >
                        {wordObj.ar}
                      </span>
                      <p className="mt-1 text-xs font-semibold leading-snug text-[var(--ink-secondary)]">
                        {wordObj.id}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedWord(null)}
                      aria-label="Tutup popup arti"
                      className="-mr-1 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-secondary)] transition active:scale-95 hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="relative z-10 mt-2 flex items-center justify-end border-t border-[var(--border-soft)] pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const idxToOpen = selectedWord.index;
                        setSelectedWord(null);
                        setWordSheetIndex(idxToOpen);
                      }}
                      className="inline-flex min-h-11 items-center gap-1 rounded-xl bg-[#18191F] px-3.5 text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
                    >
                      <span>Lughatan</span>
                      <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            );
          })()}
        </article>

        {!focusMode && settings.showTranslation && (
          <section className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-[var(--ink-muted)] truncate">
                {maqtha.bab} • {maqtha.judul}
              </p>
              {progress.srs && (
                <span className="shrink-0 text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {formatRelativeDue(progress.srs.nextReviewAt)}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
              {maqtha.terjemah}
            </p>
          </section>
        )}

        {!focusMode && (
          <AudioPlayerStrip
            isPlaying={audio.isPlaying}
            isLooping={audio.isLooping}
            currentTime={audio.currentTime}
            duration={audio.duration}
            statusMessage={audio.statusMessage}
            onTogglePlay={audio.togglePlay}
            onSeek={audio.seek}
            onToggleLoop={audio.toggleLoop}
          />
        )}
      </main>

      {!focusMode && (
        <div className="fixed bottom-0 left-1/2 z-30 w-full max-w-[440px] -translate-x-1/2 border-t border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 pt-2 pb-safe-dock">
          {justRated === 'again' && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-xl theme-again px-3 py-1.5 text-xs">
              <span className="font-semibold">
                Tercatat lupa. Ulangi sekarang?
              </span>
              <button
                type="button"
                onClick={handleImmediateRetry}
                className="min-h-11 shrink-0 rounded-full bg-[#991B1B] px-3.5 text-xs font-bold text-white transition active:scale-95 dark:bg-[#FDA4AF] dark:text-[#18191F]"
              >
                Ulangi Sekarang
              </button>
            </div>
          )}

          {justRated && justRated !== 'again' && nextDueItem && nextDueItem.maqthaId !== maqtha.id && (
            <button
              type="button"
              onClick={() => onOpenMaqtha(nextDueItem.kitabId, nextDueItem.maqthaId)}
              className="mb-2 flex min-h-11 w-full items-center justify-between gap-2 rounded-xl bg-[#18191F] px-3.5 text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
            >
              <span className="truncate">
                Lanjut Antrean: {nextDueItem.judul}
              </span>
              <span className="shrink-0 tabular-nums">
                ({remainingDueCount} tersisa)
              </span>
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Penilaian jadwal muraja'ah"
              className="grid flex-1 grid-cols-4 gap-1"
            >
              {ankiPreviews.map((item) => {
                const isLastChoice = justRated === item.rating;
                return (
                  <button
                    key={item.rating}
                    type="button"
                    aria-pressed={isLastChoice}
                    onClick={() => handleAnkiRate(item.rating)}
                    className={`flex min-h-11 flex-col items-center justify-center rounded-xl px-1 py-1 text-center transition active:scale-95 ${ratingBtnStyles[item.rating]} ${
                      isLastChoice ? 'ring-2 ring-[#18191F] dark:ring-[#F5F5FA]' : ''
                    }`}
                  >
                    <span className="text-[11px] font-extrabold leading-tight">
                      {item.label}
                    </span>
                    <span className="text-[10px] font-semibold leading-tight opacity-90 tabular-nums">
                      {item.shortText}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setAnkiSheetOpen(true)}
              aria-label="Atur jadwal jam atau hari muraja'ah"
              title="Pilih Jam / Hari"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition active:scale-95 hover:bg-[var(--bg-subtle)]"
            >
              <Clock aria-hidden="true" className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSyarahOpen(true)}
              aria-label={
                progress.hasyiyah.trim().length > 0
                  ? 'Buka Syarah dan Hasyiyah (ada catatan tersimpan)'
                  : 'Buka Syarah dan Hasyiyah'
              }
              title="Syarah & Hasyiyah"
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl theme-lavender theme-lavender-accent transition active:scale-95"
            >
              <BookOpenText aria-hidden="true" className="h-4 w-4" />
              {progress.hasyiyah.trim().length > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#1F5B52] dark:bg-[#8CD3C7]"
                />
              )}
            </button>
          </div>

          <div className="mt-2 flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={onPrevMaqtha}
              aria-label="Maqtha sebelumnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition active:scale-95 disabled:opacity-35"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleToggleTasmi}
              aria-pressed={tasmi.isListening}
              aria-label={tasmi.isListening ? "Hentikan Tasmi' Suara" : "Mulai Tasmi' Suara"}
              title={tasmi.isListening ? "Hentikan Tasmi'" : "Tasmi' Suara"}
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-sm transition active:scale-95 ${
                tasmi.isListening
                  ? 'bg-[#065F46] ring-4 ring-[#047857]/30'
                  : 'bg-[#047857] hover:bg-[#065F46]'
              }`}
            >
              {tasmi.isListening ? (
                <Square aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Mic aria-hidden="true" className="h-4.5 w-4.5" />
              )}
            </button>

            <div className="flex flex-1 items-center gap-1 min-w-0">
              <button
                type="button"
                onClick={onIncrementTikrar}
                className={`relative flex h-11 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-full px-2.5 text-xs font-extrabold transition active:scale-[0.97] ${
                  tikrarReached
                    ? 'theme-sage theme-sage-accent'
                    : 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                }`}
              >
                {!tikrarReached && tikrarPct > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 bg-white/12 dark:bg-black/10 transition-all duration-200"
                    style={{ width: `${tikrarPct}%` }}
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1">
                  {tikrarReached ? (
                    <Check aria-hidden="true" className="h-3.5 w-3.5" />
                  ) : (
                    <Repeat aria-hidden="true" className="h-3.5 w-3.5 opacity-85" />
                  )}
                  <span className={progress.tikrar > 0 ? 'hidden min-[380px]:inline' : 'hidden min-[350px]:inline'}>
                    Tikrar
                  </span>
                </span>
                <span className="relative z-10 whitespace-nowrap rounded-full bg-white/18 dark:bg-black/15 px-2 py-0.5 text-[11px] font-extrabold tabular-nums">
                  {progress.tikrar}/{settings.tikrarTarget}
                </span>
              </button>

              {progress.tikrar > 0 && (
                <button
                  type="button"
                  onClick={onResetTikrar}
                  aria-label="Reset hitungan tikrar"
                  title="Reset tikrar"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--ink-secondary)] transition active:scale-95 hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleAudioQuick}
              aria-pressed={audio.isPlaying}
              aria-label={audio.isPlaying ? 'Jeda audio Qari' : 'Putar audio Qari'}
              title={audio.isPlaying ? 'Jeda audio Qari' : 'Putar audio Qari'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
                audio.isPlaying
                  ? 'bg-[#4A3586] text-white ring-4 ring-[#6D55B3]/30 dark:bg-[#C9B6FA] dark:text-[#18191F]'
                  : 'theme-lavender theme-lavender-accent hover:brightness-95'
              }`}
            >
              {audio.isPlaying ? (
                <Pause aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Play aria-hidden="true" className="h-4 w-4 translate-x-0.5" />
              )}
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={onNextMaqtha}
              aria-label="Maqtha berikutnya"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition active:scale-95 disabled:opacity-35"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <WordDetailSheet
        open={wordSheetIndex !== null}
        onClose={() => setWordSheetIndex(null)}
        words={maqtha.words}
        wordIndex={wordSheetIndex ?? 0}
        onChangeIndex={(nextIdx) => setWordSheetIndex(nextIdx)}
        maqthaJudul={maqtha.judul}
      />

      <SyarahHasyiyahSheet
        open={syarahOpen}
        onClose={() => setSyarahOpen(false)}
        maqtha={maqtha}
        syarahBook={kitab.syarahBook}
        hasyiyah={progress.hasyiyah}
        onSaveHasyiyah={onSaveHasyiyah}
      />

      <AnkiScheduleSheet
        open={ankiSheetOpen}
        onClose={() => setAnkiSheetOpen(false)}
        maqthaJudul={`${maqtha.bab} • ${maqtha.judul}`}
        srs={progress.srs}
        onSelectCustom={(amount, unit) => {
          onScheduleAnkiCustom(amount, unit);
          setJustRated('custom');
        }}
        onResetSchedule={() => {
          onResetAnkiSchedule();
          setJustRated(null);
        }}
        onResetToBelum={() => onSetStatus('belum')}
      />
    </div>
  );
};
