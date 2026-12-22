import type { WordPair } from '../types/mutun';

const ARABIC_HARAKAT_REGEX = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const ARABIC_PUNCT_REGEX = /[،؛.:؟!﴿﴾«»—\-()[\]"'،؟….,:;!?]/g;

/**
 * Menghapus tanda baca harakat (tasykil) untuk latihan membaca teks gundul (dhabth).
 */
export function stripHarakat(text: string): string {
  return text.replace(ARABIC_HARAKAT_REGEX, '');
}

/**
 * Menormalisasi kata Arab untuk pencocokan suara (Live Tasmi' ala Tarteel):
 * - Menghapus harakat, tatweel, dan tanda baca
 * - Menyamakan variasi Alif (أ إ آ ٱ -> ا), Ya/Alif Maqshurah (ى ئ -> ي), Ta Marbuthah (ة -> ه)
 */
export function normalizeArabicForMatch(text: string): string {
  return stripHarakat(text)
    .replace(/ـ/g, '')
    .replace(ARABIC_PUNCT_REGEX, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Memecah transkrip ucapan Arab menjadi array token ternormalisasi.
 */
export function tokenizeArabicSpeech(transcript: string): string[] {
  const cleaned = normalizeArabicForMatch(transcript);
  if (!cleaned) return [];
  return cleaned.split(' ').filter(Boolean);
}

/**
 * Menghitung jarak Levenshtein ringan untuk toleransi variasi pengucapan/transkripsi STT.
 */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

/**
 * Mengecek apakah sebuah token matan adalah simbol shalawat (ﷺ) atau simbol non-lafazh.
 */
export function isSalawatSymbol(rawArabic: string): boolean {
  return rawArabic.includes('ﷺ');
}

const SALAWAT_TOKENS = new Set(['صلي', 'الله', 'عليه', 'وسلم']);

/**
 * Membandingkan 1 kata target matan dengan 1 kata hasil transkripsi suara.
 */
export function isArabicWordMatch(targetNorm: string, spokenNorm: string): boolean {
  if (!targetNorm || !spokenNorm) return false;
  if (targetNorm === spokenNorm) return true;

  // Toleransi awalan "ال" atau "و" yang kadang terlepas/tergabung oleh STT
  const stripPrefix = (s: string) => s.replace(/^و/, '').replace(/^ال/, '');
  const tCore = stripPrefix(targetNorm);
  const sCore = stripPrefix(spokenNorm);
  if (tCore.length >= 2 && tCore === sCore) return true;

  const maxLen = Math.max(targetNorm.length, spokenNorm.length);
  const dist = levenshtein(targetNorm, spokenNorm);
  if (maxLen >= 4 && dist <= 1) return true;
  if (maxLen >= 7 && dist <= 2) return true;

  return false;
}

export interface TasmiAlignmentResult {
  cursor: number;
  matchedIndices: Set<number>;
  skippedIndices: Set<number>;
}

/**
 * Memajukan state pencocokan secara progresif dari state sebelumnya (monotonic-friendly).
 * - Tidak pernah mengulang dari 0 bila cursor sudah maju
 * - Memungkinkan perbaikan kata yang sempat terlewat (skipped -> matched)
 * - Mendukung simbol ﷺ dan variasi penggabungan/pemisahan huruf awalan Arab
 */
export function advanceTasmiState(
  words: WordPair[],
  prevState: TasmiAlignmentResult,
  spokenTokens: string[]
): TasmiAlignmentResult {
  const normalizedTargets = words.map((w) =>
    isSalawatSymbol(w.ar) ? '__SALAWAT__' : normalizeArabicForMatch(w.ar)
  );

  const matchedIndices = new Set<number>(prevState.matchedIndices);
  const skippedIndices = new Set<number>(prevState.skippedIndices);

  let cursor = prevState.cursor;
  let sIdx = 0;
  const LOOKAHEAD = 4;

  while (sIdx < spokenTokens.length && cursor < words.length) {
    const spoken = spokenTokens[sIdx];
    const target = normalizedTargets[cursor];

    // Jika target adalah simbol ﷺ
    if (target === '__SALAWAT__') {
      if (SALAWAT_TOKENS.has(spoken)) {
        matchedIndices.add(cursor);
        skippedIndices.delete(cursor);
        while (sIdx < spokenTokens.length && SALAWAT_TOKENS.has(spokenTokens[sIdx])) {
          sIdx++;
        }
        cursor++;
        continue;
      }
      if (
        cursor + 1 < words.length &&
        isArabicWordMatch(normalizedTargets[cursor + 1], spoken)
      ) {
        matchedIndices.add(cursor);
        skippedIndices.delete(cursor);
        matchedIndices.add(cursor + 1);
        skippedIndices.delete(cursor + 1);
        cursor += 2;
        sIdx++;
        continue;
      }
    }

    // Jika target kosong (hanya tanda baca), lewati otomatis
    if (!target) {
      matchedIndices.add(cursor);
      skippedIndices.delete(cursor);
      cursor++;
      continue;
    }

    // 1. Cek kecocokan langsung di posisi cursor
    if (isArabicWordMatch(target, spoken)) {
      matchedIndices.add(cursor);
      skippedIndices.delete(cursor);
      cursor++;
      sIdx++;
      continue;
    }

    // 2. Cek gabungan persis 2 token ucapan (misal STT memisah "و" + "الله" sementara matan "والله")
    if (sIdx + 1 < spokenTokens.length) {
      const combined = spoken + spokenTokens[sIdx + 1];
      if (combined === target) {
        matchedIndices.add(cursor);
        skippedIndices.delete(cursor);
        cursor++;
        sIdx += 2;
        continue;
      }
    }

    // 3. Cek 1 token ucapan yang menggabungkan persis 2 kata matan (misal "فيها" vs "في ها")
    if (cursor + 1 < words.length && normalizedTargets[cursor + 1] !== '__SALAWAT__') {
      const combinedTarget = target + normalizedTargets[cursor + 1];
      if (combinedTarget === spoken) {
        matchedIndices.add(cursor);
        skippedIndices.delete(cursor);
        matchedIndices.add(cursor + 1);
        skippedIndices.delete(cursor + 1);
        cursor += 2;
        sIdx++;
        continue;
      }
    }

    // 4. Cek apakah penghafal sedang memperbaiki kata yang sebelumnya sempat terlewat (skipped)
    let recoveredSkippedIdx = -1;
    for (const skIdx of skippedIndices) {
      const skTarget = normalizedTargets[skIdx];
      if (skTarget && skTarget !== '__SALAWAT__' && isArabicWordMatch(skTarget, spoken)) {
        recoveredSkippedIdx = skIdx;
        break;
      }
    }
    if (recoveredSkippedIdx !== -1) {
      skippedIndices.delete(recoveredSkippedIdx);
      matchedIndices.add(recoveredSkippedIdx);
      sIdx++;
      continue;
    }

    // 5. Lookahead: cek apakah penghafal melompat ke 1..LOOKAHEAD kata berikutnya
    let foundOffset = -1;
    for (let offset = 1; offset <= LOOKAHEAD && cursor + offset < words.length; offset++) {
      const candidate = normalizedTargets[cursor + offset];
      if (candidate === '__SALAWAT__') continue;
      if (isArabicWordMatch(candidate, spoken)) {
        foundOffset = offset;
        break;
      }
    }

    if (foundOffset !== -1) {
      for (let k = 0; k < foundOffset; k++) {
        const idx = cursor + k;
        const skippedTarget = normalizedTargets[idx];
        if (skippedTarget === '__SALAWAT__' || !skippedTarget || matchedIndices.has(idx)) {
          matchedIndices.add(idx);
          skippedIndices.delete(idx);
        } else {
          skippedIndices.add(idx);
        }
      }
      matchedIndices.add(cursor + foundOffset);
      skippedIndices.delete(cursor + foundOffset);
      cursor = cursor + foundOffset + 1;
      sIdx++;
      continue;
    }

    // Tidak cocok dengan target saat ini maupun lookahead (misal mengulang dari awal) -> abaikan tanpa mundur
    sIdx++;
  }

  // Jika sisa akhir hanya simbol ﷺ atau tanda baca, selesaikan otomatis
  while (
    cursor < words.length &&
    (normalizedTargets[cursor] === '__SALAWAT__' || !normalizedTargets[cursor])
  ) {
    matchedIndices.add(cursor);
    skippedIndices.delete(cursor);
    cursor++;
  }

  return { cursor, matchedIndices, skippedIndices };
}

/**
 * Algoritma progressive alignment ala Tarteel dari awal maqtha'.
 */
export function alignSpokenToMatn(
  words: WordPair[],
  spokenTokens: string[]
): TasmiAlignmentResult {
  return advanceTasmiState(
    words,
    { cursor: 0, matchedIndices: new Set(), skippedIndices: new Set() },
    spokenTokens
  );
}

const CLAUSE_END_REGEX = /[،؛.:؟!﴾»—\-]$/;

/**
 * Menentukan indeks kata awal tiap potongan kalimat/klausa untuk mode Active Recall "Awal".
 */
export function getClauseStarterIndices(words: WordPair[]): Set<number> {
  const starters = new Set<number>();
  if (words.length === 0) return starters;

  starters.add(0);
  let wordsSinceStarter = 0;

  for (let i = 1; i < words.length; i++) {
    const prevWord = words[i - 1].ar.trim();
    wordsSinceStarter += 1;

    if (CLAUSE_END_REGEX.test(prevWord) || wordsSinceStarter >= 7) {
      starters.add(i);
      wordsSinceStarter = 0;
    }
  }

  return starters;
}

/**
 * Menghasilkan himpunan indeks kata (~50%) yang disembunyikan secara acak berdasarkan seed.
 */
export function getHalfHiddenIndices(count: number, seed: number): Set<number> {
  const indices = Array.from({ length: count }, (_, i) => i);
  let s = (seed + 1) * 0x6d2b79f5;
  const rand = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const hideCount = Math.ceil(count / 2);
  return new Set(indices.slice(0, hideCount));
}

export function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}
