import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import type { Track } from "../types";

type PlayerState = {
  current: Track | null;
  isPlaying: boolean;
  position: number; // secondes
  duration: number; // secondes
  play: (track: Track, queue?: Track[]) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seekTo: (seconds: number) => void;
  favorites: Track[];
  isFavorite: (id: number) => boolean;
  toggleFavorite: (track: Track) => void;
};

const Ctx = createContext<PlayerState | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  const [queue, setQueue] = useState<Track[]>([]);
  const [current, setCurrent] = useState<Track | null>(null);
  const [favorites, setFavorites] = useState<Track[]>([]);
  const finishedFor = useRef<number | null>(null);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true }).catch(() => {});
  }, []);

  const load = useCallback(
    (track: Track) => {
      if (!track.audio_url) return;
      setCurrent(track);
      finishedFor.current = null;
      player.replace({ uri: track.audio_url });
      player.play();
    },
    [player]
  );

  const play = useCallback(
    (track: Track, q?: Track[]) => {
      if (q) setQueue(q);
      load(track);
    },
    [load]
  );

  const step = useCallback(
    (delta: 1 | -1) => {
      if (!current || queue.length === 0) return;
      const i = queue.findIndex((t) => t.id === current.id);
      const target = queue[(i + delta + queue.length) % queue.length];
      if (target) load(target);
    },
    [current, queue, load]
  );

  // Enchaîne automatiquement sur le titre suivant.
  useEffect(() => {
    if (status.didJustFinish && current && finishedFor.current !== current.id) {
      finishedFor.current = current.id;
      step(1);
    }
  }, [status.didJustFinish, current, step]);

  const toggle = useCallback(() => {
    if (!current) return;
    if (player.playing) player.pause();
    else player.play();
  }, [current, player]);

  const seekTo = useCallback((s: number) => void player.seekTo(s), [player]);

  const toggleFavorite = useCallback((track: Track) => {
    setFavorites((f) => (f.some((t) => t.id === track.id) ? f.filter((t) => t.id !== track.id) : [track, ...f]));
  }, []);

  const value = useMemo<PlayerState>(
    () => ({
      current,
      isPlaying: status.playing,
      position: status.currentTime,
      duration: status.duration,
      play,
      toggle,
      next: () => step(1),
      prev: () => step(-1),
      seekTo,
      favorites,
      isFavorite: (id) => favorites.some((t) => t.id === id),
      toggleFavorite,
    }),
    [current, status.playing, status.currentTime, status.duration, play, toggle, step, seekTo, favorites, toggleFavorite]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlayer() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlayer doit être utilisé dans <PlayerProvider>");
  return v;
}

export function formatTime(sec: number | null | undefined) {
  const s = Math.max(0, Math.floor(sec ?? 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
