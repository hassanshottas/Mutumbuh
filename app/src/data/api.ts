import { Platform } from "react-native";
import type { Genre, Track } from "../types";

// Émulateur Android : 10.0.2.2 = machine hôte. Surchargeable via EXPO_PUBLIC_API_URL.
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:3000" : "http://localhost:3000");

// En dev local le backend renvoie des URLs en localhost, inaccessibles depuis un émulateur/téléphone.
export const fixUrl = (u: string) => u.replace(/^http:\/\/localhost:\d+/, API_URL);

export const FALLBACK_GENRES: Genre[] = [
  { id: 1, slug: "makossa", name: "Makossa" },
  { id: 2, slug: "bikutsi", name: "Bikutsi" },
  { id: 3, slug: "assiko", name: "Assiko" },
  { id: 4, slug: "bend-skin", name: "Bend Skin" },
  { id: 5, slug: "afrobeat", name: "Afrobeat" },
  { id: 6, slug: "afropop", name: "Afropop" },
  { id: 7, slug: "rap", name: "Rap / Hip-hop" },
  { id: 8, slug: "gospel", name: "Gospel" },
  { id: 9, slug: "ndombolo", name: "Ndombolo" },
  { id: 10, slug: "mapouka", name: "Mapouka" },
  { id: 11, slug: "traditionnel", name: "Traditionnel" },
];

// DÉMO uniquement : titres fictifs + MP3 de test publics, tant que le catalogue
// et l'upload artistes ne sont pas en place. À supprimer ensuite.
const SAMPLE = (n: number) => `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${n}.mp3`;
export const DEMO_TRACKS: Track[] = [
  { id: 9001, title: "Démo Makossa 1", artist: "Artiste démo", genre: "makossa", duration_sec: 372, language: "duala", audio_url: SAMPLE(1) },
  { id: 9002, title: "Démo Bikutsi 1", artist: "Artiste démo", genre: "bikutsi", duration_sec: 425, language: "ewondo", audio_url: SAMPLE(2) },
  { id: 9003, title: "Démo Assiko 1", artist: "Artiste démo", genre: "assiko", duration_sec: 344, language: "français", audio_url: SAMPLE(3) },
  { id: 9004, title: "Démo Afrobeat 1", artist: "Artiste démo", genre: "afrobeat", duration_sec: 305, language: "anglais", audio_url: SAMPLE(4) },
  { id: 9005, title: "Démo Rap 1", artist: "Artiste démo", genre: "rap", duration_sec: 297, language: "français", audio_url: SAMPLE(5) },
  { id: 9006, title: "Démo Gospel 1", artist: "Artiste démo", genre: "gospel", duration_sec: 361, language: "français", audio_url: SAMPLE(6) },
];

async function getJson<T>(path: string): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${API_URL}${path}`, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGenres(): Promise<Genre[]> {
  try {
    const rows = await getJson<Genre[]>("/genres");
    return rows.length ? rows : FALLBACK_GENRES;
  } catch {
    return FALLBACK_GENRES;
  }
}

export async function fetchTracks(genre?: string): Promise<{ tracks: Track[]; demo: boolean }> {
  try {
    const rows = await getJson<Track[]>(`/tracks${genre ? `?genre=${encodeURIComponent(genre)}` : ""}`);
    if (rows.length)
      return { tracks: rows.map((t) => ({ ...t, audio_url: t.audio_url ? fixUrl(t.audio_url) : undefined })), demo: false };
  } catch {
    // on retombe sur la démo
  }
  const tracks = genre ? DEMO_TRACKS.filter((t) => t.genre === genre) : DEMO_TRACKS;
  return { tracks, demo: true };
}
