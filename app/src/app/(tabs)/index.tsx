import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { fetchGenres, fetchTracks, FALLBACK_GENRES } from "../../data/api";
import { TrackRow } from "../../components/TrackRow";
import { colors, genreColors } from "../../theme";
import type { Genre, Track } from "../../types";

export default function Home() {
  const [genres, setGenres] = useState<Genre[]>(FALLBACK_GENRES);
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    fetchGenres().then(setGenres);
    fetchTracks().then((r) => {
      setTracks(r.tracks);
      setDemo(r.demo);
    });
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.header}>
        <Text style={styles.brand}>Mutumbuh</Text>
        <Text style={styles.tagline}>100 % musique camerounaise</Text>
        <View style={styles.flag}>
          <View style={[styles.stripe, { backgroundColor: colors.green }]} />
          <View style={[styles.stripe, { backgroundColor: colors.red }]} />
          <View style={[styles.stripe, { backgroundColor: colors.yellow }]} />
        </View>
      </View>

      <Text style={styles.section}>Explorer par genre</Text>
      <View style={styles.grid}>
        {genres.map((g) => {
          const c = genreColors[g.slug] ?? colors.surfaceAlt;
          return (
            <Link key={g.slug} href={{ pathname: "/genre/[slug]", params: { slug: g.slug, name: g.name } }} asChild>
              <Pressable style={styles.genre} accessibilityRole="button">
                <LinearGradient colors={[c, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.genreBg}>
                  <Text style={styles.genreText}>{g.name}</Text>
                </LinearGradient>
              </Pressable>
            </Link>
          );
        })}
      </View>

      <Text style={styles.section}>À écouter</Text>
      {demo && <Text style={styles.demo}>Mode démo : titres fictifs en attendant le catalogue.</Text>}
      <View style={styles.list}>
        {tracks === null ? (
          <ActivityIndicator color={colors.yellow} />
        ) : tracks.length === 0 ? (
          <Text style={styles.empty}>Aucun titre pour le moment.</Text>
        ) : (
          tracks.map((t) => <TrackRow key={t.id} track={t} queue={tracks} />)
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { paddingTop: 56, paddingHorizontal: 16, paddingBottom: 8 },
  brand: { color: colors.text, fontSize: 32, fontWeight: "800" },
  tagline: { color: colors.textDim, fontSize: 14, marginTop: 2 },
  flag: { flexDirection: "row", height: 4, width: 72, marginTop: 10, borderRadius: 2, overflow: "hidden" },
  stripe: { flex: 1 },
  section: { color: colors.text, fontSize: 20, fontWeight: "700", marginTop: 20, marginBottom: 10, paddingHorizontal: 16 },
  grid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 10 },
  genre: { width: "50%", padding: 6 },
  genreBg: { height: 76, borderRadius: 12, padding: 12, justifyContent: "flex-end" },
  genreText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  list: { paddingHorizontal: 16 },
  demo: { color: colors.yellow, fontSize: 12, paddingHorizontal: 16, marginBottom: 6 },
  empty: { color: colors.textDim },
});
