import type { KitabData } from '../types/mutun';
import { arbainPart1 } from './arbain/part1';
import { arbainPart2 } from './arbain/part2';
import { arbainPart3 } from './arbain/part3';

export const arbainKitab: KitabData = {
  id: 'arbain',
  mustawa: 'mustawa-1',
  order: 4,
  ready: true,
  arabicTitle: 'الْأَرْبَعُونَ النَّوَوِيَّةُ',
  latinTitle: "Al-Arba'un An-Nawawiyyah",
  shortDesc: '50 hadits pokok agama (42 Arba’in An-Nawawiyyah + 8 Ziyadah Ibnu Rajab) edisi resmi Mutun Thalibil ‘Ilmi.',
  author: 'Imam An-Nawawi & Al-Hafizh Ibnu Rajab',
  syarahBook: "Syarh Al-Arba'in An-Nawawiyyah",
  theme: 'periwinkle',
  maqtha: [...arbainPart1, ...arbainPart2, ...arbainPart3],
};
