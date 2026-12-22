import React from 'react';
import {
  Moon,
  Sun,
  Minus,
  Plus,
  Type,
  BookOpen,
  Repeat,
  Lock,
  AlignRight,
  Maximize2,
} from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { LayoutMode, UserSettings } from '../types/mutun';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({
  icon,
  label,
  checked,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition active:bg-[var(--bg-subtle)]"
  >
    <div className="flex items-center gap-3 min-w-0">
      <span className="text-[var(--ink-secondary)]">{icon}</span>
      <span className="text-sm font-semibold text-[var(--ink-primary)]">{label}</span>
    </div>
    <div
      aria-hidden="true"
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
        checked ? 'bg-[#18191F] dark:bg-[#C9B6FA]' : 'bg-[var(--border-soft)]'
      }`}
    >
      <span
        className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white dark:bg-[#18191F] shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </div>
  </button>
);

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  open,
  onClose,
  settings,
  onUpdateSettings,
  focusMode = false,
  onToggleFocusMode,
}) => {
  const targets: Array<5 | 10 | 20> = [5, 10, 20];
  const isKutaib = settings.layoutMode === 'kutaib';

  const adjustFont = (delta: number) => {
    const next = Math.max(22, Math.min(40, settings.arabicFontSize + delta));
    onUpdateSettings({ arabicFontSize: next });
  };

  const setLayoutMode = (layoutMode: LayoutMode) => {
    onUpdateSettings({ layoutMode });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Tampilan">
      <div className="space-y-4 pb-4">
        <div
          role="tablist"
          aria-label="Tata letak matan"
          className="grid grid-cols-2 gap-1 rounded-2xl bg-[var(--bg-subtle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isKutaib}
            onClick={() => setLayoutMode('kutaib')}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
              isKutaib
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <Lock aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Kutaib</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isKutaib}
            onClick={() => setLayoutMode('fleksibel')}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
              !isKutaib
                ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <AlignRight aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Fleksibel</span>
          </button>
        </div>

        {!isKutaib && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] px-4 py-2.5">
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              Ukuran Huruf
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustFont(-2)}
                aria-label="Perkecil huruf Arab"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-primary)] transition active:scale-95"
              >
                <Minus aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="min-w-[36px] text-center text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                {settings.arabicFontSize}
              </span>
              <button
                type="button"
                onClick={() => adjustFont(2)}
                aria-label="Perbesar huruf Arab"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#18191F] text-white transition active:scale-95 dark:bg-[#C9B6FA] dark:text-[#18191F]"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-[var(--border-soft)] overflow-hidden rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-canvas)]">
          <ToggleRow
            icon={<Type aria-hidden="true" className="h-4 w-4" />}
            label="Harakat"
            checked={settings.showHarakat}
            onToggle={() => onUpdateSettings({ showHarakat: !settings.showHarakat })}
          />
          <ToggleRow
            icon={<BookOpen aria-hidden="true" className="h-4 w-4" />}
            label="Terjemahan"
            checked={settings.showTranslation}
            onToggle={() => onUpdateSettings({ showTranslation: !settings.showTranslation })}
          />
          <ToggleRow
            icon={
              settings.darkMode ? (
                <Moon aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Sun aria-hidden="true" className="h-4 w-4" />
              )
            }
            label="Mode Gelap"
            checked={settings.darkMode}
            onToggle={() => onUpdateSettings({ darkMode: !settings.darkMode })}
          />
          {onToggleFocusMode && (
            <ToggleRow
              icon={<Maximize2 aria-hidden="true" className="h-4 w-4" />}
              label="Mode Fokus"
              checked={focusMode}
              onToggle={onToggleFocusMode}
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-canvas)] px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--ink-primary)]">
            <Repeat aria-hidden="true" className="h-4 w-4 text-[var(--ink-secondary)]" />
            <span>Target Tikrar</span>
          </div>
          <div className="flex items-center gap-1.5">
            {targets.map((val) => {
              const active = settings.tikrarTarget === val;
              return (
                <button
                  key={val}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ tikrarTarget: val })}
                  className={`min-h-11 min-w-11 rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                    active
                      ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F]'
                      : 'border border-[var(--border-soft)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {val}×
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </BottomSheet>
  );
};
