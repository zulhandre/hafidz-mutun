import { useState, useEffect, useRef, useCallback } from 'react';
import { qariAudioConfig, resolveQariAudioUrl } from '../config/qariAudio';
import type { KitabId, Maqtha } from '../types/mutun';

interface UseQariAudioParams {
  kitabId: KitabId;
  maqtha: Maqtha;
}

/**
 * Pemutar Audio Qari per-halaman hafalan (maqtha' aktif saja):
 * - Memotong pemutaran presisi di rentang [audioStart, audioEnd]
 * - Scrubber & durasi hanya menampilkan panjang segmen maqtha' yang sedang dibuka
 * - Otomatis berhenti atau mengulang (jika Repeat aktif) di akhir maqtha'
 */
export function useQariAudio({ kitabId, maqtha }: UseQariAudioParams) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const triedFallbackRef = useRef(false);

  const isSingleFile = qariAudioConfig.mode === 'single-file';
  const sourceUrl = resolveQariAudioUrl(kitabId, maqtha.id);
  const fallbackUrl = qariAudioConfig.remoteFallbackFiles[kitabId];

  const initialSegLen = Math.max(1, maqtha.audioEnd - maqtha.audioStart);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(initialSegLen);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const stateRef = useRef({
    isLooping,
    audioStart: maqtha.audioStart,
    audioEnd: maqtha.audioEnd,
    isSingleFile,
    sourceUrl,
    fallbackUrl,
  });

  stateRef.current = {
    isLooping,
    audioStart: maqtha.audioStart,
    audioEnd: maqtha.audioEnd,
    isSingleFile,
    sourceUrl,
    fallbackUrl,
  };

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      const cfg = stateRef.current;
      if (cfg.isSingleFile) {
        const segEnd =
          cfg.audioEnd > cfg.audioStart
            ? Math.min(cfg.audioEnd, audio.duration || cfg.audioEnd)
            : audio.duration;
        setDuration(Math.max(1, segEnd - cfg.audioStart));
        try {
          audio.currentTime = cfg.audioStart;
        } catch {
          // ignore
        }
      } else if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      setCurrentTime(0);
      setStatusMessage(null);
    };

    const handleSegmentFinished = () => {
      const cfg = stateRef.current;
      if (cfg.isLooping) {
        audio.currentTime = cfg.isSingleFile ? cfg.audioStart : 0;
        setCurrentTime(0);
        audio.play().catch(() => setIsPlaying(false));
      } else {
        audio.pause();
        audio.currentTime = cfg.isSingleFile ? cfg.audioStart : 0;
        setCurrentTime(0);
        setIsPlaying(false);
      }
    };

    const handleTimeUpdate = () => {
      const cfg = stateRef.current;
      if (cfg.isSingleFile) {
        const rel = Math.max(0, audio.currentTime - cfg.audioStart);
        const segLen = Math.max(1, cfg.audioEnd - cfg.audioStart);
        setCurrentTime(Math.min(segLen, rel));

        if (cfg.audioEnd > cfg.audioStart && audio.currentTime >= cfg.audioEnd) {
          handleSegmentFinished();
        }
      } else {
        setCurrentTime(audio.currentTime);
      }
    };

    const handleEnded = () => {
      handleSegmentFinished();
    };

    const handleError = () => {
      if (!triedFallbackRef.current && stateRef.current.fallbackUrl) {
        triedFallbackRef.current = true;
        audio.setAttribute('data-src', stateRef.current.fallbackUrl);
        audio.src = stateRef.current.fallbackUrl;
        audio.load();
        return;
      }
      setIsPlaying(false);
      setStatusMessage(
        `Audio Qari belum dapat dimuat (${stateRef.current.sourceUrl}).`
      );
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.src = '';
    };
  }, []);

  // Reset posisi & durasi segmen setiap berpindah kitab atau maqtha'
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.pause();
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(Math.max(1, maqtha.audioEnd - maqtha.audioStart));
    setStatusMessage(null);

    const sourceChanged = audio.getAttribute('data-src') !== sourceUrl;
    if (sourceChanged) {
      triedFallbackRef.current = false;
      audio.setAttribute('data-src', sourceUrl);
      audio.src = sourceUrl;
      audio.load();
    } else if (isSingleFile && audio.readyState >= 1) {
      try {
        audio.currentTime = maqtha.audioStart;
      } catch {
        // ignore
      }
    }
  }, [kitabId, maqtha.id, maqtha.audioStart, maqtha.audioEnd, sourceUrl, isSingleFile]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setStatusMessage(null);
    if (audio.getAttribute('data-src') !== sourceUrl && !triedFallbackRef.current) {
      audio.setAttribute('data-src', sourceUrl);
      audio.src = sourceUrl;
    }

    if (isSingleFile) {
      const inSegment =
        audio.currentTime >= maqtha.audioStart &&
        audio.currentTime < maqtha.audioEnd - 0.15;
      if (!inSegment) {
        try {
          audio.currentTime = maqtha.audioStart;
          setCurrentTime(0);
        } catch {
          // Will seek once metadata ready
        }
      }
    }

    audio
      .play()
      .then(() => {
        if (
          isSingleFile &&
          (audio.currentTime < maqtha.audioStart - 0.5 ||
            audio.currentTime >= maqtha.audioEnd)
        ) {
          audio.currentTime = maqtha.audioStart;
        }
        setIsPlaying(true);
        setStatusMessage(null);
      })
      .catch(() => {
        setIsPlaying(false);
        setStatusMessage(`Audio Qari belum tersedia (${sourceUrl}).`);
      });
  }, [isPlaying, isSingleFile, maqtha.audioStart, maqtha.audioEnd, sourceUrl]);

  const seek = useCallback(
    (relativeSec: number) => {
      const audio = audioRef.current;
      const clamped = Math.max(0, Math.min(duration, relativeSec));
      setCurrentTime(clamped);
      if (audio && audio.readyState >= 1) {
        audio.currentTime = isSingleFile ? maqtha.audioStart + clamped : clamped;
      }
    },
    [duration, isSingleFile, maqtha.audioStart]
  );

  const toggleLoop = useCallback(() => {
    setIsLooping((prev) => !prev);
  }, []);

  return {
    isPlaying,
    isLooping,
    currentTime,
    duration,
    statusMessage,
    togglePlay,
    seek,
    toggleLoop,
  };
}
