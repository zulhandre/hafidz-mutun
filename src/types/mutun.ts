export type MustawaId =
  | 'tamhidi'
  | 'mustawa-1'
  | 'mustawa-2'
  | 'mustawa-3'
  | 'mustawa-4'
  | 'pilihan';

export type KitabId =
  // Tamhidi
  | 'adzkar'
  // Mustawa 1
  | 'nawaqid'
  | 'qawaid'
  | 'ushul'
  | 'arbain'
  // Mustawa 2
  | 'tuhfah'
  | 'syurut'
  | 'tauhid'
  // Mustawa 3
  | 'baiquniyyah'
  | 'ilbiri'
  | 'ajurrumiyyah'
  | 'wasithiyyah'
  // Mustawa 4
  | 'waraqat'
  | 'unwan'
  | 'rahbiyyah'
  | 'thahawiyyah'
  // Matan Pilihan / Tersendiri
  | 'kasyfu'
  | 'bulughul'
  | 'umdah'
  | 'jazariyyah';

export type KitabTheme = 'sage' | 'lavender' | 'butter' | 'periwinkle';

export type HafalanStatus = 'belum' | 'ragu' | 'mutqin';

export type RecallMode = 'baca' | 'awal' | 'lima-puluh' | 'uji';

export type LayoutMode = 'kutaib' | 'fleksibel';

export type AnkiRating = 'again' | 'hard' | 'good' | 'easy';

export interface AnkiSrsData {
  nextReviewAt: number;
  intervalHours: number;
  easeFactor: number;
  repetitions: number;
  lapses: number;
  lastRating?: AnkiRating | 'custom';
  lastReviewedAt?: number;
}

export type AppTab = 'beranda' | 'hafal' | 'murajaah';

export interface WordPair {
  ar: string;
  id: string;
}

export interface SyarahContent {
  ijmali: string;
  tarifat: string[];
  fawaid: string[];
}

export interface Maqtha {
  id: string;
  bab: string;
  judul: string;
  audioStart: number;
  audioEnd: number;
  words: WordPair[];
  kutaibLines?: number[][];
  terjemah: string;
  syarah: SyarahContent;
}

export interface MustawaMeta {
  id: MustawaId;
  shortLabel: string;
  title: string;
  subtitle: string;
  theme: KitabTheme;
}

export interface KitabData {
  id: KitabId;
  mustawa: MustawaId;
  order: number;
  arabicTitle: string;
  latinTitle: string;
  shortDesc: string;
  author: string;
  syarahBook: string;
  theme: KitabTheme;
  /** true jika nash & syarah sudah tersedia siap hafal; false untuk slot katalog tahap berikutnya */
  ready: boolean;
  /** Label jumlah target jika belum diisi (misal "67 Bab" atau "1.596 Hadits") */
  plannedCountLabel?: string;
  maqtha: Maqtha[];
}

export interface MaqthaProgress {
  status: HafalanStatus;
  tikrar: number;
  hasyiyah: string;
  srs?: AnkiSrsData;
  updatedAt?: number;
}

export interface UserSettings {
  showHarakat: boolean;
  showTranslation: boolean;
  showInterlinear: boolean;
  darkMode: boolean;
  arabicFontSize: number;
  tikrarTarget: 5 | 10 | 20;
  autoAdvance: boolean;
  layoutMode: LayoutMode;
}

export interface LastOpened {
  kitabId: KitabId;
  maqthaId: string;
}

export interface HafidzStoreState {
  progress: Record<string, MaqthaProgress>;
  lastOpened: LastOpened;
  settings: UserSettings;
  profileUpdatedAt?: number;
}
