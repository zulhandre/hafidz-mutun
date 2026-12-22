import { normalizeArabicForMatch, stripHarakat, isSalawatSymbol } from './arabic';

export interface LughatanEntry {
  wordType: string;
  root?: string;
  baseForm?: string;
  lughatan: string;
  prefixes?: string[];
  suffix?: string;
}

interface CuratedDef {
  wordType: string;
  root?: string;
  baseForm?: string;
  lughatan: string;
}

/**
 * Kamus Lughatan (bahasa, akar kata 3 huruf/jadzr, dan bentuk sharaf) untuk kosakata inti
 * Mutun Thalibil 'Ilmi Mustawa 1 (Nawaqid, Qawaid, Ushul, dan Arba'in Nawawiyyah).
 */
const CURATED_LUGHATAN: Record<string, CuratedDef> = {
  // Lafzhul Jalalah & Asmaul Husna
  الله: {
    wordType: 'Isim ‘Alam (Lafzhul Jalalah)',
    root: 'أ - ل - ه',
    baseForm: 'الْإِلَٰهُ ← اللَّهُ',
    lughatan:
      'Nama paling agung bagi Rabb semesta alam; secara bahasa berasal dari akar alaha (أَلَهَ) yang berarti disembah dengan penuh cinta dan pengagungan.',
  },
  الرحمن: {
    wordType: 'Isim Shifah (Wazan Fa‘lan)',
    root: 'ر - ح - م',
    baseForm: 'رَحِمَ – يَرْحَمُ',
    lughatan:
      'Bentuk mubalaghah (sangat luas) dari ar-rahmah; menunjukkan rahmat Allah yang luas meliputi seluruh makhluk.',
  },
  الرحيم: {
    wordType: 'Isim Shifah (Wazan Fa‘il)',
    root: 'ر - ح - م',
    baseForm: 'رَحِمَ – يَرْحَمُ',
    lughatan:
      'Sifat rahmat yang menyertai dan khusus tercurah sempurna bagi hamba-hamba yang beriman di dunia dan akhirat.',
  },
  رب: {
    wordType: 'Isim (Mashdar / Shifah)',
    root: 'ر - ب - ب',
    baseForm: 'رَبَّ – يَرُبُّ',
    lughatan:
      'Secara bahasa berarti Al-Malik (Pemilik), Al-Murabbi (Pemelihara/Pendidik), Al-Khaliq (Pencipta), dan Al-Mudabbir (Pengatur).',
  },
  اسم: {
    wordType: 'Isim Mufrad',
    root: 'س - م - و',
    baseForm: 'سَمَا – يَسْمُو',
    lughatan:
      'Berasal dari as-sumuww (ketinggian) atau as-simah (tanda); sebutan yang dengannya sesuatu dikenal dan ditinggikan.',
  },

  // Harf, Dhamir, & Kata Tugas Utama
  في: {
    wordType: 'Harf Jar',
    lughatan: 'Huruf jar yang pada asalnya menunjukkan makna zharfiyyah (di dalam tempat, waktu, atau cakupan makna).',
  },
  من: {
    wordType: 'Harf Jar / Isim Syarth / Maushul',
    lughatan:
      'Jika dibaca "min" (مِنْ) adalah harf jar bermakna permulaan atau sebagian ("dari"); jika dibaca "man" (مَنْ) adalah isim maushul/syarth bermakna "siapa / barang siapa".',
  },
  الي: {
    wordType: 'Harf Jar',
    lughatan: 'Huruf jar yang menunjukkan makna intiha’ul ghayah (tujuan akhir: menuju / kepada / sampai).',
  },
  علي: {
    wordType: 'Harf Jar',
    lughatan: 'Huruf jar yang pada asalnya menunjukkan isti‘la’ (di atas, kewajiban atas, atau tanggungan).',
  },
  عن: {
    wordType: 'Harf Jar',
    lughatan: 'Huruf jar yang bermakna mujawazah (berpaling dari / menjauhi) atau periwayatan ("dari").',
  },
  ان: {
    wordType: 'Harf Taukid / Syarth / Mashdariyyah',
    lughatan:
      'Jika "inna/anna" (إِنَّ/أَنَّ) berfungsi menguatkan makna ("sesungguhnya/bahwa"); jika "in" (إِنْ) adalah huruf syarat ("jika"); jika "an" (أَنْ) adalah huruf mashdariyyah.',
  },
  انما: {
    wordType: 'Adat Hashr (Pembatasan)',
    baseForm: 'إِنَّ + مَا الْكَافَّةُ',
    lughatan:
      'Gabungan "inna" dan "ma kaffah" yang menghasilkan makna hashr (pembatasan kuat): "sesungguhnya hanyalah".',
  },
  لا: {
    wordType: 'Harf Nafyi / Nahyi',
    lughatan:
      'Huruf peniadaan ("tidak / tidak ada") atau huruf larangan bila masuk pada fi‘il mudhari‘ majzum ("janganlah").',
  },
  ما: {
    wordType: 'Harf Nafyi / Isim Maushul / Istifham',
    lughatan:
      'Bisa bermakna peniadaan ("tidak"), kata sambung benda ("apa yang"), atau kata tanya ("apa").',
  },
  لم: {
    wordType: 'Harf Nafyi wa Jazm wa Qalb',
    lughatan:
      'Masuk pada fi‘il mudhari‘ untuk meniadakan dan membalik maknanya ke waktu lampau ("belum / tidak").',
  },
  قد: {
    wordType: 'Harf Tahqiq',
    lughatan:
      'Bila masuk pada fi‘il madhi bermakna tahqiq (penegasan kepastian: "sungguh telah"); bila pada mudhari‘ bermakna taqlil/taktsir.',
  },
  ثم: {
    wordType: 'Harf ‘Athaf',
    lughatan: 'Kata sambung urutan yang disertai jeda waktu atau tingkatan ("kemudian").',
  },
  او: {
    wordType: 'Harf ‘Athaf',
    lughatan: 'Kata sambung pilihan atau perincian ("atau").',
  },
  الا: {
    wordType: 'Adat Istitsna’ / Hashr',
    lughatan: 'Huruf pengecualian ("kecuali / melainkan"); bila didahului peniadaan bermakna pembatasan (hashr).',
  },
  حتي: {
    wordType: 'Harf Ghayah / Jar',
    lughatan: 'Menunjukkan batas akhir tujuan atau waktu ("hingga / sampai").',
  },
  اذا: {
    wordType: 'Zharf Zaman Syarthiyyah',
    lughatan: 'Keterangan waktu syarat yang pada umumnya merujuk peristiwa yang pasti/sering terjadi ("apabila").',
  },
  لو: {
    wordType: 'Harf Syarth Ghair Jazim',
    lughatan: 'Huruf pengandaian untuk perkara yang tidak terjadi atau penegasan kuat ("seandainya / meskipun").',
  },
  هو: {
    wordType: 'Dhamir Munfashil (Kata Ganti)',
    lughatan: 'Kata ganti orang ketiga tunggal maskulin ("dia / ia / Dia-lah").',
  },
  هي: {
    wordType: 'Dhamir Munfashil (Kata Ganti)',
    lughatan: 'Kata ganti orang ketiga tunggal feminin ("dia / ia").',
  },
  هم: {
    wordType: 'Dhamir Munfashil (Kata Ganti)',
    lughatan: 'Kata ganti orang ketiga jamak maskulin ("mereka").',
  },
  هذا: {
    wordType: 'Isim Isyarah (Kata Tunjuk)',
    lughatan: 'Kata tunjuk dekat tunggal maskulin ("ini").',
  },
  هذه: {
    wordType: 'Isim Isyarah (Kata Tunjuk)',
    lughatan: 'Kata tunjuk dekat tunggal feminin atau jamak non-berakal ("ini").',
  },
  ذلك: {
    wordType: 'Isim Isyarah (Kata Tunjuk)',
    lughatan: 'Kata tunjuk jauh maskulin, sering pula dipakai untuk pengagungan makna ("itu / hal tersebut").',
  },
  هولاء: {
    wordType: 'Isim Isyarah Jamak',
    lughatan: 'Kata tunjuk dekat untuk jamak berakal ("mereka ini").',
  },
  الذي: {
    wordType: 'Isim Maushul',
    lughatan: 'Kata sambung tunggal maskulin ("yang").',
  },
  التي: {
    wordType: 'Isim Maushul',
    lughatan: 'Kata sambung tunggal feminin ("yang").',
  },
  الذين: {
    wordType: 'Isim Maushul Jamak',
    lughatan: 'Kata sambung jamak maskulin berakal ("orang-orang yang").',
  },
  كل: {
    wordType: 'Isim Syumul (Menyeluruh)',
    lughatan: 'Menunjukkan keumuman dan cakupan menyeluruh ("setiap / seluruh").',
  },
  غير: {
    wordType: 'Isim Istitsna’ / Idhafah',
    lughatan: 'Menunjukkan makna pengecualian atau kebalikan ("selain / bukan").',
  },
  بين: {
    wordType: 'Zharf Makan / Zaman',
    lughatan: 'Kata keterangan letak atau hubungan tengah ("di antara").',
  },
  عند: {
    wordType: 'Zharf Makan / Zaman',
    lughatan: 'Menunjukkan kedekatan tempat, waktu, atau kepemilikan ("di sisi / pada").',
  },
  بعد: {
    wordType: 'Zharf Zaman',
    lughatan: 'Kata keterangan waktu urutan belakang ("sesudah / setelah").',
  },
  قبل: {
    wordType: 'Zharf Zaman',
    lughatan: 'Kata keterangan waktu urutan depan ("sebelum").',
  },
  مع: {
    wordType: 'Zharf Ma‘iyyah',
    lughatan: 'Menunjukkan kebersamaan ("bersama / beserta").',
  },
  يا: {
    wordType: 'Harf Nida’',
    lughatan: 'Huruf panggilan untuk menarik perhatian ("wahai").',
  },

  // Kosakata Inti Akidah, Mutun & Hadits
  اعلم: {
    wordType: 'Fi‘il Amr (Kata Perintah)',
    root: 'ع - ل - م',
    baseForm: 'عَلِمَ – يَعْلَمُ – اعْلَمْ',
    lughatan:
      'Berasal dari al-‘ilm (mengetahui secara yakin); digunakan ulama di awal risalah untuk menarik perhatian pada perkara sangat penting.',
  },
  العلم: {
    wordType: 'Isim Mashdar',
    root: 'ع - ل - م',
    baseForm: 'عَلِمَ – يَعْلَمُ',
    lughatan:
      'Mengetahui hakikat sesuatu sesuai kenyataan secara pasti; dalam syariat bermakna mengenal Allah, Rasul-Nya, dan Islam dengan dalil.',
  },
  نواقض: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'ن - ق - ض',
    baseForm: 'مفرد: نَاقِضٌ (مِنْ نَقَضَ)',
    lughatan:
      'Bentuk jamak dari "naqidh" (perusak/pengurai); berasal dari naqadha yang secara bahasa berarti mengurai ikatan atau merobohkan bangunan.',
  },
  الاسلام: {
    wordType: 'Isim Mashdar (Wazan If‘al)',
    root: 'س - ل - م',
    baseForm: 'أَسْلَمَ – يُسْلِمُ – إِسْلَامًا',
    lughatan:
      'Secara bahasa berarti berserah diri, tunduk, dan selamat; secara istilah: berserah diri kepada Allah dengan tauhid, taat, dan berlepas diri dari syirik.',
  },
  عشره: {
    wordType: 'Isim ‘Adad (Bilangan)',
    root: 'ع - ش - ر',
    lughatan: 'Bilangan sepuluh; dalam Nawaqidul Islam merujuk 10 pembatal yang paling besar dan sering terjadi.',
  },
  الشرك: {
    wordType: 'Isim Mashdar',
    root: 'ش - ر - ك',
    baseForm: 'أَشْرَكَ – يُشْرِكُ',
    lughatan:
      'Secara bahasa berarti persekutuan/bagian; secara syar‘i: menjadikan tandingan bagi Allah dalam rububiyyah, uluhiyyah, atau asma’ wa shifat-Nya.',
  },
  يشرك: {
    wordType: 'Fi‘il Mudhari‘',
    root: 'ش - ر - ك',
    baseForm: 'أَشْرَكَ – يُشْرِكُ',
    lughatan: 'Mempersekutukan selain Allah bersama Allah dalam ibadah atau hak khusus-Nya.',
  },
  المشركين: {
    wordType: 'Isim Fa‘il (Jamak Mudzakkar Salim)',
    root: 'ش - ر - ك',
    baseForm: 'مفرد: مُشْرِكٌ',
    lughatan: 'Para pelaku kesyirikan yang memalingkan ibadah kepada selain Allah.',
  },
  عباده: {
    wordType: 'Isim Mashdar',
    root: 'ع - ب - د',
    baseForm: 'عَبَدَ – يَعْبُدُ – عِبَادَةً',
    lughatan:
      'Secara bahasa berarti ketundukan dan perendahan diri; secara syar‘i: segala ucapan dan perbuatan lahir maupun batin yang dicintai dan diridhai Allah.',
  },
  تعبد: {
    wordType: 'Fi‘il Mudhari‘',
    root: 'ع - ب - د',
    baseForm: 'عَبَدَ – يَعْبُدُ',
    lughatan: 'Menghambakan diri dan beribadah dengan penuh cinta, takut, dan harap.',
  },
  يعبدون: {
    wordType: 'Fi‘il Mudhari‘ (Jamak)',
    root: 'ع - ب - د',
    baseForm: 'عَبَدَ – يَعْبُدُ',
    lughatan: 'Mereka beribadah/menyembah; pada QS. Adz-Dzariyat: 56 ditafsirkan Ibnu ‘Abbas dengan "mentauhidkan-Ku".',
  },
  التوحيد: {
    wordType: 'Isim Mashdar (Wazan Taf‘il)',
    root: 'و - ح - د',
    baseForm: 'وَحَّدَ – يُوَحِّدُ – تَوْحِيدًا',
    lughatan:
      'Secara bahasa berarti menjadikan sesuatu tunggal/esa; secara syar‘i: mengesakan Allah dalam segala kekhususan-Nya (Rububiyyah, Uluhiyyah, Asma’ wa Shifat).',
  },
  قال: {
    wordType: 'Fi‘il Madhi (Ajwaf)',
    root: 'ق - و - ل',
    baseForm: 'قَالَ – يَقُولُ – قَوْلًا',
    lughatan: 'Berkata, berfirman (untuk Allah), atau bersabda (untuk Rasulullah ﷺ).',
  },
  يقول: {
    wordType: 'Fi‘il Mudhari‘',
    root: 'ق - و - ل',
    baseForm: 'قَالَ – يَقُولُ',
    lughatan: 'Sedang/selalu berkata atau bersabda.',
  },
  قل: {
    wordType: 'Fi‘il Amr',
    root: 'ق - و - ل',
    baseForm: 'قَالَ – يَقُولُ – قُلْ',
    lughatan: 'Kata perintah "Katakanlah!" — huruf waw di tengah gugur karena bertemunya dua sukun.',
  },
  قوله: {
    wordType: 'Isim Mashdar + Dhamir',
    root: 'ق - و - ل',
    baseForm: 'قَوْلٌ + هُ',
    lughatan: 'Ucapan/firman-Nya; merujuk dalil dari firman Allah Ta‘ala.',
  },
  تعالي: {
    wordType: 'Fi‘il Madhi (Doa/Pengagungan)',
    root: 'ع - ل - و',
    baseForm: 'تَعَالَى – يَتَعَالَى',
    lughatan: 'Maha Tinggi dan Maha Suci Allah dari segala kekurangan dan sekutu.',
  },
  يغفر: {
    wordType: 'Fi‘il Mudhari‘',
    root: 'غ - ف - ر',
    baseForm: 'غَفَرَ – يَغْفِرُ – مَغْفِرَةً',
    lughatan:
      'Berasal dari al-ghafr (menutupi dan melindungi, seperti mighfar/helm perang); mengampuni dosa dengan menutup aibnya dan menghapus hukumannya.',
  },
  مغفره: {
    wordType: 'Isim Mashdar Mimi',
    root: 'غ - ف - ر',
    baseForm: 'غَفَرَ – يَغْفِرُ',
    lughatan: 'Ampunan Allah yang menutupi dosa hamba sekaligus melindunginya dari adzab.',
  },
  الجنه: {
    wordType: 'Isim Mufrad',
    root: 'ج - ن - ن',
    baseForm: 'جَنَّ – يَجُنُّ (تغطية)',
    lughatan:
      'Secara bahasa berarti kebun rimbun yang pepohonannya menutupi tanah; secara syar‘i: negeri kenikmatan abadi bagi orang-orang beriman.',
  },
  النار: {
    wordType: 'Isim Mufrad (Mu’annats Majazi)',
    root: 'ن - و - ر',
    lughatan: 'Api; dalam konteks akhirat merujuk Neraka Jahannam tempat adzab bagi orang kafir dan pendurhaka.',
  },
  الظالمين: {
    wordType: 'Isim Fa‘il (Jamak)',
    root: 'ظ - ل - م',
    baseForm: 'ظَلَمَ – يَظْلِمُ (مفرد: ظَالِمٌ)',
    lughatan:
      'Secara bahasa azh-zhulm berarti meletakkan sesuatu bukan pada tempatnya; kezaliman terbesar adalah kesyirikan.',
  },
  الذبح: {
    wordType: 'Isim Mashdar',
    root: 'ذ - ب - ح',
    baseForm: 'ذَبَحَ – يَذْبَحُ',
    lughatan: 'Menyembelih hewan; bila diniatkan untuk pengagungan dan taqarrub, maka ia adalah ibadah murni bagi Allah.',
  },
  وسائط: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'و - س - ط',
    baseForm: 'مفرد: وَاسِطَةٌ',
    lughatan: 'Perantara-perantara yang ditempatkan di antara dua pihak.',
  },
  الشفاعه: {
    wordType: 'Isim Mashdar',
    root: 'ش - ف - ع',
    baseForm: 'شَفَعَ – يَشْفَعُ',
    lughatan:
      'Berasal dari asy-syaf‘u (genap, lawan dari ganjil/witir); secara istilah: menjadi perantara bagi orang lain untuk mendatangkan manfaat atau menolak mudarat.',
  },
  كفر: {
    wordType: 'Fi‘il Madhi / Mashdar',
    root: 'ك - ف - ر',
    baseForm: 'كَفَرَ – يَكْفُرُ – كُفْرًا',
    lughatan:
      'Secara bahasa berarti menutupi (seperti petani menutupi benih dengan tanah); secara syar‘i: mengingkari atau menolak kebenaran dari Allah dan Rasul-Nya.',
  },
  اجماعا: {
    wordType: 'Isim Mashdar (Manshub)',
    root: 'ج - م - ع',
    baseForm: 'أَجْمَعَ – يُجْمِعُ – إِجْمَاعًا',
    lughatan: 'Kesepakatan bulat seluruh ulama mujtahid umat Islam atas suatu hukum syar‘i.',
  },
  النبي: {
    wordType: 'Isim (Wazan Fa‘il)',
    root: 'ن - ب - أ / ن - ب - و',
    baseForm: 'مِنَ النَّبَإِ (الخبر) أَوِ النَّبْوَةِ (الرفعة)',
    lughatan: 'Manusia mulia yang diberi wahyu oleh Allah dan diangkat derajatnya.',
  },
  الرسول: {
    wordType: 'Isim (Wazan Fa‘ul)',
    root: 'ر - س - ل',
    baseForm: 'أَرْسَلَ – يُرْسِلُ',
    lughatan: 'Utusan Allah yang diberi wahyu syariat dan diperintahkan menyampaikannya kepada kaum yang menyelisihi.',
  },
  رسول: {
    wordType: 'Isim (Mudhaf)',
    root: 'ر - س - ل',
    baseForm: 'أَرْسَلَ – يُرْسِلُ',
    lughatan: 'Utusan; "Rasulullah" bermakna utusan Allah yang membawa risalah wahyu.',
  },
  هدي: {
    wordType: 'Isim Mashdar',
    root: 'ه - د - ي',
    baseForm: 'هَدَى – يَهْدِي',
    lughatan: 'Petunjuk, bimbingan, dan jalan hidup (sunnah) yang lurus.',
  },
  الطواغيت: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'ط - غ - ي',
    baseForm: 'مفرد: طَاغُوتٌ (مِنْ طَغَى)',
    lughatan:
      'Berasal dari ath-thughyan (melampaui batas); segala sesuatu yang membuat hamba melampaui batasnya baik yang disembah, diikuti, maupun ditaati selain Allah.',
  },
  الطاغوت: {
    wordType: 'Isim Mubalaghah',
    root: 'ط - غ - ي',
    baseForm: 'طَغَى – يَطْغَى',
    lughatan: 'Segala yang melampaui batas syariat Allah baik sesembahan batil, pemimpin kesesatan, maupun hukum selain syariat.',
  },
  دين: {
    wordType: 'Isim Mufrad',
    root: 'د - ي - ن',
    baseForm: 'دَانَ – يَدِينُ',
    lughatan: 'Secara bahasa bermakna ketaatan, ketundukan, dan pembalasan; merujuk agama Islam.',
  },
  الدين: {
    wordType: 'Isim Ma‘rifah',
    root: 'د - ي - ن',
    baseForm: 'دَانَ – يَدِينُ',
    lughatan: 'Agama, syariat, dan ketaatan mutlak kepada Allah.',
  },
  السحر: {
    wordType: 'Isim Mashdar',
    root: 'س - ح - ر',
    baseForm: 'سَحَرَ – يَسْحَرُ',
    lughatan:
      'Secara bahasa berarti segala sesuatu yang halus dan tersembunyi sebabnya; secara syar‘i: jampi, buhul, dan perbuatan yang melibatkan setan untuk memengaruhi badan atau hati.',
  },
  الاعراض: {
    wordType: 'Isim Mashdar (Wazan If‘al)',
    root: 'ع - ر - ض',
    baseForm: 'أَعْرَضَ – يُعْرِضُ',
    lughatan: 'Berpaling secara total dari kebenaran, enggan mempelajari maupun mengamalkannya.',
  },
  الحنيفيه: {
    wordType: 'Isim Mansub',
    root: 'ح - ن - ف',
    baseForm: 'حَنَفَ – يَحْنِفُ (مَالَ)',
    lughatan:
      'Secara bahasa al-hanaf berarti condong/lurus menjauhi kesesatan; agama Nabi Ibrahim yang lurus mengikhlaskan ibadah semata bagi Allah.',
  },
  مخلصا: {
    wordType: 'Isim Fa‘il (Hal)',
    root: 'خ - ل - ص',
    baseForm: 'أَخْلَصَ – يُخْلِصُ',
    lughatan: 'Memurnikan dan membersihkan ibadah dari segala campuran syirik dan riya’.',
  },
  الصلاه: {
    wordType: 'Isim Mufrad',
    root: 'ص - ل - و',
    lughatan:
      'Secara bahasa berarti doa; secara syar‘i: ibadah khusus yang diawali takbiratul ihram dan diakhiri salam.',
  },
  الطهاره: {
    wordType: 'Isim Mashdar',
    root: 'ط - ه - ر',
    baseForm: 'طَهُرَ – يَطْهُرُ',
    lughatan: 'Kebersihan dan kesucian dari najis maupun hadats, lahir dan batin.',
  },
  القاعده: {
    wordType: 'Isim Fa‘il (Mu’annats)',
    root: 'ق - ع - د',
    baseForm: 'جمع: قَوَاعِدُ',
    lughatan: 'Fondasi/asas bangunan; secara istilah: prinsip pokok menyeluruh yang menaungi banyak rincian masalah.',
  },
  قواعد: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'ق - ع - د',
    baseForm: 'مفرد: قَاعِدَةٌ',
    lughatan: 'Kaidah-kaidah dan pondasi kokoh tempat berdirinya suatu pemahaman.',
  },
  الاصول: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'أ - ص - ل',
    baseForm: 'مفرد: أَصْلٌ',
    lughatan: 'Landasan-landasan pokok; al-ashl secara bahasa adalah sesuatu yang di atasnya dibangun sesuatu yang lain.',
  },
  الاصل: {
    wordType: 'Isim Mufrad',
    root: 'أ - ص - ل',
    baseForm: 'جمع: أُصُولٌ',
    lughatan: 'Fondasi, akar, dan landasan utama.',
  },
  الصبر: {
    wordType: 'Isim Mashdar',
    root: 'ص - ب - ر',
    baseForm: 'صَبَرَ – يَصْبِرُ',
    lughatan:
      'Secara bahasa berarti menahan (al-habs); menahan jiwa dalam ketaatan, menjauhi maksiat, dan menerima takdir Allah tanpa keluh kesah.',
  },
  الايمان: {
    wordType: 'Isim Mashdar (Wazan If‘al)',
    root: 'أ - م - ن',
    baseForm: 'آمَنَ – يُؤْمِنُ – إِيمَانًا',
    lughatan:
      'Secara bahasa berarti pembenaran yang disertai ketenangan; secara syar‘i: keyakinan hati, ucapan lisan, dan amal anggota badan.',
  },
  الاحسان: {
    wordType: 'Isim Mashdar (Wazan If‘al)',
    root: 'ح - س - ن',
    baseForm: 'أَحْسَنَ – يُحْسِنُ – إِحْسَانًا',
    lughatan: 'Berbuat sebaik dan sesempurna mungkin; puncak ibadah dengan merasakan pengawasan Allah (muraqabah).',
  },
  الدعاء: {
    wordType: 'Isim Mashdar',
    root: 'د - ع - و',
    baseForm: 'دَعَا – يَدْعُو',
    lughatan: 'Menyeru dan memohon; mencakup doa ibadah dan doa permintaan (mas’alah).',
  },
  الخوف: {
    wordType: 'Isim Mashdar',
    root: 'خ - و - ف',
    baseForm: 'خَافَ – يَخَافُ',
    lughatan: 'Rasa takut akan datangnya sesuatu yang tidak disukai atau siksa Allah.',
  },
  الرجاء: {
    wordType: 'Isim Mashdar',
    root: 'ر - ج - و',
    baseForm: 'رَجَا – يَرْجُو',
    lughatan: 'Harapan besar disertai amal shalih untuk meraih rahmat dan ampunan Allah.',
  },
  التوكل: {
    wordType: 'Isim Mashdar (Wazan Tafa‘‘ul)',
    root: 'و - ك - ل',
    baseForm: 'تَوَكَّلَ – يَتَوَكَّلُ',
    lughatan: 'Menyandarkan hati sepenuhnya kepada Allah dalam meraih kebaikan dan menolak bahaya disertai ikhtiar sebab.',
  },
  الهجره: {
    wordType: 'Isim Hai’ah / Mashdar',
    root: 'ه - ج - ر',
    baseForm: 'هَاجَرَ – يُهَاجِرُ',
    lughatan: 'Secara bahasa berarti meninggalkan; secara syar‘i: berpindah dari negeri syirik ke negeri Islam serta meninggalkan larangan Allah.',
  },
  الاعمال: {
    wordType: 'Isim (Jamak Taksir)',
    root: 'ع - م - ل',
    baseForm: 'مفرد: عَمَلٌ',
    lughatan: 'Segala perbuatan baik amalan hati, ucapan lisan, maupun gerak anggota badan.',
  },
  بالنيات: {
    wordType: 'Harf Jar + Jamak Mu’annats Salim',
    root: 'ن - و - ي',
    baseForm: 'بِـ + نِيَّاتٌ (مفرد: نِيَّةٌ)',
    lughatan:
      'Berasal dari an-nawa (tujuan/arah); niat adalah tekad hati yang mengarahkan maksud suatu amalan.',
  },
  النيات: {
    wordType: 'Isim (Jamak Mu’annats Salim)',
    root: 'ن - و - ي',
    baseForm: 'مفرد: نِيَّةٌ',
    lughatan: 'Kehendak dan tekad di dalam hati yang membedakan ibadah dari kebiasaan serta ikhlas dari riya’.',
  },
  الحلال: {
    wordType: 'Isim Shifah',
    root: 'ح - ل - ل',
    baseForm: 'حَلَّ – يَحِلُّ',
    lughatan: 'Secara bahasa berarti terurai/terbuka ikatannya; segala yang dibolehkan oleh syariat.',
  },
  الحرام: {
    wordType: 'Isim Shifah',
    root: 'ح - ر - م',
    baseForm: 'حَرُمَ – يَحْرُمُ',
    lughatan: 'Secara bahasa berarti terlarang/terjaga; segala yang dilarang tegas oleh Allah dan Rasul-Nya.',
  },
  الشبهات: {
    wordType: 'Isim (Jamak Mu’annats Salim)',
    root: 'ش - ب - ه',
    baseForm: 'مفرد: شُبْهَةٌ',
    lughatan: 'Perkara yang samar hukumnya (menyerupai halal sekaligus haram) bagi kebanyakan manusia.',
  },
  القلب: {
    wordType: 'Isim Mufrad',
    root: 'ق - ل - ب',
    baseForm: 'قَلَبَ – يَقْلِبُ (تَقَلُّبٌ)',
    lughatan: 'Hati; dinamakan qalb karena sifatnya yang mudah berbolak-balik (taqallub).',
  },
  النصيحه: {
    wordType: 'Isim Mashdar',
    root: 'ن - ص - ح',
    baseForm: 'نَصَحَ – يَنْصَحُ',
    lughatan: 'Secara bahasa bermakna kemurnian (seperti madu murni) dan menjahit yang robek; ketulusan menginginkan kebaikan.',
  },
  بدعه: {
    wordType: 'Isim Mufrad',
    root: 'ب - د - ع',
    baseForm: 'بَدَعَ – يَبْدَعُ',
    lughatan: 'Sesuatu yang baru dibuat tanpa contoh sebelumnya; dalam agama berarti ibadah baru tanpa dalil syariat.',
  },
  ضلاله: {
    wordType: 'Isim Mashdar',
    root: 'ض - ل - ل',
    baseForm: 'ضَلَّ – يَضِلُّ',
    lughatan: 'Menyimpang dari jalan lurus yang benar.',
  },
  التقوي: {
    wordType: 'Isim Mashdar',
    root: 'و - ق - ي',
    baseForm: 'اتَّقَى – يَتَّقِي',
    lughatan:
      'Berasal dari al-wiqayah (pelindung/perisai); menjadikan pelindung antara diri dan adzab Allah dengan melaksanakan perintah dan menjauhi larangan.',
  },
  اتق: {
    wordType: 'Fi‘il Amr',
    root: 'و - ق - ي',
    baseForm: 'اتَّقَى – يَتَّقِي – اتَّقِ',
    lughatan: 'Perintah bertakwa: "Lindungilah dirimu dari murka Allah dengan ketaatan."',
  },
  الحياء: {
    wordType: 'Isim Mashdar',
    root: 'ح - ي - ي',
    baseForm: 'حَيِيَ – يَحْيَا',
    lughatan: 'Rasa malu yang lahir dari hidupnya hati (al-hayah), mendorong akhlak mulia dan mencegah keburukan.',
  },
  البر: {
    wordType: 'Isim Mashdar',
    root: 'ب - ر - ر',
    baseForm: 'بَرَّ – يَبَرُّ',
    lughatan: 'Keluasan kebaikan, ketaatan, bakti, dan keluhuran akhlak.',
  },
  الاثم: {
    wordType: 'Isim Mashdar',
    root: 'أ - ث - م',
    baseForm: 'أَثِمَ – يَأْثَمُ',
    lughatan: 'Dosa dan perbuatan buruk yang memperlambat seseorang dari kebaikan serta menggelisahkan hati mukmin.',
  },
  السنه: {
    wordType: 'Isim Mufrad',
    root: 'س - ن - ن',
    baseForm: 'سَنَّ – يَسُنُّ',
    lughatan: 'Jalan, tuntunan, dan metode hidup Rasulullah ﷺ dalam akidah, ibadah, dan akhlak.',
  },
  الزكاه: {
    wordType: 'Isim Mashdar',
    root: 'ز - ك - و',
    baseForm: 'زَكَا – يَزْكُو',
    lughatan: 'Secara bahasa berarti tumbuh, berkah, dan suci; hak harta wajib yang menyucikan jiwa dan harta.',
  },
  الصوم: {
    wordType: 'Isim Mashdar',
    root: 'ص - و - م',
    baseForm: 'صَامَ – يَصُومُ',
    lughatan: 'Secara bahasa berarti menahan diri (al-imsak); menahan diri dari pembatal puasa sejak fajar hingga maghrib dengan niat ibadah.',
  },
  الحج: {
    wordType: 'Isim Mashdar',
    root: 'ح - ج - ج',
    baseForm: 'حَجَّ – يَحُجُّ',
    lughatan: 'Secara bahasa berarti menyengaja/menuju; menyengaja ke Baitullah di Makkah untuk manasik di waktu khusus.',
  },
  الجهاد: {
    wordType: 'Isim Mashdar (Wazan Fi‘al)',
    root: 'ج - ه - د',
    baseForm: 'جَاهَدَ – يُجَاهِدُ',
    lughatan: 'Mencurahkan segenap tenaga dan kesungguhan di jalan Allah.',
  },
  رضي: {
    wordType: 'Fi‘il Madhi (Doa)',
    root: 'ر - ض - و',
    baseForm: 'رَضِيَ – يَرْضَى',
    lughatan: 'Ridha/senang; kalimat "radhiyallahu ‘anhu" adalah doa memohon keridhaan Allah bagi para sahabat Nabi.',
  },
  سمعت: {
    wordType: 'Fi‘il Madhi + Dhamir Mutakallim',
    root: 'س - م - ع',
    baseForm: 'سَمِعَ + تُ (أَنَا)',
    lughatan: 'Aku mendengar langsung; salah satu shighat (lafazh) periwayatan hadits yang paling tinggi derajatnya.',
  },
  الدنيا: {
    wordType: 'Isim Tafdhil (Mu’annats)',
    root: 'د - ن - و',
    baseForm: 'مذكر: أَدْنَى (أقرب)',
    lughatan: 'Berasal dari ad-dunuww (dekat/rendah); kehidupan dunia yang lebih dekat waktunya dan lebih rendah nilainya dibanding akhirat.',
  },
  الآخره: {
    wordType: 'Isim Fa‘il (Mu’annats)',
    root: 'أ - خ - ر',
    lughatan: 'Negeri akhirat yang kekal sesudah kehidupan dunia.',
  },
};

interface PrefixInfo {
  label: string;
  stripped: string;
}

function detectAttachedPrefix(normWord: string): PrefixInfo | null {
  if (normWord.length < 4) return null;
  if (normWord.startsWith('وال') && normWord.length >= 5) {
    return { label: 'وَ (dan) + ال (ma‘rifah)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('فال') && normWord.length >= 5) {
    return { label: 'فَ (maka) + ال (ma‘rifah)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('بال') && normWord.length >= 5) {
    return { label: 'بِ (dengan) + ال (ma‘rifah)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('كال') && normWord.length >= 5) {
    return { label: 'كَ (seperti) + ال (ma‘rifah)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('لل') && normWord.length >= 4) {
    return { label: 'لِ (untuk/bagi) + ال', stripped: 'ال' + normWord.slice(2) };
  }
  if (normWord.startsWith('و') && normWord.length >= 4) {
    return { label: 'وَ (harf ‘athaf: dan)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('ف') && normWord.length >= 4) {
    return { label: 'فَ (harf ‘athaf/sababiyyah: maka)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('ب') && normWord.length >= 4) {
    return { label: 'بِ (harf jar: dengan)', stripped: normWord.slice(1) };
  }
  if (normWord.startsWith('ل') && normWord.length >= 4) {
    return { label: 'لِ (harf jar/ta‘lil: untuk/bagi)', stripped: normWord.slice(1) };
  }
  return null;
}

const PRONOUN_SUFFIXES: Array<{ code: string; label: string }> = [
  { code: 'هم', label: 'هُمْ (mereka)' },
  { code: 'هن', label: 'هُنَّ (mereka pr.)' },
  { code: 'كم', label: 'كُمْ (kalian)' },
  { code: 'ها', label: 'هَا (dia pr. / -nya)' },
  { code: 'نا', label: 'نَا (kami / kita)' },
  { code: 'ه', label: 'هُ (dia lk. / -nya)' },
  { code: 'ك', label: 'كَ (engkau / -mu)' },
];

/**
 * Menghasilkan rincian Lughatan (jenis kata, akar kata, asal bentuk, imbuhan, dan penjelasan bahasa)
 * untuk setiap kata Arab dalam matan.
 */
export function getWordLughatan(rawArabic: string, meaningId: string): LughatanEntry {
  if (isSalawatSymbol(rawArabic)) {
    return {
      wordType: 'Jumlah Du‘a’iyyah (Shalawat & Salam)',
      root: 'ص - ل - و / س - ل - م',
      baseForm: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
      lughatan:
        'Shalawat Allah atas Nabi ﷺ menurut Abu Al-‘Aliyah bermakna pujian Allah atas beliau di hadapan para malaikat di langit tertinggi, sedangkan salam bermakna keselamatan dari segala kekurangan dan gangguan.',
    };
  }

  const norm = normalizeArabicForMatch(rawArabic);
  const cleanGundul = stripHarakat(rawArabic).replace(/[،؛.:؟!﴿﴾«»—\-()[\]"']/g, '').trim();

  // 1. Cek langsung di kamus Lughatan terkurasi
  if (CURATED_LUGHATAN[norm]) {
    return { ...CURATED_LUGHATAN[norm] };
  }

  // 2. Cek setelah melepas awalan (و / ف / ب / ل / ال)
  const prefixInfo = detectAttachedPrefix(norm);
  const prefixes: string[] = [];

  if (prefixInfo) {
    if (CURATED_LUGHATAN[prefixInfo.stripped]) {
      return {
        ...CURATED_LUGHATAN[prefixInfo.stripped],
        prefixes: [prefixInfo.label],
      };
    }
    if (
      prefixInfo.stripped.startsWith('ال') &&
      CURATED_LUGHATAN[prefixInfo.stripped.slice(2)]
    ) {
      return {
        ...CURATED_LUGHATAN[prefixInfo.stripped.slice(2)],
        prefixes: [prefixInfo.label],
      };
    }
    prefixes.push(prefixInfo.label);
  }

  const withoutAl = norm.startsWith('ال') && norm.length > 3 ? norm.slice(2) : norm;
  if (CURATED_LUGHATAN[withoutAl]) {
    return {
      ...CURATED_LUGHATAN[withoutAl],
      prefixes: norm.startsWith('ال') ? ['ال (Alif Lam Ma‘rifah)'] : undefined,
    };
  }

  // 3. Cek setelah melepas akhiran dhamir (هُ / هَا / هُمْ / كُمْ / كَ / نَا)
  const workingStem = prefixInfo ? prefixInfo.stripped : norm;
  for (const suf of PRONOUN_SUFFIXES) {
    if (workingStem.endsWith(suf.code) && workingStem.length - suf.code.length >= 2) {
      const base = workingStem.slice(0, -suf.code.length);
      if (CURATED_LUGHATAN[base]) {
        return {
          ...CURATED_LUGHATAN[base],
          prefixes: prefixes.length > 0 ? prefixes : undefined,
          suffix: suf.label,
        };
      }
      if (CURATED_LUGHATAN['ال' + base]) {
        return {
          ...CURATED_LUGHATAN['ال' + base],
          prefixes: prefixes.length > 0 ? prefixes : undefined,
          suffix: suf.label,
        };
      }
    }
  }

  // 4. Analisis Morfologi Otomatis (Nahwu & Sharaf) untuk kosakata lainnya
  let detectedType = 'Isim / Kalimat Arab';
  let suffixFound: string | undefined;
  let coreWord = workingStem;

  if (coreWord.startsWith('ال') && coreWord.length > 3) {
    detectedType = 'Isim Ma‘rifah (Kata Benda Tertentu)';
    if (!prefixes.some((p) => p.includes('ال'))) {
      prefixes.push('ال (Alif Lam Ma‘rifah)');
    }
    coreWord = coreWord.slice(2);
  } else if (/^[يتنأ]/.test(coreWord) && coreWord.length >= 4 && !coreWord.endsWith('ه')) {
    detectedType = 'Fi‘il Mudhari‘ (Kata Kerja Kini/Mendatang)';
  } else if (coreWord.endsWith('ون') || coreWord.endsWith('ين')) {
    detectedType = 'Isim Jamak Mudzakkar Salim / Fi‘il Af‘alul Khamsah';
  } else if (coreWord.endsWith('ات') && coreWord.length >= 4) {
    detectedType = 'Isim Jamak Mu’annats Salim';
  } else if (coreWord.endsWith('ه') && coreWord.length >= 3) {
    detectedType = 'Isim Mu’annats / Mudhaf';
  } else if (coreWord.length === 3) {
    detectedType = 'Lafazh Tsulatsi (3 Huruf Pokok)';
  }

  for (const suf of PRONOUN_SUFFIXES) {
    if (
      coreWord.endsWith(suf.code) &&
      coreWord.length - suf.code.length >= 3 &&
      !coreWord.endsWith('ات')
    ) {
      suffixFound = suf.label;
      coreWord = coreWord.slice(0, -suf.code.length);
      break;
    }
  }

  const morphologyNotes: string[] = [];
  if (prefixes.length > 0) {
    morphologyNotes.push(`Diawali imbuhan ${prefixes.join(', ')}.`);
  }
  if (suffixFound) {
    morphologyNotes.push(`Disambung dhamir akhiran ${suffixFound}.`);
  }
  morphologyNotes.push(
    `Dalam konteks kalimat matan ini, lafazh "${cleanGundul}" bermakna "${meaningId}".`
  );

  return {
    wordType: detectedType,
    baseForm: cleanGundul,
    prefixes: prefixes.length > 0 ? prefixes : undefined,
    suffix: suffixFound,
    lughatan: morphologyNotes.join(' '),
  };
}
