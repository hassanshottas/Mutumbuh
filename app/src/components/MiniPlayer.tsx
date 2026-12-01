import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { colors, genreColors } from "../theme";
import { usePlayer } from "../player/PlayerContext";

export function MiniPlayer() {
  const { current, isPlaying, toggle, next, position, duration } = usePlayer();
  if (!current) return null;
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;

  return (
    <Pressable style={styles.bar} onPress={() => router.push("/player")} accessibilityRole="button">
      <View style={[styles.cover, { backgroundColor: genreColors[current.genre] ?? colors.surfaceAlt }]}>
        <Ionicons name="musical-notes" size={18} color="#fff" />
      </View>
      <View style={styles.meta}>
        <Text style={styles.title} numberOfLines={1}>{current.title}</Text>
        <Text style={styles.sub} numberOfLines={1}>{current.artist}</Text>
      </View>
      <Pressable hitSlop={10} onPress={toggle} accessibilityLabel={isPlaying ? "Pause" : "Lecture"}>
        <Ionicons name={isPlaying ? "pause" : "play"} size={28} color={colors.text} />
      </Pressable>
      <Pressable hitSlop={10} onPress={next} accessibilityLabel="Suivant">
        <Ionicons name="play-skip-forward" size={24} color={colors.text} />
      </Pressable>
      <View style={styles.progressTrack}>
        <View style={[styles.progress, { width: `${pct}%` }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surfaceAlt,
    marginHorizontal: 8,
    marginBottom: 6,
    padding: 8,
    borderRadius: 12,
    overflow: "hidden",
  },
  cover: { width: 40, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  meta: { flex: 1 },
  title: { color: colors.text, fontSize: 14, fontWeight: "600" },
  sub: { color: colors.textDim, fontSize: 12 },
  progressTrack: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: "transparent" },
  progress: { height: 2, backgroundColor: colors.yellow },
});
