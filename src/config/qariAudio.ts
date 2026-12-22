import type { KitabId } from '../types/mutun';

export type AudioSourceMode = 'single-file' | 'per-maqtha';

export interface QariAudioConfig {
  qariName: string;
  qariSubtitle: string;
  mode: AudioSourceMode;
  basePath: string;
  singleFiles: Partial<Record<KitabId, string>>;
  remoteFallbackFiles: Partial<Record<KitabId, string>>;
  perMaqthaPattern: string;
}

/**
 * Konfigurasi Audio Qari Bawaan Aplikasi (Mutun Thalibil 'Ilmi — Semua Mustawa).
 *
 * Sumber resmi: Qira'ah Shautiyyah Mutun Thalibil 'Ilmi (Tahqiq Syaikh Dr. Abdul Muhsin Al-Qasim),
 * dibacakan oleh Qari 'Abdul 'Aziz Ash-Shini.
 */
export const qariAudioConfig: QariAudioConfig = {
  qariName: "Qari 'Abdul 'Aziz Ash-Shini",
  qariSubtitle: "Mutun Thalibil 'Ilmi • Tahqiq Syaikh Al-Qasim",
  mode: 'single-file',
  basePath: './audio/al-qasim',
  singleFiles: {
    adzkar: './audio/al-qasim/adzkar.mp3',
    nawaqid: './audio/al-qasim/nawaqid.mp3',
    qawaid: './audio/al-qasim/qawaid.mp3',
    ushul: './audio/al-qasim/ushul.mp3',
    arbain: './audio/al-qasim/arbain.mp3',
    tuhfah: './audio/al-qasim/tuhfah.mp3',
    syurut: './audio/al-qasim/syurut.mp3',
    tauhid: './audio/al-qasim/tauhid.mp3',
    baiquniyyah: './audio/al-qasim/baiquniyyah.mp3',
    kasyfu: './audio/al-qasim/kasyfu.mp3',
  },
  remoteFallbackFiles: {
    adzkar: 'https://archive.org/download/Mottoon_Talib_Elm/03.mp3',
    nawaqid: 'https://archive.org/download/Mottoon_Talib_Elm/04.mp3',
    qawaid: 'https://archive.org/download/Mottoon_Talib_Elm/05.mp3',
    ushul: 'https://archive.org/download/Mottoon_Talib_Elm/06.mp3',
    arbain: 'https://archive.org/download/Mottoon_Talib_Elm/07.mp3',
    tuhfah: 'https://archive.org/download/Mottoon_Talib_Elm/08.mp3',
    syurut: 'https://archive.org/download/Mottoon_Talib_Elm/09.mp3',
    tauhid: 'https://archive.org/download/Mottoon_Talib_Elm/10.mp3',
    baiquniyyah: 'https://archive.org/download/Mottoon_Talib_Elm/11.mp3',
    ilbiri: 'https://archive.org/download/Mottoon_Talib_Elm/12.mp3',
    ajurrumiyyah: 'https://archive.org/download/Mottoon_Talib_Elm/13.mp3',
    wasithiyyah: 'https://archive.org/download/Mottoon_Talib_Elm/14.mp3',
    waraqat: 'https://archive.org/download/Mottoon_Talib_Elm/15.mp3',
    unwan: 'https://archive.org/download/Mottoon_Talib_Elm/16.mp3',
    rahbiyyah: 'https://archive.org/download/Mottoon_Talib_Elm/17.mp3',
    thahawiyyah: 'https://archive.org/download/Mottoon_Talib_Elm/18.mp3',
  },
  perMaqthaPattern: './audio/al-qasim/{kitab}/{id}.mp3',
};

export function resolveQariAudioUrl(kitabId: KitabId, maqthaId: string): string {
  if (qariAudioConfig.mode === 'single-file') {
    return (
      qariAudioConfig.singleFiles[kitabId] ??
      qariAudioConfig.remoteFallbackFiles[kitabId] ??
      `./audio/al-qasim/${kitabId}.mp3`
    );
  }
  return qariAudioConfig.perMaqthaPattern
    .replace('{kitab}', kitabId)
    .replace('{id}', maqthaId);
}
