import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, genreColors } from "../theme";
import { formatTime, usePlayer } from "../player/PlayerContext";
import type { Track } from "../types";

export function TrackRow({ track, queue }: { track: Track; queue: Track[] }) {
  const { play, current, isPlaying, isFavorite, toggleFavorite } = usePlayer();
  const active = current?.id === track.id;
  const fav = isFavorite(track.id);

  return (
    <Pressable style={styles.row} onPress={() => play(track, queue)} accessibilityRole="button">
      <View style={[styles.cover, { backgroundColor: genreColors[track.genre] ?? colors.surfaceAlt }]}>
        <Ionicons name={active && isPlaying ? "volume-high" : "musical-notes"} size={20} color="#fff" />
      </View>
      <View style={styles.meta}>
        <Text style={[styles.title, active && { color: colors.yellow }]} numberOfLines={1}>
          {track.title}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          {track.artist}
          {track.language ? ` · ${track.language}` : ""}
        </Text>
      </View>
      <Text style={styles.dur}>{formatTime(track.duration_sec)}</Text>
      <Pressable hitSlop={10} onPress={() => toggleFavorite(track)} accessibilityLabel="Favori">
        <Ionicons name={fav ? "heart" : "heart-outline"} size={22} color={fav ? colors.red : colors.textDim} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  cover: { width: 48, height: 48, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  meta: { flex: 1 },
  title: { color: colors.text, fontSize: 16, fontWeight: "600" },
  sub: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  dur: { color: colors.textDim, fontSize: 12 },
});
