import React from 'react';
import { Play, Pause, Repeat } from 'lucide-react';
import { qariAudioConfig } from '../config/qariAudio';
import { formatSeconds } from '../utils/arabic';

interface AudioPlayerStripProps {
  isPlaying: boolean;
  isLooping: boolean;
  currentTime: number;
  duration: number;
  statusMessage: string | null;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onToggleLoop: () => void;
}

export const AudioPlayerStrip: React.FC<AudioPlayerStripProps> = ({
  isPlaying,
  isLooping,
  currentTime,
  duration,
  statusMessage,
  onTogglePlay,
  onSeek,
  onToggleLoop,
}) => {
  const safeDuration = Math.max(1, duration);
  const progressPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <div className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#18191F] text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
        >
          {isPlaying ? (
            <Pause aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Play aria-hidden="true" className="h-4 w-4 translate-x-0.5" />
          )}
        </button>

        <div className="flex flex-1 flex-col min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-[var(--ink-primary)] truncate">
              {qariAudioConfig.qariName}
            </p>
            <span className="shrink-0 text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
              {formatSeconds(currentTime)} / {duration > 0 ? formatSeconds(duration) : '--:--'}
            </span>
          </div>

          <div className="relative -my-2.5 flex items-center">
            <div className="pointer-events-none absolute inset-x-0 h-1.5 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full bg-[#6D55B3] dark:bg-[#C9B6FA] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={safeDuration}
              step={0.5}
              value={Math.min(safeDuration, currentTime)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Progres audio Qari"
              className="audio-scrubber relative z-10 w-full"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLoop}
          aria-pressed={isLooping}
          aria-label="Ulangi audio"
          title={isLooping ? 'Mode ulang aktif' : 'Ulangi audio'}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
            isLooping
              ? 'theme-lavender theme-lavender-accent'
              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
          }`}
        >
          <Repeat aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      {statusMessage && (
        <p className="mt-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs leading-snug text-[var(--ink-secondary)]">
          {statusMessage}
        </p>
      )}
    </div>
  );
};
