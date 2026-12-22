import { ARABIC_GLOSS_DICT } from '../data/arabicGlossDict';
import type { WordPair } from '../types/mutun';

/**
 * Normalisasi kata Arab menjadi kunci kamus tanpa harakat & tanda baca.
 */
export function normalizeGlossKey(word: string): string {
  return word
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[«»﴿﴾،؛.؟!:—\-()*[\]٠-٩0-9…]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

const PREFIXES: Array<[string, string]> = [
  ['وال', 'dan '],
  ['فال', 'maka '],
  ['بال', 'dengan '],
  ['كال', 'seperti '],
  ['لل', 'bagi '],
  ['و', 'dan '],
  ['ف', 'maka '],
  ['ب', 'dengan '],
  ['ل', 'untuk '],
  ['ك', 'seperti '],
  ['ال', ''],
];

const SUFFIXES: Array<[string, string]> = [
  ['هم', ' mereka'],
  ['هن', ' mereka'],
  ['كم', ' kalian'],
  ['ها', 'nya'],
  ['نا', ' kami'],
  ['ه', 'nya'],
  ['ك', 'mu'],
  ['ي', 'ku'],
];

/**
 * Cari arti ringkas bahasa Indonesia dari satu kata Arab memakai kamus bersama
 * + resolusi awalan/akhiran dasar bahasa Arab.
 */
export function lookupArabicGloss(
  rawWord: string,
  overrides?: Record<string, string>
): string {
  if (rawWord.includes('ﷺ')) return 'shallallahu ‘alaihi wasallam';
  const k = normalizeGlossKey(rawWord);
  if (!k) return '•';

  if (overrides?.[k]) return overrides[k];
  if (ARABIC_GLOSS_DICT[k]) return ARABIC_GLOSS_DICT[k];

  for (const [pref, prefId] of PREFIXES) {
    if (k.startsWith(pref) && k.length - pref.length >= 2) {
      const rest = k.slice(pref.length);
      const hit = ARABIC_GLOSS_DICT[rest] ?? ARABIC_GLOSS_DICT['ال' + rest];
      if (hit) return (prefId + hit).trim();

      for (const [suf, sufId] of SUFFIXES) {
        if (rest.endsWith(suf) && rest.length - suf.length >= 2) {
          const core = rest.slice(0, -suf.length);
          const coreHit = ARABIC_GLOSS_DICT[core] ?? ARABIC_GLOSS_DICT[core + 'ه'];
          if (coreHit) return (prefId + coreHit + sufId).trim();
        }
      }
    }
  }

  for (const [suf, sufId] of SUFFIXES) {
    if (k.endsWith(suf) && k.length - suf.length >= 2) {
      const core = k.slice(0, -suf.length);
      const coreHit = ARABIC_GLOSS_DICT[core] ?? ARABIC_GLOSS_DICT[core + 'ه'];
      if (coreHit) return (coreHit + sufId).trim();
    }
  }

  return 'Lihat Lughatan';
}

/**
 * Memecah nash Arab berharakat penuh menjadi array WordPair { ar, id }
 * secara hemat memori tanpa duplikasi kamus di setiap file kitab besar.
 */
export function buildMaqthaWords(
  arabicText: string,
  overrides?: Record<string, string>
): WordPair[] {
  return arabicText
    .split(/\s+/)
    .filter((token) => token.length > 0 && token !== '*' && token !== '-')
    .map((ar) => ({
      ar,
      id: lookupArabicGloss(ar, overrides),
    }));
}
