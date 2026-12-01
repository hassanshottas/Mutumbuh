import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { formatTime, usePlayer } from "../player/PlayerContext";
import { colors, genreColors } from "../theme";

export default function PlayerScreen() {
  const { current, isPlaying, toggle, next, prev, position, duration, seekTo, isFavorite, toggleFavorite } = usePlayer();
  const [barWidth, setBarWidth] = React.useState(0);

  if (!current) {
    return (
      <View style={[styles.screen, { justifyContent: "center" }]}>
        <Text style={styles.sub}>Aucun titre en cours.</Text>
      </View>
    );
  }

  const c = genreColors[current.genre] ?? colors.surfaceAlt;
  const pct = duration > 0 ? Math.min(1, position / duration) : 0;
  const fav = isFavorite(current.id);

  return (
    <LinearGradient colors={[c, colors.bg]} style={styles.screen}>
      <Pressable style={styles.close} onPress={() => router.back()} hitSlop={12} accessibilityLabel="Fermer">
        <Ionicons name="chevron-down" size={30} color={colors.text} />
      </Pressable>

      <View style={[styles.art, { backgroundColor: c }]}>
        <Ionicons name="musical-notes" size={96} color="rgba(255,255,255,0.85)" />
      </View>

      <View style={styles.titleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>{current.title}</Text>
          <Text style={styles.sub} numberOfLines={1}>{current.artist}</Text>
        </View>
        <Pressable onPress={() => toggleFavorite(current)} hitSlop={12} accessibilityLabel="Favori">
          <Ionicons name={fav ? "heart" : "heart-outline"} size={28} color={fav ? colors.red : colors.text} />
        </Pressable>
      </View>

      <Pressable
        style={styles.barHit}
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        onPress={(e) => barWidth > 0 && duration > 0 && seekTo((e.nativeEvent.locationX / barWidth) * duration)}
      >
        <View style={styles.bar}>
          <View style={[styles.fill, { width: `${pct * 100}%` }]} />
        </View>
      </Pressable>
      <View style={styles.times}>
        <Text style={styles.time}>{formatTime(position)}</Text>
        <Text style={styles.time}>{formatTime(duration)}</Text>
      </View>

      <View style={styles.controls}>
        <Pressable onPress={prev} hitSlop={12} accessibilityLabel="Précédent">
          <Ionicons name="play-skip-back" size={36} color={colors.text} />
        </Pressable>
        <Pressable style={styles.playBtn} onPress={toggle} accessibilityLabel={isPlaying ? "Pause" : "Lecture"}>
          <Ionicons name={isPlaying ? "pause" : "play"} size={38} color={colors.bg} />
        </Pressable>
        <Pressable onPress={next} hitSlop={12} accessibilityLabel="Suivant">
          <Ionicons name="play-skip-forward" size={36} color={colors.text} />
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 56, paddingHorizontal: 24 },
  close: { alignSelf: "flex-start" },
  art: { alignSelf: "center", width: 280, height: 280, borderRadius: 16, marginTop: 24, marginBottom: 32, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  sub: { color: colors.textDim, fontSize: 16, marginTop: 4 },
  barHit: { paddingVertical: 14, marginTop: 16 },
  bar: { height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.25)", overflow: "hidden" },
  fill: { height: 4, backgroundColor: colors.yellow },
  times: { flexDirection: "row", justifyContent: "space-between" },
  time: { color: colors.textDim, fontSize: 12 },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 36, marginTop: 28 },
  playBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.text, alignItems: "center", justifyContent: "center" },
});
