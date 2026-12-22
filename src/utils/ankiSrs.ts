import type { AnkiRating, AnkiSrsData, HafalanStatus, MaqthaProgress } from '../types/mutun';

const HOUR_MS = 60 * 60 * 1000;
const DAY_HOURS = 24;
const DEFAULT_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_EASE = 3.2;

export interface AnkiIntervalPreview {
  rating: AnkiRating;
  label: string;
  intervalHours: number;
  intervalText: string;
  shortText: string;
}

export function formatShortInterval(hours: number): string {
  if (hours <= 0) return 'Ulang';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < DAY_HOURS) return `${Math.round(hours)}j`;
  const days = Math.round(hours / DAY_HOURS);
  if (days >= 30 && days % 30 === 0) return `${days / 30}bl`;
  return `${days}h`;
}

export function formatIntervalLabel(hours: number): string {
  if (hours <= 0) return 'Ulang';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins} mnt`;
  }
  if (hours < DAY_HOURS) {
    const h = Math.round(hours);
    return `${h} jam`;
  }
  const days = Math.round(hours / DAY_HOURS);
  if (days >= 30 && days % 30 === 0) {
    return `${days / 30} bln`;
  }
  return `${days} hari`;
}

export function formatRelativeDue(nextReviewAt: number, now = Date.now()): string {
  const diffMs = nextReviewAt - now;
  if (diffMs <= 60 * 1000) {
    const overdueHours = Math.floor(Math.abs(diffMs) / HOUR_MS);
    if (overdueHours < 1) return 'Siap diulang sekarang';
    if (overdueHours < 24) return `Jatuh tempo ${overdueHours} jam lalu`;
    const overdueDays = Math.floor(overdueHours / 24);
    return `Jatuh tempo ${overdueDays} hari lalu`;
  }

  const mins = Math.ceil(diffMs / (60 * 1000));
  if (mins < 60) return `Dalam ${mins} menit`;

  const hours = Math.round(diffMs / HOUR_MS);
  if (hours < 24) return `Dalam ${hours} jam`;

  const days = Math.round(hours / 24);
  if (days === 1) return 'Besok';
  return `${days} hari lagi`;
}

function computeNextHours(current: AnkiSrsData | undefined, rating: AnkiRating): number {
  const reps = current?.repetitions ?? 0;
  const ease = current?.easeFactor ?? DEFAULT_EASE;
  const prevHours = current?.intervalHours ?? 0;

  if (rating === 'again') {
    return 0;
  }

  if (rating === 'hard') {
    if (reps === 0 || prevHours < 12) return 6;
    if (prevHours < DAY_HOURS) return 12;
    return Math.max(DAY_HOURS, Math.round((prevHours * 1.2) / DAY_HOURS) * DAY_HOURS);
  }

  if (rating === 'good') {
    if (reps === 0 || prevHours < DAY_HOURS) return DAY_HOURS;
    if (reps === 1) return 3 * DAY_HOURS;
    const nextDays = Math.max(2, Math.round((prevHours / DAY_HOURS) * ease));
    return nextDays * DAY_HOURS;
  }

  // easy
  if (reps === 0 || prevHours < DAY_HOURS) return 4 * DAY_HOURS;
  if (reps === 1) return 7 * DAY_HOURS;
  const nextDays = Math.max(4, Math.round((prevHours / DAY_HOURS) * ease * 1.3));
  return nextDays * DAY_HOURS;
}

export function previewAnkiIntervals(current?: AnkiSrsData): AnkiIntervalPreview[] {
  const items: Array<{ rating: AnkiRating; label: string }> = [
    { rating: 'again', label: 'Lupa' },
    { rating: 'hard', label: 'Sulit' },
    { rating: 'good', label: 'Lancar' },
    { rating: 'easy', label: 'Kuat' },
  ];

  return items.map((item) => {
    const intervalHours = computeNextHours(current, item.rating);
    return {
      rating: item.rating,
      label: item.label,
      intervalHours,
      intervalText: formatIntervalLabel(intervalHours),
      shortText: formatShortInterval(intervalHours),
    };
  });
}

export function applyAnkiRating(
  current: AnkiSrsData | undefined,
  rating: AnkiRating,
  now = Date.now()
): { srs: AnkiSrsData; suggestedStatus: HafalanStatus } {
  const prevEase = current?.easeFactor ?? DEFAULT_EASE;
  const prevReps = current?.repetitions ?? 0;
  const prevLapses = current?.lapses ?? 0;
  const intervalHours = computeNextHours(current, rating);

  if (rating === 'again') {
    return {
      srs: {
        nextReviewAt: now,
        intervalHours: 0,
        easeFactor: Math.max(MIN_EASE, Number((prevEase - 0.2).toFixed(2))),
        repetitions: 0,
        lapses: prevLapses + 1,
        lastRating: 'again',
        lastReviewedAt: now,
      },
      suggestedStatus: 'ragu',
    };
  }

  if (rating === 'hard') {
    return {
      srs: {
        nextReviewAt: now + intervalHours * HOUR_MS,
        intervalHours,
        easeFactor: Math.max(MIN_EASE, Number((prevEase - 0.15).toFixed(2))),
        repetitions: Math.max(1, prevReps),
        lapses: prevLapses,
        lastRating: 'hard',
        lastReviewedAt: now,
      },
      suggestedStatus: intervalHours < DAY_HOURS ? 'ragu' : 'mutqin',
    };
  }

  if (rating === 'good') {
    return {
      srs: {
        nextReviewAt: now + intervalHours * HOUR_MS,
        intervalHours,
        easeFactor: prevEase,
        repetitions: prevReps + 1,
        lapses: prevLapses,
        lastRating: 'good',
        lastReviewedAt: now,
      },
      suggestedStatus: 'mutqin',
    };
  }

  return {
    srs: {
      nextReviewAt: now + intervalHours * HOUR_MS,
      intervalHours,
      easeFactor: Math.min(MAX_EASE, Number((prevEase + 0.15).toFixed(2))),
      repetitions: prevReps + 1,
      lapses: prevLapses,
      lastRating: 'easy',
      lastReviewedAt: now,
    },
    suggestedStatus: 'mutqin',
  };
}

export function applyCustomAnkiSchedule(
  current: AnkiSrsData | undefined,
  amount: number,
  unit: 'jam' | 'hari',
  now = Date.now()
): { srs: AnkiSrsData; suggestedStatus: HafalanStatus } {
  const safeAmount = Math.max(1, Math.min(365, Math.round(amount)));
  const intervalHours = unit === 'jam' ? safeAmount : safeAmount * DAY_HOURS;
  const prevEase = current?.easeFactor ?? DEFAULT_EASE;
  const prevReps = current?.repetitions ?? 0;
  const prevLapses = current?.lapses ?? 0;

  return {
    srs: {
      nextReviewAt: now + intervalHours * HOUR_MS,
      intervalHours,
      easeFactor: prevEase,
      repetitions: Math.max(1, prevReps + (intervalHours >= DAY_HOURS ? 1 : 0)),
      lapses: prevLapses,
      lastRating: 'custom',
      lastReviewedAt: now,
    },
    suggestedStatus: intervalHours >= DAY_HOURS ? 'mutqin' : 'ragu',
  };
}

export function isMaqthaDue(progress: MaqthaProgress, now = Date.now()): boolean {
  if (progress.srs) {
    return progress.srs.nextReviewAt <= now;
  }
  return progress.status === 'ragu';
}
