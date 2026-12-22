import React, { useState, useEffect } from 'react';
import { BookOpenText, NotebookPen, CheckCircle2, Bookmark, ListChecks } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import type { Maqtha } from '../types/mutun';

interface SyarahHasyiyahSheetProps {
  open: boolean;
  onClose: () => void;
  maqtha: Maqtha;
  syarahBook: string;
  hasyiyah: string;
  onSaveHasyiyah: (value: string) => void;
}

export const SyarahHasyiyahSheet: React.FC<SyarahHasyiyahSheetProps> = ({
  open,
  onClose,
  maqtha,
  syarahBook,
  hasyiyah,
  onSaveHasyiyah,
}) => {
  const [activeTab, setActiveTab] = useState<'syarah' | 'hasyiyah'>('syarah');
  const [draft, setDraft] = useState(hasyiyah);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    setDraft(hasyiyah);
    setSaveState('idle');
  }, [maqtha.id, hasyiyah]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    setSaveState('saving');
    onSaveHasyiyah(value);
    window.setTimeout(() => {
      setSaveState('saved');
    }, 220);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={maqtha.judul}
      subtitle={`${maqtha.bab} • ${syarahBook}`}
      maxHeightClass="max-h-[86dvh]"
    >
      <div className="space-y-4 pb-4">
        <div
          role="tablist"
          aria-label="Tab Syarah dan Hasyiyah"
          className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--bg-subtle)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'syarah'}
            onClick={() => setActiveTab('syarah')}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'syarah'
                ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <BookOpenText aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Syarah Al-Qasim</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hasyiyah'}
            onClick={() => setActiveTab('hasyiyah')}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'hasyiyah'
                ? 'bg-[#18191F] text-white dark:bg-[#C9B6FA] dark:text-[#18191F] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <NotebookPen aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Hasyiyah</span>
            {draft.trim().length > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[#1F5B52] dark:bg-[#8CD3C7]"
                />
                <span className="sr-only">(ada catatan tersimpan)</span>
              </>
            )}
          </button>
        </div>

        {activeTab === 'syarah' ? (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5 rounded-[16px] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-primary)]">Rujukan:</span>
              <span>Syaikh Dr. Abdul Muhsin Al-Qasim | {syarahBook}</span>
            </div>

            <section className="rounded-[22px] theme-lavender p-4">
              <div className="flex items-center gap-2 text-xs font-bold theme-lavender-accent">
                <BookOpenText aria-hidden="true" className="h-4 w-4" />
                <span>1. Penjelasan Inti</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-primary)]">
                {maqtha.syarah.ijmali}
              </p>
            </section>

            <section className="rounded-[22px] theme-sage p-4">
              <div className="flex items-center gap-2 text-xs font-bold theme-sage-accent">
                <ListChecks aria-hidden="true" className="h-4 w-4" />
                <span>2. Poin &amp; Pembagian</span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {maqtha.syarah.tarifat.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)]/85 text-[11px] font-bold theme-sage-accent">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-[22px] theme-butter p-4">
              <div className="flex items-center gap-2 text-xs font-bold theme-butter-accent">
                <Bookmark aria-hidden="true" className="h-4 w-4" />
                <span>3. Faidah Penting</span>
              </div>
              <ul className="mt-2.5 space-y-2">
                {maqtha.syarah.fawaid.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--ink-primary)]"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pastel-butter-ink)]"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="hasyiyah-textarea"
                className="text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Catatan Hasyiyah Pribadi
              </label>
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-muted)]"
              >
                {saveState === 'saved' ? (
                  <>
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-[#1F5B52] dark:text-[#8CD3C7]" />
                    <span className="text-[#1F5B52] dark:text-[#8CD3C7]">Tersimpan otomatis</span>
                  </>
                ) : saveState === 'saving' ? (
                  <span>Menyimpan...</span>
                ) : (
                  <span>Simpan otomatis aktif</span>
                )}
              </span>
            </div>

            <textarea
              id="hasyiyah-textarea"
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              rows={8}
              placeholder="Tulis faidah dari guru/ustadz, kaitan dalil, atau pengingat lafazh yang sering tertukar pada maqtha' ini..."
              className="w-full resize-none rounded-[22px] border border-[var(--border-soft)] bg-[var(--bg-canvas)] p-4 text-sm leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[#6D55B3]"
            />
            <p className="text-xs text-[var(--ink-muted)]">
              Seluruh catatan tersimpan lokal di perangkat Anda dan otomatis muncul setiap kali membuka maqtha&apos; ini.
            </p>
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
