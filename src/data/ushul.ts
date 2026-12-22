import type { KitabData } from '../types/mutun';
import { ushulPart1 } from './ushul/part1';
import { ushulPart2 } from './ushul/part2';
import { ushulPart3 } from './ushul/part3';

export const ushulKitab: KitabData = {
  id: 'ushul',
  mustawa: 'mustawa-1',
  order: 3,
  ready: true,
  arabicTitle: 'الْأُصُولُ الثَّلَاثَةُ وَأَدِلَّتُهَا',
  latinTitle: 'Al-Ushul Ats-Tsalatsah',
  shortDesc: 'Tiga landasan utama lengkap dengan seluruh dalilnya (18 maqtha’ utuh sesuai audio Qari).',
  author: 'Syaikh Muhammad bin Abdul Wahhab',
  syarahBook: 'Taisir Al-Wushul Syarh Tsalatsatil Ushul',
  theme: 'butter',
  maqtha: [...ushulPart1, ...ushulPart2, ...ushulPart3],
};
