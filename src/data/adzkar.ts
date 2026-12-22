import type { KitabData } from '../types/mutun';
import { adzkarPart1 } from './adzkar/part1';
import { adzkarPart2 } from './adzkar/part2';

/**
 * Al-Adzkar wal Adab (Mustawa Tamhidi — Mutun Thalibil 'Ilmi)
 * Himpunan Syaikh Dr. Abdul Muhsin Al-Qasim (Cet. ke-3, Turath book_id 568).
 * Lengkap 33 maqtha' (Muqaddimah, Fadha'il, Qismul Adzkar, & Qismul Adab).
 */
export const adzkarKitab: KitabData = {
  id: 'adzkar',
  mustawa: 'tamhidi',
  order: 1,
  ready: true,
  arabicTitle: 'الْأَذْكَارُ وَالْآدَابُ',
  latinTitle: 'Al-Adzkar wal Adab',
  shortDesc: '33 bab lengkap Mustawa Tamhidi: keutamaan ilmu & dzikir, dzikir harian, dan adab penuntut ilmu.',
  author: 'Syaikh Dr. Abdul Muhsin Al-Qasim',
  syarahBook: 'Mutun Thalibil ‘Ilmi — Tamhidi',
  theme: 'periwinkle',
  maqtha: [...adzkarPart1, ...adzkarPart2],
};
