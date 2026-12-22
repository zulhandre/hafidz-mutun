import { useState, useEffect, useRef, useCallback } from 'react';
import type { WordPair } from '../types/mutun';
import {
  advanceTasmiState,
  tokenizeArabicSpeech,
  type TasmiAlignmentResult,
} from '../utils/arabic';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function emptyAlignment(): TasmiAlignmentResult {
  return {
    cursor: 0,
    matchedIndices: new Set<number>(),
    skippedIndices: new Set<number>(),
  };
}

export interface UseTasmiSpeechReturn {
  isSupported: boolean;
  isListening: boolean;
  isActive: boolean;
  isCompleted: boolean;
  cursor: number;
  matchedIndices: Set<number>;
  skippedIndices: Set<number>;
  hintedIndices: Set<number>;
  lastHeardText: string;
  errorMessage: string | null;
  accuracyPercent: number;
  start: () => void;
  stop: () => void;
  reset: () => void;
  peekCurrentWord: () => void;
}

export function useTasmiSpeech(
  maqthaId: string,
  words: WordPair[]
): UseTasmiSpeechReturn {
  const isSupported = getSpeechRecognitionCtor() !== null;

  const [isListening, setIsListening] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [matchedIndices, setMatchedIndices] = useState<Set<number>>(new Set());
  const [skippedIndices, setSkippedIndices] = useState<Set<number>>(new Set());
  const [hintedIndices, setHintedIndices] = useState<Set<number>>(new Set());
  const [lastHeardText, setLastHeardText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const wantsListeningRef = useRef(false);
  const wordsRef = useRef(words);
  wordsRef.current = words;

  // State progresif untuk token final (mencegah double-match pada kata berulang)
  const finalStateRef = useRef<TasmiAlignmentResult>(emptyAlignment());
  const consumedFinalCountRef = useRef(0);

  // High-water mark monotonik: kata yang sudah benar & tampil TIDAK PERNAH kembali tersembunyi
  const peakStateRef = useRef<TasmiAlignmentResult>(emptyAlignment());

  const stopRecognitionInstance = useCallback(() => {
    wantsListeningRef.current = false;
    const rec = recognitionRef.current;
    if (rec) {
      rec.onend = null;
      rec.onerror = null;
      rec.onresult = null;
      try {
        rec.stop();
      } catch {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const reset = useCallback(() => {
    stopRecognitionInstance();
    finalStateRef.current = emptyAlignment();
    peakStateRef.current = emptyAlignment();
    consumedFinalCountRef.current = 0;
    setIsActive(false);
    setIsCompleted(false);
    setCursor(0);
    setMatchedIndices(new Set());
    setSkippedIndices(new Set());
    setHintedIndices(new Set());
    setLastHeardText('');
    setErrorMessage(null);
  }, [stopRecognitionInstance]);

  // Reset otomatis setiap berpindah maqtha' atau komponen unmount
  useEffect(() => {
    reset();
    return () => {
      stopRecognitionInstance();
    };
  }, [maqthaId, reset, stopRecognitionInstance]);

  const launchSession = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage(
        'Browser ini belum mendukung pengenalan suara Arab. Gunakan Chrome, Edge, atau Safari.'
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    // Saat sesi baru/auto-restart mulai, jumlah token final di sesi baru mulai dari 0,
    // tetapi finalStateRef & peakStateRef tetap mempertahankan seluruh progres sebelumnya!
    consumedFinalCountRef.current = 0;

    const recognition = new Ctor();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setIsActive(true);
      setErrorMessage(null);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalChunk = '';
      let interimChunk = '';

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          finalChunk += ' ' + text;
        } else {
          interimChunk += ' ' + text;
        }
      }

      const finalTokens = tokenizeArabicSpeech(finalChunk);
      const interimTokens = tokenizeArabicSpeech(interimChunk);

      const rawDisplay = (interimChunk.trim() || finalChunk.trim()).trim();
      if (rawDisplay) {
        const displayParts = rawDisplay.split(/\s+/);
        setLastHeardText(displayParts.slice(-6).join(' '));
      }

      // 1. Majukan finalStateRef hanya dengan token final yang benar-benar baru
      if (finalTokens.length > consumedFinalCountRef.current) {
        const newlyFinalized = finalTokens.slice(consumedFinalCountRef.current);
        consumedFinalCountRef.current = finalTokens.length;
        finalStateRef.current = advanceTasmiState(
          wordsRef.current,
          finalStateRef.current,
          newlyFinalized
        );
      }

      // 2. Evaluasi interim secara spekulatif di atas finalStateRef agar terbuka instan
      const liveState =
        interimTokens.length > 0
          ? advanceTasmiState(wordsRef.current, finalStateRef.current, interimTokens)
          : finalStateRef.current;

      // 3. Gabungkan secara MONOTONIK dengan peakStateRef:
      //    - Kata yang sudah pernah benar TETAP terbuka dan tetap hijau (tidak pernah tersembunyi lagi)
      //    - Kata yang sempat terlewat (skipped) akan hilang status merahnya bila berhasil diucapkan
      //    - Cursor tidak pernah mundur ke belakang
      const mergedMatched = new Set<number>([
        ...peakStateRef.current.matchedIndices,
        ...finalStateRef.current.matchedIndices,
        ...liveState.matchedIndices,
      ]);

      const mergedSkipped = new Set<number>([
        ...peakStateRef.current.skippedIndices,
        ...finalStateRef.current.skippedIndices,
        ...liveState.skippedIndices,
      ]);
      for (const idx of mergedMatched) {
        mergedSkipped.delete(idx);
      }

      const mergedCursor = Math.max(
        peakStateRef.current.cursor,
        finalStateRef.current.cursor,
        liveState.cursor
      );

      // Pastikan finalStateRef tidak tertinggal dari kata-kata yang sudah pasti cocok di peak
      if (finalStateRef.current.cursor < mergedCursor && interimTokens.length === 0) {
        finalStateRef.current = {
          cursor: mergedCursor,
          matchedIndices: new Set(mergedMatched),
          skippedIndices: new Set(mergedSkipped),
        };
      }

      peakStateRef.current = {
        cursor: mergedCursor,
        matchedIndices: mergedMatched,
        skippedIndices: mergedSkipped,
      };

      setCursor(mergedCursor);
      setMatchedIndices(mergedMatched);
      setSkippedIndices(mergedSkipped);

      if (wordsRef.current.length > 0 && mergedCursor >= wordsRef.current.length) {
        setIsCompleted(true);
        stopRecognitionInstance();
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setErrorMessage(
          'Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk memakai Live Tasmi’.'
        );
        stopRecognitionInstance();
      } else if (event.error === 'audio-capture') {
        setErrorMessage('Mikrofon tidak terdeteksi di perangkat ini.');
        stopRecognitionInstance();
      } else if (event.error === 'network') {
        setErrorMessage(
          'Koneksi internet diperlukan untuk pengenalan suara Arab oleh browser.'
        );
        stopRecognitionInstance();
      } else if (event.error === 'no-speech') {
        // Diam sejenak saat menghafal — biarkan auto-restart menjaga progres tetap utuh
      } else if (event.error !== 'aborted') {
        setErrorMessage(`Pengenalan suara terhenti (${event.error}). Coba mulai lagi.`);
      }
    };

    recognition.onend = () => {
      // Sinkronkan finalStateRef ke peakStateRef sebelum restart agar progres interim yang sudah tampil tidak hilang
      finalStateRef.current = {
        cursor: peakStateRef.current.cursor,
        matchedIndices: new Set(peakStateRef.current.matchedIndices),
        skippedIndices: new Set(peakStateRef.current.skippedIndices),
      };
      consumedFinalCountRef.current = 0;

      if (wantsListeningRef.current) {
        window.setTimeout(() => {
          if (wantsListeningRef.current) {
            launchSession();
          }
        }, 180);
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setErrorMessage('Gagal mengaktifkan mikrofon. Pastikan izin mikrofon aktif.');
      setIsListening(false);
      wantsListeningRef.current = false;
    }
  }, [stopRecognitionInstance]);

  const start = useCallback(() => {
    if (!isSupported) {
      setErrorMessage(
        'Browser ini belum mendukung pengenalan suara Arab. Gunakan Chrome, Edge, atau Safari.'
      );
      setIsActive(true);
      return;
    }

    if (isCompleted) {
      finalStateRef.current = emptyAlignment();
      peakStateRef.current = emptyAlignment();
      consumedFinalCountRef.current = 0;
      setCursor(0);
      setMatchedIndices(new Set());
      setSkippedIndices(new Set());
      setHintedIndices(new Set());
      setLastHeardText('');
      setIsCompleted(false);
    } else {
      // Jika melanjutkan setelah dijeda, pastikan finalStateRef sinkron dengan peakStateRef
      finalStateRef.current = {
        cursor: peakStateRef.current.cursor,
        matchedIndices: new Set(peakStateRef.current.matchedIndices),
        skippedIndices: new Set(peakStateRef.current.skippedIndices),
      };
    }

    setErrorMessage(null);
    wantsListeningRef.current = true;
    launchSession();
  }, [isSupported, isCompleted, launchSession]);

  const stop = useCallback(() => {
    finalStateRef.current = {
      cursor: peakStateRef.current.cursor,
      matchedIndices: new Set(peakStateRef.current.matchedIndices),
      skippedIndices: new Set(peakStateRef.current.skippedIndices),
    };
    stopRecognitionInstance();
  }, [stopRecognitionInstance]);

  const peekCurrentWord = useCallback(() => {
    if (cursor < wordsRef.current.length) {
      setHintedIndices((prev) => {
        const next = new Set(prev);
        next.add(cursor);
        return next;
      });
    }
  }, [cursor]);

  const totalAttempted = matchedIndices.size + skippedIndices.size;
  const accuracyPercent =
    totalAttempted > 0
      ? Math.round((matchedIndices.size / totalAttempted) * 100)
      : 0;

  return {
    isSupported,
    isListening,
    isActive,
    isCompleted,
    cursor,
    matchedIndices,
    skippedIndices,
    hintedIndices,
    lastHeardText,
    errorMessage,
    accuracyPercent,
    start,
    stop,
    reset,
    peekCurrentWord,
  };
}
