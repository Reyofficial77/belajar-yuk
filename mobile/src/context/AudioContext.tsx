import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import type { Topic } from '../types';

export type PlaybackSpeed = 0.8 | 1 | 1.25 | 1.5;
export type PlaybackMode = 'idle' | 'audio' | 'tts';

const SPEEDS: PlaybackSpeed[] = [0.8, 1, 1.25, 1.5];

interface AudioContextValue {
  playbackMode: PlaybackMode;
  currentTopic: Topic | null;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  currentSectionIndex: number;
  totalSections: number;
  speed: PlaybackSpeed;
  activeSectionId: string | null;
  startTopicAudio: (
    topic: Topic,
    localUri?: string | null,
    startSectionIndex?: number
  ) => Promise<void>;
  playSection: (
    topic: Topic,
    sectionIndex: number,
    localUri?: string | null
  ) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekBy: (deltaSec: number) => Promise<void>;
  previousSection: () => Promise<void>;
  nextSection: () => Promise<void>;
  cycleSpeed: () => Promise<void>;
  stopAudio: () => Promise<void>;
}

const AudioContext = createContext<AudioContextValue | undefined>(undefined);

function resolveAudioSection(topic: Topic | null, sec: number): { id: string | null; index: number } {
  if (!topic || !topic.audio_timestamps || topic.audio_timestamps.length === 0) {
    return { id: null, index: 0 };
  }
  for (let i = 0; i < topic.audio_timestamps.length; i += 1) {
    const [sectionId, start, end] = topic.audio_timestamps[i];
    if (sec >= start && sec < end) {
      return { id: sectionId, index: i };
    }
  }
  const lastIdx = topic.audio_timestamps.length - 1;
  return { id: topic.audio_timestamps[lastIdx]?.[0] ?? null, index: lastIdx };
}

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('idle');
  const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const soundRef = useRef<Audio.Sound | null>(null);
  const playbackRunIdRef = useRef(0);
  const currentTopicRef = useRef<Topic | null>(null);
  const playbackModeRef = useRef<PlaybackMode>('idle');
  const currentSectionIndexRef = useRef(0);
  const speedRef = useRef<PlaybackSpeed>(1);

  currentTopicRef.current = currentTopic;
  playbackModeRef.current = playbackMode;
  currentSectionIndexRef.current = currentSectionIndex;
  speedRef.current = speed;

  const stopNativeSpeech = useCallback(() => {
    playbackRunIdRef.current += 1;
    Speech.stop();
  }, []);

  const stopAudio = useCallback(async () => {
    stopNativeSpeech();
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // abaikan error saat cleanup resource
      }
      soundRef.current = null;
    }
    setPlaybackMode('idle');
    setIsPlaying(false);
    setPositionSec(0);
    setDurationSec(0);
    setCurrentSectionIndex(0);
    setCurrentTopic(null);
  }, [stopNativeSpeech]);

  useEffect(() => {
    return () => {
      playbackRunIdRef.current += 1;
      Speech.stop();
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => undefined);
      }
    };
  }, []);

  /**
   * Memutar narasi teks bagian demi bagian secara nyata menggunakan native TTS perangkat (`expo-speech`).
   * Setiap bagian diputar berurutan berdasarkan callback `onDone` asli dari mesin TTS tanpa timer simulasi.
   */
  const speakSectionAt = useCallback(
    (topic: Topic, sectionIdx: number, rate: PlaybackSpeed) => {
      stopNativeSpeech();
      if (sectionIdx < 0 || sectionIdx >= topic.sections.length) {
        setIsPlaying(false);
        return;
      }

      const runId = playbackRunIdRef.current;
      const section = topic.sections[sectionIdx];
      const textToSpeak = `${section.heading}. ${section.body}`;

      setPlaybackMode('tts');
      setCurrentTopic(topic);
      setCurrentSectionIndex(sectionIdx);
      setIsPlaying(true);

      Speech.speak(textToSpeak, {
        language: topic.audio_lang || 'id-ID',
        rate,
        onDone: () => {
          if (playbackRunIdRef.current !== runId) return;
          const nextIdx = sectionIdx + 1;
          if (nextIdx < topic.sections.length) {
            speakSectionAt(topic, nextIdx, speedRef.current);
          } else {
            setIsPlaying(false);
          }
        },
        onError: () => {
          if (playbackRunIdRef.current !== runId) return;
          setIsPlaying(false);
        },
      });
    },
    [stopNativeSpeech]
  );

  const startTopicAudio = useCallback(
    async (topic: Topic, localUri?: string | null, startSectionIndex = 0) => {
      await stopAudio();
      setCurrentTopic(topic);

      const safeIdx = Math.max(0, Math.min(topic.sections.length - 1, startSectionIndex));
      const sourceUri = localUri || topic.audio_url;

      if (sourceUri && sourceUri.length > 0) {
        try {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
          });
          const initialSec = topic.audio_timestamps?.[safeIdx]?.[1] ?? 0;
          const { sound } = await Audio.Sound.createAsync(
            { uri: sourceUri },
            {
              shouldPlay: true,
              rate: speedRef.current,
              shouldCorrectPitch: true,
              positionMillis: Math.floor(initialSec * 1000),
            }
          );
          soundRef.current = sound;
          setPlaybackMode('audio');
          setDurationSec(topic.audio_duration || 60);
          setPositionSec(initialSec);
          setCurrentSectionIndex(safeIdx);
          setIsPlaying(true);

          sound.setOnPlaybackStatusUpdate((status) => {
            if (!status.isLoaded) return;
            const posSec = (status.positionMillis || 0) / 1000;
            setPositionSec(posSec);
            if (status.durationMillis) {
              setDurationSec(status.durationMillis / 1000);
            }
            const resolved = resolveAudioSection(topic, posSec);
            setCurrentSectionIndex(resolved.index);
            setIsPlaying(status.isPlaying);
          });
          return;
        } catch {
          // Fallback ke TTS native perangkat jika berkas audio gagal dimuat
        }
      }

      speakSectionAt(topic, safeIdx, speedRef.current);
    },
    [speakSectionAt, stopAudio]
  );

  const playSection = useCallback(
    async (topic: Topic, sectionIndex: number, localUri?: string | null) => {
      const safeIdx = Math.max(0, Math.min(topic.sections.length - 1, sectionIndex));
      if (
        currentTopicRef.current?.id === topic.id &&
        playbackModeRef.current === 'audio' &&
        soundRef.current
      ) {
        const targetSec = topic.audio_timestamps?.[safeIdx]?.[1] ?? 0;
        await soundRef.current.setPositionAsync(Math.floor(targetSec * 1000));
        await soundRef.current.playAsync();
        setPositionSec(targetSec);
        setCurrentSectionIndex(safeIdx);
        setIsPlaying(true);
        return;
      }

      if (currentTopicRef.current?.id === topic.id && playbackModeRef.current === 'tts') {
        speakSectionAt(topic, safeIdx, speedRef.current);
        return;
      }

      await startTopicAudio(topic, localUri, safeIdx);
    },
    [speakSectionAt, startTopicAudio]
  );

  const togglePlayPause = useCallback(async () => {
    const topic = currentTopicRef.current;
    if (!topic) return;

    if (playbackModeRef.current === 'audio' && soundRef.current) {
      if (isPlaying) {
        await soundRef.current.pauseAsync();
        setIsPlaying(false);
      } else {
        await soundRef.current.playAsync();
        setIsPlaying(true);
      }
      return;
    }

    if (isPlaying) {
      stopNativeSpeech();
      setIsPlaying(false);
    } else {
      speakSectionAt(topic, currentSectionIndexRef.current, speedRef.current);
    }
  }, [isPlaying, speakSectionAt, stopNativeSpeech]);

  const previousSection = useCallback(async () => {
    const topic = currentTopicRef.current;
    if (!topic) return;
    const prevIdx = Math.max(0, currentSectionIndexRef.current - 1);
    await playSection(topic, prevIdx);
  }, [playSection]);

  const nextSection = useCallback(async () => {
    const topic = currentTopicRef.current;
    if (!topic) return;
    const nextIdx = Math.min(topic.sections.length - 1, currentSectionIndexRef.current + 1);
    await playSection(topic, nextIdx);
  }, [playSection]);

  const seekBy = useCallback(
    async (deltaSec: number) => {
      const topic = currentTopicRef.current;
      if (!topic) return;

      if (playbackModeRef.current === 'audio' && soundRef.current) {
        const clamped = Math.max(0, Math.min(durationSec || 1, positionSec + deltaSec));
        setPositionSec(clamped);
        await soundRef.current.setPositionAsync(Math.floor(clamped * 1000));
        return;
      }

      if (deltaSec < 0) {
        await previousSection();
      } else {
        await nextSection();
      }
    },
    [durationSec, nextSection, positionSec, previousSection]
  );

  const cycleSpeed = useCallback(async () => {
    const idx = SPEEDS.indexOf(speedRef.current);
    const nextSpeed = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeed(nextSpeed);

    if (playbackModeRef.current === 'audio' && soundRef.current) {
      await soundRef.current.setRateAsync(nextSpeed, true);
    } else if (
      playbackModeRef.current === 'tts' &&
      currentTopicRef.current &&
      isPlaying
    ) {
      speakSectionAt(currentTopicRef.current, currentSectionIndexRef.current, nextSpeed);
    }
  }, [isPlaying, speakSectionAt]);

  const totalSections = currentTopic?.sections.length ?? 0;
  const activeSectionId = currentTopic
    ? playbackMode === 'audio'
      ? resolveAudioSection(currentTopic, positionSec).id
      : currentTopic.sections[currentSectionIndex]?.id ?? null
    : null;

  return (
    <AudioContext.Provider
      value={{
        playbackMode,
        currentTopic,
        isPlaying,
        positionSec,
        durationSec,
        currentSectionIndex,
        totalSections,
        speed,
        activeSectionId,
        startTopicAudio,
        playSection,
        togglePlayPause,
        seekBy,
        previousSection,
        nextSection,
        cycleSpeed,
        stopAudio,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export function useAudioPlayer(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudioPlayer harus digunakan di dalam AudioProvider.');
  }
  return ctx;
}
