/**
 * Pemetaan halaman cetak & pemenggalan baris persis Kutaib resmi
 * Mutun Thalibil 'Ilmi Mustawa 1 (Cetakan ke-6, Syaikh Dr. Abdul Muhsin Al-Qasim).
 */
export interface KutaibExactMeta {
  /** Nomor halaman cetak Kutaib (angka Arab-Hindi, mis. "٧٩" atau "٨٠–٨٢") */
  pageAr: string;
  /** Judul rubrik Arab di puncak halaman Kutaib (mis. "الحَدِيثُ الأَوَّلُ") */
  headingAr?: string;
  /** Pemenggalan baris baku berdasarkan indeks kata (bila dipetakan 1-ke-1 dari PDF cetak) */
  lines?: number[][];
}

function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i++) out.push(i);
  return out;
}

const ARBAIN_ORDINALS = [
  'الأَوَّلُ', 'الثَّانِي', 'الثَّالِثُ', 'الرَّابِعُ', 'الخَامِسُ',
  'السَّادِسُ', 'السَّابِعُ', 'الثَّامِنُ', 'التَّاسِعُ', 'العَاشِرُ',
  'الحَادِيَ عَشَرَ', 'الثَّانِيَ عَشَرَ', 'الثَّالِثَ عَشَرَ', 'الرَّابِعَ عَشَرَ', 'الخَامِسَ عَشَرَ',
  'السَّادِسَ عَشَرَ', 'السَّابِعَ عَشَرَ', 'الثَّامِنَ عَشَرَ', 'التَّاسِعَ عَشَرَ', 'العِشْرُونَ',
  'الحَادِي وَالعِشْرُونَ', 'الثَّانِي وَالعِشْرُونَ', 'الثَّالِثُ وَالعِشْرُونَ', 'الرَّابِعُ وَالعِشْرُونَ', 'الخَامِسُ وَالعِشْرُونَ',
  'السَّادِسُ وَالعِشْرُونَ', 'السَّابِعُ وَالعِشْرُونَ', 'الثَّامِنُ وَالعِشْرُونَ', 'التَّاسِعُ وَالعِشْرُونَ', 'الثَّلَاثُونَ',
  'الحَادِي وَالثَّلَاثُونَ', 'الثَّانِي وَالثَّلَاثُونَ', 'الثَّالِثُ وَالثَّلَاثُونَ', 'الرَّابِعُ وَالثَّلَاثُونَ', 'الخَامِسُ وَالثَّلَاثُونَ',
  'السَّادِسُ وَالثَّلَاثُونَ', 'السَّابِعُ وَالثَّلَاثُونَ', 'الثَّامِنُ وَالثَّلَاثُونَ', 'التَّاسِعُ وَالثَّلَاثُونَ', 'الأَرْبَعُونَ',
  'الحَادِي وَالأَرْبَعُونَ', 'الثَّانِي وَالأَرْبَعُونَ', 'الثَّالِثُ وَالأَرْبَعُونَ', 'الرَّابِعُ وَالأَرْبَعُونَ', 'الخَامِسُ وَالأَرْبَعُونَ',
  'السَّادِسُ وَالأَرْبَعُونَ', 'السَّابِعُ وَالأَرْبَعُونَ', 'الثَّامِنُ وَالأَرْبَعُونَ', 'التَّاسِعُ وَالأَرْبَعُونَ', 'الخَمْسُونَ',
];

const ARBAIN_PAGES: string[] = [
  '٧٩', '٨٠–٨٢', '٨٣', '٨٤–٨٥', '٨٦', '٨٧–٨٨', '٨٩', '٩٠', '٩١', '٩٢',
  '٩٣', '٩٤', '٩٥', '٩٦', '٩٧', '٩٨', '٩٩', '١٠٠', '١٠١–١٠٢', '١٠٣',
  '١٠٤', '١٠٥', '١٠٦', '١٠٧–١٠٩', '١١٠–١١١', '١١٢', '١١٣', '١١٤', '١١٥–١١٦', '١١٧',
  '١١٨', '١١٩', '١٢٠', '١٢١', '١٢٢', '١٢٣–١٢٤', '١٢٥', '١٢٦', '١٢٧', '١٢٨',
  '١٢٩', '١٣٠', '١٣١', '١٣٢', '١٣٣', '١٣٤–١٣٥', '١٣٦', '١٣٧', '١٣٨', '١٣٩–١٤٠',
];

const BASE_EXACT_MAP: Record<string, KutaibExactMeta> = {
  // Nawaqidul Islam (Kutaib hal. 25–28)
  'nq-01': {
    pageAr: '٢٥',
    lines: [range(0, 3), range(4, 10)],
  },
  'nq-02': {
    pageAr: '٢٥',
    lines: [range(0, 5), range(6, 14), range(15, 23), range(24, 30)],
  },
  'nq-03': {
    pageAr: '٢٥',
    lines: [range(0, 6), range(7, 11), range(12, 13)],
  },
  'nq-04': {
    pageAr: '٢٥',
    lines: [range(0, 6), range(7, 12), range(13, 13)],
  },
  'nq-05': {
    pageAr: '٢٦',
    lines: [range(0, 7), range(8, 15), range(16, 21), range(22, 25)],
  },
  'nq-06': {
    pageAr: '٢٦',
    lines: [range(0, 6), range(7, 13), range(14, 21), range(22, 24)],
  },
  'nq-07': {
    pageAr: '٢٦',
    lines: [range(0, 6), range(7, 13), range(14, 20), range(21, 26)],
  },
  'nq-08': {
    pageAr: '٢٧',
    lines: [range(0, 5), range(6, 12), range(13, 20), range(21, 24)],
  },
  'nq-09': {
    pageAr: '٢٧',
    lines: [range(0, 4), range(5, 11), range(12, 19)],
  },
  'nq-10': {
    pageAr: '٢٧',
    lines: [range(0, 6), range(7, 13), range(14, 20), range(21, 28)],
  },
  'nq-11': {
    pageAr: '٢٧–٢٨',
    lines: [range(0, 5), range(6, 12), range(13, 21), range(22, 25)],
  },
  'nq-12': {
    pageAr: '٢٨',
  },

  // Al-Qawa'id Al-Arba' (Kutaib hal. 31–40)
  'qa-01': { pageAr: '٣١' },
  'qa-02': { pageAr: '٣١' },
  'qa-03': { pageAr: '٣٢' },
  'qa-04': { pageAr: '٣٢–٣٣' },
  'qa-05': { pageAr: '٣٣', headingAr: 'القَاعِدَةُ الأُولَى' },
  'qa-06': { pageAr: '٣٤', headingAr: 'القَاعِدَةُ الثَّانِيَةُ' },
  'qa-07': { pageAr: '٣٤–٣٥' },
  'qa-08': { pageAr: '٣٦', headingAr: 'القَاعِدَةُ الثَّالِثَةُ' },
  'qa-09': { pageAr: '٣٦–٣٩' },
  'qa-10': { pageAr: '٤٠', headingAr: 'القَاعِدَةُ الرَّابِعَةُ' },

  // Al-Ushul Ats-Tsalatsah (Kutaib hal. 43–74)
  'us-01': { pageAr: '٤٣–٤٤' },
  'us-02': { pageAr: '٤٥–٤٦' },
  'us-03': { pageAr: '٤٧' },
  'us-04': { pageAr: '٤٨' },
  'us-05': { pageAr: '٤٩–٥٠', headingAr: '[الأَصْلُ الأَوَّلُ]' },
  'us-06': { pageAr: '٥١–٥٢' },
  'us-07': { pageAr: '٥٢–٥٣' },
  'us-08': { pageAr: '٥٤–٥٥' },
  'us-09': { pageAr: '٥٦', headingAr: 'الأَصْلُ الثَّانِي' },
  'us-10': { pageAr: '٥٧–٥٩' },
  'us-11': { pageAr: '٦٠' },
  'us-12': { pageAr: '٦١–٦٤' },
  'us-13': { pageAr: '٦٥', headingAr: 'الأَصْلُ الثَّالِثُ' },
  'us-14': { pageAr: '٦٦' },
  'us-15': { pageAr: '٦٧–٦٨' },
  'us-16': { pageAr: '٦٩–٧١' },
  'us-17': { pageAr: '٧٢–٧٣' },
  'us-18': { pageAr: '٧٣–٧٤' },

  // Al-Arba'un An-Nawawiyyah — pemenggalan baris 1-ke-1 persis PDF cetak
  'ar-01': {
    pageAr: '٧٩',
    headingAr: 'الحَدِيثُ الأَوَّلُ',
    lines: [
      range(0, 6),
      range(7, 15),
      range(16, 21),
      range(22, 29),
      range(30, 36),
      range(37, 43),
      range(44, 50),
      range(51, 59),
      range(60, 65),
      range(66, 71),
      range(72, 79),
      range(80, 82),
    ],
  },
};

export function getKutaibExactMeta(maqthaId: string): KutaibExactMeta | undefined {
  if (BASE_EXACT_MAP[maqthaId]) return BASE_EXACT_MAP[maqthaId];

  const arMatch = /^ar-(\d{2})$/.exec(maqthaId);
  if (arMatch) {
    const idx = Number(arMatch[1]) - 1;
    if (idx >= 0 && idx < ARBAIN_ORDINALS.length) {
      return {
        pageAr: ARBAIN_PAGES[idx],
        headingAr: `الحَدِيثُ ${ARBAIN_ORDINALS[idx]}`,
      };
    }
  }

  return undefined;
}
