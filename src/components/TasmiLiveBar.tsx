import React from 'react';
import {
  RotateCcw,
  Lightbulb,
  CheckCircle2,
  PauseCircle,
  X,
  AlertCircle,
} from 'lucide-react';
import type { UseTasmiSpeechReturn } from '../hooks/useTasmiSpeech';

interface TasmiLiveBarProps {
  tasmi: UseTasmiSpeechReturn;
  totalWords: number;
  onMarkMutqin: () => void;
}

export const TasmiLiveBar: React.FC<TasmiLiveBarProps> = ({
  tasmi,
  totalWords,
  onMarkMutqin,
}) => {
  if (!tasmi.isActive && !tasmi.errorMessage) {
    return null;
  }

  const progressPct =
    totalWords > 0
      ? Math.min(100, Math.round((Math.min(tasmi.cursor, totalWords) / totalWords) * 100))
      : 0;

  if (tasmi.errorMessage) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-2 rounded-2xl border border-rose-300/60 bg-rose-50 px-3.5 py-2 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
          <span className="leading-snug">{tasmi.errorMessage}</span>
        </div>
        <button
          type="button"
          onClick={tasmi.reset}
          aria-label="Tutup pesan kesalahan"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-rose-200/50 dark:hover:bg-rose-800/40"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-[20px] border border-[#047857]/25 bg-[#ECFDF5] px-3.5 py-2 dark:border-[#10B981]/25 dark:bg-[#0F2922]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {tasmi.isListening ? (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#047857] ring-3 ring-[#047857]/25 dark:bg-[#34D399] dark:ring-[#34D399]/25"
            />
          ) : tasmi.isCompleted ? (
            <CheckCircle2 aria-hidden="true" className="h-4 w-4 shrink-0 text-[#047857] dark:text-[#34D399]" />
          ) : (
            <PauseCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-[#7A580B] dark:text-[#F7D97E]" />
          )}

          <div className="min-w-0 flex items-center gap-2">
            <span className="text-xs font-extrabold text-[#065F46] dark:text-[#A7F3D0] whitespace-nowrap tabular-nums">
              {tasmi.isCompleted
                ? `Selesai ${tasmi.accuracyPercent}%`
                : `${Math.min(tasmi.cursor, totalWords)}/${totalWords}`}
            </span>

            {tasmi.lastHeardText ? (
              <span
                dir="rtl"
                className="font-arabic truncate text-sm leading-normal text-[#065F46] dark:text-[#D1FAE5]"
              >
                {tasmi.lastHeardText}
              </span>
            ) : (
              <span className="truncate text-xs font-medium text-[#047857] dark:text-[#6EE7B7]">
                {tasmi.isListening ? 'Bacakan matan...' : 'Dijeda'}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {tasmi.isCompleted ? (
            <button
              type="button"
              onClick={onMarkMutqin}
              className="min-h-11 rounded-full bg-[#047857] px-3.5 text-xs font-bold text-white transition active:scale-95"
            >
              Mutqin
            </button>
          ) : (
            <button
              type="button"
              onClick={tasmi.peekCurrentWord}
              title="Intip kata selanjutnya"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white/95 px-3 text-xs font-bold text-[#065F46] shadow-2xs transition active:scale-95 dark:bg-[#163B31] dark:text-[#A7F3D0]"
            >
              <Lightbulb aria-hidden="true" className="h-3.5 w-3.5 text-[#7A580B] dark:text-[#F7D97E]" />
              <span>Intip</span>
            </button>
          )}

          <button
            type="button"
            onClick={tasmi.reset}
            title="Ulangi dari awal"
            aria-label="Reset Live Tasmi"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#065F46] transition active:scale-95 dark:bg-[#163B31] dark:text-[#A7F3D0]"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#047857]/15 dark:bg-[#34D399]/20">
        <div
          className="h-full rounded-full bg-[#047857] dark:bg-[#34D399] transition-all duration-200"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
