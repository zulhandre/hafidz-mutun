import type { KitabId, WordPair } from '../types/mutun';
import { getKutaibExactMeta } from '../data/kutaibExactMustawa1';
import { stripHarakat } from './arabic';

export type KutaibRow =
  | {
      kind: 'basmalah';
      indices: number[];
    }
  | {
      kind: 'heading';
      indices: number[];
    }
  | {
      kind: 'prose';
      lineNumber: number;
      indices: number[];
      justified: boolean;
    }
  | {
      kind: 'bait';
      baitNumber: number;
      shadr: number[];
      ajuz: number[];
    };

export interface KutaibPageLayout {
  rows: KutaibRow[];
  totalLines: number;
  isSyair: boolean;
  maxUnits: number;
  pageAr?: string;
  headingAr?: string;
  rubricIndices: Set<number>;
  compactHonorificIndices: Set<number>;
}

const SYAIR_KITABS = new Set<KitabId>([
  'tuhfah',
  'baiquniyyah',
  'ilbiri',
  'unwan',
  'rahbiyyah',
  'jazariyyah',
]);

const WIDE_LETTERS = new Set(['س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'غ', 'ع', 'ق', 'ف', 'ك', 'م']);
const NARROW_LETTERS = new Set([
  'ا',
  'أ',
  'إ',
  'آ',
  'ٱ',
  'ل',
  'ر',
  'ز',
  'د',
  'ذ',
  'و',
  'ؤ',
  'ء',
  'ة',
  'ه',
  'ى',
  'ي',
  'ئ',
]);

// Target kepadatan baris Kutaib cetak (6–8 kata per baris seperti edisi 8.5×12cm)
const CANONICAL_PROSE_UNITS = 35.5;
const WORD_GAP_UNITS = 1.15;

function cleanToken(ar: string): string {
  return stripHarakat(ar)
    .replace(/[\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[.،,:؛؟!«»()[\]"'{}﴿﴾]/g, '')
    .trim();
}

export function measureWordUnits(ar: string): number {
  const base = stripHarakat(ar).replace(/[\u0670\u06D6-\u06ED]/g, '');
  let total = 0;
  for (const ch of base) {
    if (ch === 'ﷺ') {
      total += 2.2;
    } else if (/[.،,:؛؟!«»()[\]"'{}﴿﴾]/.test(ch)) {
      total += 0.4;
    } else if (WIDE_LETTERS.has(ch)) {
      total += 1.15;
    } else if (NARROW_LETTERS.has(ch)) {
      total += 0.62;
    } else if (/[\u0621-\u064A]/.test(ch)) {
      total += 0.92;
    } else if (ch !== ' ') {
      total += 0.65;
    }
  }
  return Math.max(1.1, total);
}

function measureSliceUnits(words: WordPair[], indices: number[]): number {
  if (indices.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < indices.length; i++) {
    sum += measureWordUnits(words[indices[i]].ar);
    if (i > 0) sum += WORD_GAP_UNITS;
  }
  return sum;
}

function startsWithBasmalah(words: WordPair[]): boolean {
  if (words.length < 4) return false;
  const w0 = cleanToken(words[0].ar);
  const w1 = cleanToken(words[1].ar);
  const w2 = cleanToken(words[2].ar);
  const w3 = cleanToken(words[3].ar);
  return (
    w0 === 'بسم' &&
    w1 === 'الله' &&
    (w2 === 'الرحمن' || w2 === 'الرحمان') &&
    w3 === 'الرحيم'
  );
}

/**
 * Deteksi sorotan warna merah marun (rubrik Kutaib) pada sabda Nabi («...»)
 * serta penanda awal poin pokok (الأول:، الثاني:، القاعدة، ودليل...) agar jangkar visual
 * sama dengan cetakan resmi Kutaib Mutun Thalibil 'Ilmi.
 */
function detectKutaibHighlights(
  kitabId: KitabId,
  words: WordPair[]
): { rubricIndices: Set<number>; compactHonorificIndices: Set<number> } {
  const rubricIndices = new Set<number>();
  const compactHonorificIndices = new Set<number>();

  // Tandai lafazh doa penghormatan pendek (رضي الله عنه / عنهما / عنها / ﷺ) agar proporsional seperti ligatur cetak
  for (let i = 0; i < words.length; i++) {
    const t0 = cleanToken(words[i].ar);
    if (words[i].ar.includes('ﷺ')) {
      compactHonorificIndices.add(i);
    }
    if (
      t0 === 'رضي' &&
      i + 2 < words.length &&
      cleanToken(words[i + 1].ar) === 'الله' &&
      /^عن(ه|ها|هما|هم)$/.test(cleanToken(words[i + 2].ar))
    ) {
      compactHonorificIndices.add(i);
      compactHonorificIndices.add(i + 1);
      compactHonorificIndices.add(i + 2);
    }
    if (
      t0 === 'رحمه' &&
      i + 1 < words.length &&
      cleanToken(words[i + 1].ar) === 'الله'
    ) {
      compactHonorificIndices.add(i);
      compactHonorificIndices.add(i + 1);
    }
  }

  // Untuk Al-Arba'un: teks sabda Nabi di dalam «...» disorot warna rubrik merah/pink Kutaib
  if (kitabId === 'arbain') {
    let inQuote = false;
    for (let i = 0; i < words.length; i++) {
      const ar = words[i].ar;
      if (ar.includes('«')) inQuote = true;
      if (inQuote) rubricIndices.add(i);
      if (ar.includes('»')) inQuote = false;
    }
    return { rubricIndices, compactHonorificIndices };
  }

  // Untuk Nawaqidul Islam: cocokkan sorotan rubrik merah/pink Kutaib cetak (hal. 25–28)
  if (kitabId === 'nawaqid') {
    const startIdx = startsWithBasmalah(words) ? 4 : 0;
    const firstTok = cleanToken(words[startIdx]?.ar ?? '');
    if (firstTok === 'اعلم') {
      for (let i = startIdx; i < words.length; i++) rubricIndices.add(i);
      return { rubricIndices, compactHonorificIndices };
    }
    if (/^(الاول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر)$/.test(firstTok)) {
      rubricIndices.add(startIdx);
      const next1 = cleanToken(words[startIdx + 1]?.ar ?? '');
      rubricIndices.add(startIdx + 1);
      if (/^(من|مظاهره|مظاهرة)$/.test(next1) && startIdx + 2 < words.length) {
        rubricIndices.add(startIdx + 2);
        if (cleanToken(words[startIdx + 2]?.ar ?? '') === 'لم' && startIdx + 3 < words.length) {
          rubricIndices.add(startIdx + 3);
        }
      }
      return { rubricIndices, compactHonorificIndices };
    }
    for (let i = startIdx; i < words.length; i++) {
      const t = cleanToken(words[i].ar);
      if (t === 'ولا' && cleanToken(words[i + 1]?.ar ?? '') === 'فرق') {
        rubricIndices.add(i);
        rubricIndices.add(i + 1);
      } else if (t === 'وكلها') {
        rubricIndices.add(i);
      }
    }
    return { rubricIndices, compactHonorificIndices };
  }

  // Untuk kitab prosa lainnya (Al-Qawa'id, Al-Ushul, Syurut, Tauhid, Adzkar, Kasyfu):
  // sorot penanda rubrik utama di awal kalimat (الأولى:، ودليل...، فإذا قيل لك...؟، فإذا عرفت، ومنهم:، إلخ)
  if (!SYAIR_KITABS.has(kitabId)) {
    const startIdx = startsWithBasmalah(words) ? 4 : 0;
    for (let i = startIdx; i < words.length; i++) {
      const atSentenceStart =
        i === startIdx || /[.؟!:؛]$/.test(words[i - 1].ar.trim());
      if (!atSentenceStart) continue;

      const t0 = cleanToken(words[i].ar);
      const t1 = cleanToken(words[i + 1]?.ar ?? '');

      // Pertanyaan retoris "فإذا قيل لك: ...؟" hingga tanda tanya
      if (t0 === 'فاذا' && t1 === 'قيل') {
        for (let k = i; k < Math.min(words.length, i + 12); k++) {
          rubricIndices.add(k);
          if (words[k].ar.includes('؟')) break;
        }
        continue;
      }

      // Frasa pengantar "فإذا عرفت" / "فإذا دخل" / "وذلك بمعرفة"
      if (
        (t0 === 'فاذا' && /^(عرفت|دخل)$/.test(t1)) ||
        (t0 === 'وذلك' && t1 === 'بمعرفة')
      ) {
        rubricIndices.add(i);
        rubricIndices.add(i + 1);
        continue;
      }

      // Dalil: "ودليل ..." / "فدليل ..." hingga ";" atau ":" atau "قوله"
      if (/^(ودليل|فدليل|والدليل)$/.test(t0) && t1 !== 'قوله') {
        for (let k = i; k < Math.min(words.length, i + 7); k++) {
          if (cleanToken(words[k].ar) === 'قوله') break;
          rubricIndices.add(k);
          if (/[:؛]$/.test(words[k].ar.trim())) break;
        }
        continue;
      }

      // Pembuka berpoin atau definisi hingga tanda ":" dalam 7 kata pertama
      if (
        /^(اعلم|الاولى|الثانية|الثالثة|الرابعة|الخامسة|القاعدة|الاصل|منهم|ومنهم|ومن|ومعناها|ومعنى|وتفسيرها|والشفاعة|فالشفاعة|والشافع|والمشفوع|المرتبة|واركانه|فاركان|واعظم|والهجرة|والخير|والشر|والطواغيت|انهم|ان|وهو|وكل)$/.test(
          t0
        )
      ) {
        const colonIdx = words.findIndex(
          (w, idx) => idx >= i && idx <= Math.min(words.length - 1, i + 7) && w.ar.includes(':')
        );
        if (colonIdx !== -1) {
          for (let k = i; k <= colonIdx; k++) rubricIndices.add(k);
        } else if (i === startIdx) {
          rubricIndices.add(i);
          if (i + 1 < words.length) rubricIndices.add(i + 1);
        }
      }
    }
  }

  return { rubricIndices, compactHonorificIndices };
}

function splitSyairRows(
  words: WordPair[],
  startIndex: number,
  rubricIndices: Set<number>,
  compactHonorificIndices: Set<number>,
  pageAr?: string,
  headingAr?: string
): KutaibPageLayout {
  const rows: KutaibRow[] = [];
  let maxUnits = 16;

  if (startIndex === 4) {
    rows.push({ kind: 'basmalah', indices: [0, 1, 2, 3] });
    maxUnits = Math.max(maxUnits, measureSliceUnits(words, [0, 1, 2, 3]));
  }

  const segments: number[][] = [];
  let current: number[] = [];

  for (let i = startIndex; i < words.length; i++) {
    current.push(i);
    const trimmed = words[i].ar.trim();
    const endsBait = /[.؟!:]$/.test(trimmed);
    if (endsBait) {
      segments.push(current);
      current = [];
    }
  }
  if (current.length > 0) {
    segments.push(current);
  }

  let baitNumber = 0;
  for (const seg of segments) {
    const lastWord = words[seg[seg.length - 1]].ar.trim();
    if (lastWord.endsWith(':') && seg.length <= 6) {
      rows.push({ kind: 'heading', indices: seg });
      maxUnits = Math.max(maxUnits, measureSliceUnits(words, seg));
      continue;
    }

    baitNumber += 1;
    if (seg.length <= 2) {
      rows.push({ kind: 'bait', baitNumber, shadr: seg, ajuz: [] });
      maxUnits = Math.max(maxUnits, measureSliceUnits(words, seg));
      continue;
    }

    const totalWeight = measureSliceUnits(words, seg);
    let splitIdx = -1;

    for (let k = 1; k < seg.length - 1; k++) {
      const w = words[seg[k]].ar.trim();
      if (w.endsWith('،') || w.endsWith('؛')) {
        const leftW = measureSliceUnits(words, seg.slice(0, k + 1));
        const ratio = leftW / Math.max(1, totalWeight);
        if (ratio >= 0.32 && ratio <= 0.68) {
          splitIdx = k + 1;
          break;
        }
      }
    }

    if (splitIdx === -1) {
      let bestDiff = Infinity;
      splitIdx = Math.ceil(seg.length / 2);
      for (let k = 1; k < seg.length; k++) {
        const leftW = measureSliceUnits(words, seg.slice(0, k));
        const rightW = measureSliceUnits(words, seg.slice(k));
        const diff = Math.abs(leftW - rightW);
        if (diff < bestDiff) {
          bestDiff = diff;
          splitIdx = k;
        }
      }
    }

    const shadr = seg.slice(0, splitIdx);
    const ajuz = seg.slice(splitIdx);
    rows.push({ kind: 'bait', baitNumber, shadr, ajuz });
    maxUnits = Math.max(
      maxUnits,
      measureSliceUnits(words, shadr),
      measureSliceUnits(words, ajuz)
    );
  }

  return {
    rows,
    totalLines: baitNumber > 0 ? baitNumber : rows.length,
    isSyair: true,
    maxUnits,
    pageAr,
    headingAr,
    rubricIndices,
    compactHonorificIndices,
  };
}

/**
 * Menghasilkan tata letak baris baku yang deterministik murni dari nash kata Arab
 * (independen terhadap lebar layar, ukuran font, maupun toggle harakat).
 */
export function buildKutaibLayout(
  kitabId: KitabId,
  maqthaId: string,
  words: WordPair[],
  explicitLines?: number[][]
): KutaibPageLayout {
  const exactMeta = getKutaibExactMeta(maqthaId);
  const { rubricIndices, compactHonorificIndices } = detectKutaibHighlights(kitabId, words);
  const resolvedLines = explicitLines ?? exactMeta?.lines;

  // Pastikan pemetaan baris eksplisit mencakup seluruh kata tanpa tertinggal
  if (resolvedLines && resolvedLines.length > 0) {
    const flat = resolvedLines.flat();
    const isComplete =
      flat.length === words.length &&
      flat.every((idx, pos) => idx === pos);

    if (isComplete) {
      const hasBasmalahLine =
        resolvedLines[0].length === 4 && startsWithBasmalah(words);
      let maxUnits = 18;
      let proseLineNum = 0;
      const rows: KutaibRow[] = resolvedLines.map((indices, idx) => {
        const u = measureSliceUnits(words, indices);
        maxUnits = Math.max(maxUnits, u);
        if (idx === 0 && hasBasmalahLine) {
          return { kind: 'basmalah', indices };
        }
        proseLineNum += 1;
        const isLast = idx === resolvedLines.length - 1;
        return {
          kind: 'prose',
          lineNumber: proseLineNum,
          indices,
          justified: !isLast && indices.length >= 4 && u >= 24,
        };
      });

      return {
        rows,
        totalLines: proseLineNum || rows.length,
        isSyair: false,
        maxUnits,
        pageAr: exactMeta?.pageAr,
        headingAr: exactMeta?.headingAr,
        rubricIndices,
        compactHonorificIndices,
      };
    }
  }

  const hasBasmalah = startsWithBasmalah(words);
  const startIndex = hasBasmalah ? 4 : 0;

  if (SYAIR_KITABS.has(kitabId)) {
    return splitSyairRows(
      words,
      startIndex,
      rubricIndices,
      compactHonorificIndices,
      exactMeta?.pageAr,
      exactMeta?.headingAr
    );
  }

  const rows: KutaibRow[] = [];
  let maxUnits = 18;

  if (hasBasmalah) {
    const basmalahIndices = [0, 1, 2, 3];
    rows.push({ kind: 'basmalah', indices: basmalahIndices });
    maxUnits = Math.max(maxUnits, measureSliceUnits(words, basmalahIndices));
  }

  const proseLines: { indices: number[]; hardBreak: boolean }[] = [];
  let current: number[] = [];
  let currentUnits = 0;

  for (let i = startIndex; i < words.length; i++) {
    const rawUnits = measureWordUnits(words[i].ar);
    const wUnits = compactHonorificIndices.has(i) ? rawUnits * 0.78 : rawUnits;
    const needed = current.length === 0 ? wUnits : currentUnits + WORD_GAP_UNITS + wUnits;

    if (current.length > 0 && needed > CANONICAL_PROSE_UNITS) {
      proseLines.push({ indices: current, hardBreak: false });
      current = [i];
      currentUnits = wUnits;
    } else {
      current.push(i);
      currentUnits = needed;
    }

    const trimmed = words[i].ar.trim();
    const isParagraphEnd = /[.؟!]$/.test(trimmed);
    const hasMoreWords = i < words.length - 1;
    if (isParagraphEnd && hasMoreWords && currentUnits >= CANONICAL_PROSE_UNITS * 0.72) {
      proseLines.push({ indices: current, hardBreak: true });
      current = [];
      currentUnits = 0;
    }
  }

  if (current.length > 0) {
    proseLines.push({ indices: current, hardBreak: true });
  }

  // Hindari kata tunggal menggantung di baris terakhir bila baris sebelumnya cukup panjang
  if (proseLines.length >= 2) {
    const last = proseLines[proseLines.length - 1];
    const prev = proseLines[proseLines.length - 2];
    if (
      !prev.hardBreak &&
      last.indices.length === 1 &&
      prev.indices.length >= 5
    ) {
      const moved = prev.indices[prev.indices.length - 1];
      const nextLast = [moved, ...last.indices];
      if (measureSliceUnits(words, nextLast) <= CANONICAL_PROSE_UNITS) {
        prev.indices = prev.indices.slice(0, -1);
        last.indices = nextLast;
      }
    }
  }

  proseLines.forEach((line, idx) => {
    const units = measureSliceUnits(words, line.indices);
    maxUnits = Math.max(maxUnits, units);
    const isLast = idx === proseLines.length - 1;
    // Hanya ratakan penuh pada baris penuh (>= 5 kata & >= 76% lebar baris) agar tidak muncul celah kosong lebar
    const shouldJustify =
      !isLast &&
      !line.hardBreak &&
      line.indices.length >= 5 &&
      units >= CANONICAL_PROSE_UNITS * 0.76;

    rows.push({
      kind: 'prose',
      lineNumber: idx + 1,
      indices: line.indices,
      justified: shouldJustify,
    });
  });

  return {
    rows,
    totalLines: proseLines.length,
    isSyair: false,
    maxUnits,
    pageAr: exactMeta?.pageAr,
    headingAr: exactMeta?.headingAr,
    rubricIndices,
    compactHonorificIndices,
  };
}
