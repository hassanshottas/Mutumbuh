export type Genre = { id: number; slug: string; name: string };

export type Track = {
  id: number;
  title: string;
  artist: string;
  genre: string; // slug
  duration_sec: number | null;
  language: string | null;
  audio_url?: string; // URL de lecture (R2/CDN) une fois l'upload branché
};
