import React, { useState } from 'react';
import { Clock, Calendar, RotateCcw } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { AnkiSrsData } from '../types/mutun';
import { formatRelativeDue } from '../utils/ankiSrs';

interface AnkiScheduleSheetProps {
  open: boolean;
  onClose: () => void;
  maqthaJudul: string;
  srs?: AnkiSrsData;
  onSelectCustom: (amount: number, unit: 'jam' | 'hari') => void;
  onResetSchedule: () => void;
  onResetToBelum?: () => void;
}

const HOUR_PRESETS = [1, 3, 6, 12];
const DAY_PRESETS = [1, 2, 3, 5, 7, 14, 30];

export const AnkiScheduleSheet: React.FC<AnkiScheduleSheetProps> = ({
  open,
  onClose,
  maqthaJudul,
  srs,
  onSelectCustom,
  onResetSchedule,
  onResetToBelum,
}) => {
  const [customAmount, setCustomAmount] = useState<string>('2');
  const [customUnit, setCustomUnit] = useState<'jam' | 'hari'>('hari');

  const handleApplyPreset = (amount: number, unit: 'jam' | 'hari') => {
    onSelectCustom(amount, unit);
    onClose();
  };

  const handleSubmitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customAmount);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    onSelectCustom(Math.min(365, Math.round(parsed)), customUnit);
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Atur Jadwal Muraja'ah"
      subtitle={maqthaJudul}
    >
      <div className="space-y-4 pb-4">
        {srs && (
          <div className="rounded-[18px] theme-lavender px-4 py-3 text-xs">
            <p className="font-bold theme-lavender-accent">
              Status Saat Ini: {formatRelativeDue(srs.nextReviewAt)}
            </p>
            <p className="mt-0.5 text-[var(--ink-secondary)] tabular-nums">
              Ulangan lancar: {srs.repetitions}× • Lupa: {srs.lapses}× • Ease: {srs.easeFactor}
            </p>
          </div>
        )}

        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]">
            <Clock aria-hidden="true" className="h-3.5 w-3.5 theme-butter-accent" />
            <span>Ulang dalam hitungan jam</span>
          </p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {HOUR_PRESETS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => handleApplyPreset(h, 'jam')}
                className="min-h-11 rounded-xl theme-butter text-xs font-bold theme-butter-accent transition active:scale-95"
              >
                {h} jam
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)]">
            <Calendar aria-hidden="true" className="h-3.5 w-3.5 theme-sage-accent" />
            <span>Ulang dalam hitungan hari</span>
          </p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {DAY_PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleApplyPreset(d, 'hari')}
                className="min-h-11 rounded-xl theme-sage text-xs font-bold theme-sage-accent transition active:scale-95"
              >
                {d} hari
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleSubmitCustom}
          className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-3.5 space-y-3"
        >
          <label
            htmlFor="anki-custom-amount"
            className="block text-xs font-bold text-[var(--ink-primary)]"
          >
            Pilih durasi kustom
          </label>
          <div className="flex items-center gap-2">
            <input
              id="anki-custom-amount"
              type="number"
              min={1}
              max={365}
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="min-h-11 w-24 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] px-3 text-center text-sm font-bold text-[var(--ink-primary)] tabular-nums"
            />
            <div
              role="tablist"
              aria-label="Satuan waktu muraja'ah"
              className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={customUnit === 'jam'}
                onClick={() => setCustomUnit('jam')}
                className={`min-h-10 rounded-lg text-xs font-bold transition ${
                  customUnit === 'jam'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Jam
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={customUnit === 'hari'}
                onClick={() => setCustomUnit('hari')}
                className={`min-h-10 rounded-lg text-xs font-bold transition ${
                  customUnit === 'hari'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Hari
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-11 w-full rounded-full bg-[#18191F] text-xs font-bold text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
          >
            Simpan Jadwal ({Math.max(1, Number(customAmount) || 1)} {customUnit})
          </button>
        </form>

        {srs && (
          <button
            type="button"
            onClick={() => {
              onResetSchedule();
              onResetToBelum?.();
              onClose();
            }}
            className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-surface)] text-xs font-semibold text-[var(--ink-secondary)] transition active:scale-95 hover:text-[var(--ink-primary)]"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Hapus Jadwal &amp; Reset Status</span>
          </button>
        )}
      </div>
    </BottomSheet>
  );
};
