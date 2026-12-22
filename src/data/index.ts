import { adzkarKitab } from './adzkar';
import { nawaqidKitab } from './nawaqid';
import { qawaidKitab } from './qawaid';
import { ushulKitab } from './ushul';
import { arbainKitab } from './arbain';
import { tuhfahKitab } from './tuhfah';
import { syurutKitab } from './syurut';
import { tauhidKitab } from './tauhid';
import { baiquniyyahKitab } from './baiquniyyah';
import { kasyfuKitab } from './kasyfu';
import { MUSTAWA_LIST, PLANNED_KITAB_LIST } from './catalog';
import type { KitabData, KitabId, Maqtha, MustawaId } from '../types/mutun';

export { MUSTAWA_LIST };

/**
 * Urutan resmi seluruh kurikulum Mutun Thalibil 'Ilmi (Tamhidi, Mustawa 1–4)
 * dan Matan Pilihan (Tersendiri).
 *
 * Saat ini 8 Kitab SIAP HAFAL PENUH (117 Maqtha'):
 * - Mustawa 1: Nawaqidul Islam (12), Al-Qawa'id Al-Arba' (10), Al-Ushul Ats-Tsalatsah (12), Al-Arba'un An-Nawawiyyah (42)
 * - Mustawa 2: Tuhfatul Athfal (9 bab / 61 bait), Syurutush Shalah (10)
 * - Mustawa 3: Al-Baiquniyyah (8 bab / 34 bait)
 * - Matan Pilihan: Kasyfusy Syubuhat (14)
 */
const MUSTAWA_ORDER: Record<MustawaId, number> = {
  tamhidi: 0,
  'mustawa-1': 1,
  'mustawa-2': 2,
  'mustawa-3': 3,
  'mustawa-4': 4,
  pilihan: 5,
};

export const KITAB_LIST: KitabData[] = [
  adzkarKitab,
  nawaqidKitab,
  qawaidKitab,
  ushulKitab,
  arbainKitab,
  tuhfahKitab,
  syurutKitab,
  tauhidKitab,
  baiquniyyahKitab,
  kasyfuKitab,
  ...PLANNED_KITAB_LIST,
].sort((a, b) => {
  const mDiff = MUSTAWA_ORDER[a.mustawa] - MUSTAWA_ORDER[b.mustawa];
  return mDiff !== 0 ? mDiff : a.order - b.order;
});

export const READY_KITAB_LIST: KitabData[] = KITAB_LIST.filter((k) => k.ready);

export const TOTAL_MAQTHA_COUNT = READY_KITAB_LIST.reduce(
  (sum, kitab) => sum + kitab.maqtha.length,
  0
);

export function getKitabById(kitabId: KitabId): KitabData {
  return KITAB_LIST.find((k) => k.id === kitabId) ?? READY_KITAB_LIST[0];
}

export function getKitabsByMustawa(mustawa: MustawaId): KitabData[] {
  return KITAB_LIST.filter((k) => k.mustawa === mustawa);
}

export function findMaqtha(
  kitabId: KitabId,
  maqthaId: string
): { kitab: KitabData; maqtha: Maqtha; index: number } | null {
  const kitab = KITAB_LIST.find((k) => k.id === kitabId);
  if (!kitab || !kitab.ready) return null;
  const index = kitab.maqtha.findIndex((m) => m.id === maqthaId);
  if (index === -1) return null;
  return { kitab, maqtha: kitab.maqtha[index], index };
}
