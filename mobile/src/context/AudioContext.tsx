import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import type { Topic } from '../types';

export type PlaybackSpeed = 0.8 | 1 | 1.25 | 1.5;

const SPEEDS: PlaybackSpeed[] = [0.8, 1, 1.25, 1.5];

interface AudioContextValue {
  currentTopic: Topic | null;
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  speed: PlaybackSpeed;
  activeSectionId: string | null;
  startTopicAudio: (topic: Topic, localUri?: string | null) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekBy: (deltaSec: number) => Promise<void>;
  cycleSpeed: () => Promise<void>;
  stopAudio: () => Promise<void>;
}

const AudioContext = createContext<AudioContextValue | undefined>(undefined);

function resolveActiveSection(topic: Topic | null, sec: number): string | null {
  if (!topic || !topic.audio_timestamps || topic.audio_timestamps.length === 0) {
    return null;
  }
  for (const [sectionId, start, end] of topic.audio_timestamps) {
    if (sec >= start && sec < end) {
      return sectionId;
    }
  }
  return topic.audio_timestamps[topic.audio_timestamps.length - 1]?.[0] ?? null;
}

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTopic, setCurrentTopic] = useState<Topic | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const soundRef = useRef<Audio.Sound | null>(null);
  const usingSpeechFallbackRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearSpeechTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(async () => {
    clearSpeechTimer();
    Speech.stop();
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // ignore cleanup errors
      }
      soundRef.current = null;
    }
    usingSpeechFallbackRef.current = false;
    setIsPlaying(false);
    setPositionSec(0);
    setCurrentTopic(null);
  }, [clearSpeechTimer]);

  useEffect(() => {
    return () => {
      clearSpeechTimer();
      Speech.stop();
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => undefined);
      }
    };
  }, [clearSpeechTimer]);

  const startSpeechSimulation = useCallback(
    (topic: Topic, startFromSec: number, playbackRate: PlaybackSpeed) => {
      clearSpeechTimer();
      Speech.stop();
      usingSpeechFallbackRef.current = true;
      const total = topic.audio_duration || 60;
      setDurationSec(total);
      setPositionSec(startFromSec);
      setIsPlaying(true);

      const fullScript = topic.sections.map((s) => `${s.heading}. ${s.body}`).join(' ');
      Speech.speak(fullScript, {
        language: 'id-ID',
        rate: playbackRate,
        onDone: () => {
          clearSpeechTimer();
          setIsPlaying(false);
          setPositionSec(total);
        },
      });

      timerRef.current = setInterval(() => {
        setPositionSec((prev) => {
          const next = prev + 0.5 * playbackRate;
          if (next >= total) {
            clearSpeechTimer();
            setIsPlaying(false);
            return total;
          }
          return next;
        });
      }, 500);
    },
    [clearSpeechTimer]
  );

  const startTopicAudio = useCallback(
    async (topic: Topic, localUri?: string | null) => {
      await stopAudio();
      setCurrentTopic(topic);
      const sourceUri = localUri || topic.audio_url;

      if (sourceUri && sourceUri.length > 0) {
        try {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: true,
            staysActiveInBackground: true,
          });
          const { sound } = await Audio.Sound.createAsync(
            { uri: sourceUri },
            { shouldPlay: true, rate: speed, shouldCorrectPitch: true }
          );
          soundRef.current = sound;
          usingSpeechFallbackRef.current = false;
          setDurationSec(topic.audio_duration || 60);
          setIsPlaying(true);

          sound.setOnPlaybackStatusUpdate((status) => {
            if (!status.isLoaded) return;
            setPositionSec((status.positionMillis || 0) / 1000);
            if (status.durationMillis) {
              setDurationSec(status.durationMillis / 1000);
            }
            setIsPlaying(status.isPlaying);
          });
          return;
        } catch {
          // Fallback ke narasi suara offline perangkat
        }
      }

      startSpeechSimulation(topic, 0, speed);
    },
    [speed, startSpeechSimulation, stopAudio]
  );

  const togglePlayPause = useCallback(async () => {
    if (!currentTopic) return;

    if (soundRef.current && !usingSpeechFallbackRef.current) {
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
      clearSpeechTimer();
      Speech.stop();
      setIsPlaying(false);
    } else {
      const startAt = positionSec >= durationSec ? 0 : positionSec;
      startSpeechSimulation(currentTopic, startAt, speed);
    }
  }, [clearSpeechTimer, currentTopic, durationSec, isPlaying, positionSec, speed, startSpeechSimulation]);

  const seekBy = useCallback(
    async (deltaSec: number) => {
      if (!currentTopic) return;
      const clamped = Math.max(0, Math.min(durationSec || 1, positionSec + deltaSec));
      setPositionSec(clamped);

      if (soundRef.current && !usingSpeechFallbackRef.current) {
        await soundRef.current.setPositionAsync(Math.floor(clamped * 1000));
      }
    },
    [currentTopic, durationSec, positionSec]
  );

  const cycleSpeed = useCallback(async () => {
    const idx = SPEEDS.indexOf(speed);
    const nextSpeed = SPEEDS[(idx + 1) % SPEEDS.length];
    setSpeed(nextSpeed);

    if (soundRef.current && !usingSpeechFallbackRef.current) {
      await soundRef.current.setRateAsync(nextSpeed, true);
    } else if (currentTopic && isPlaying) {
      startSpeechSimulation(currentTopic, positionSec, nextSpeed);
    }
  }, [currentTopic, isPlaying, positionSec, speed, startSpeechSimulation]);

  const activeSectionId = isPlaying || positionSec > 0
    ? resolveActiveSection(currentTopic, positionSec)
    : null;

  return (
    <AudioContext.Provider
      value={{
        currentTopic,
        isPlaying,
        positionSec,
        durationSec,
        speed,
        activeSectionId,
        startTopicAudio,
        togglePlayPause,
        seekBy,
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
