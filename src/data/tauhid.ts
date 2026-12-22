import type { KitabData } from '../types/mutun';
import { tauhidPart1 } from './tauhid/part1';
import { tauhidPart2 } from './tauhid/part2';
import { tauhidPart3 } from './tauhid/part3';

/**
 * Kitab At-Tauhid Alladzi Huwa Haqqullahi 'alal 'Abid — Syaikh Muhammad bin Abdul Wahhab (Mustawa 2)
 * Lengkap 67 bab 100% verbatim edisi resmi Mutun Thalibil 'Ilmi (Tahqiq Syaikh Dr. Abdul Muhsin Al-Qasim, Cet. ke-6).
 */
export const tauhidKitab: KitabData = {
  id: 'tauhid',
  mustawa: 'mustawa-2',
  order: 3,
  ready: true,
  arabicTitle: 'كِتَابُ التَّوْحِيدِ',
  latinTitle: 'Kitabut Tauhid',
  shortDesc: '67 bab lengkap edisi hafalan resmi tentang hak Allah atas hamba dan segala perusak tauhid.',
  author: 'Syaikh Muhammad bin Abdul Wahhab',
  syarahBook: 'Fathul Majid / Syarh Kitabit Tauhid',
  theme: 'butter',
  maqtha: [...tauhidPart1, ...tauhidPart2, ...tauhidPart3],
};
