import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { fetchTracks } from "../../data/api";
import { TrackRow } from "../../components/TrackRow";
import { MiniPlayer } from "../../components/MiniPlayer";
import { colors } from "../../theme";
import type { Track } from "../../types";

export default function GenreScreen() {
  const { slug, name } = useLocalSearchParams<{ slug: string; name?: string }>();
  const [tracks, setTracks] = useState<Track[] | null>(null);

  useEffect(() => {
    fetchTracks(slug).then((r) => setTracks(r.tracks));
  }, [slug]);

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: name ?? slug }} />
      {tracks === null ? (
        <ActivityIndicator color={colors.yellow} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={tracks}
          keyExtractor={(t) => String(t.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 8 }}
          renderItem={({ item }) => <TrackRow track={item} queue={tracks} />}
          ListEmptyComponent={<Text style={styles.empty}>Pas encore de titres dans ce genre.</Text>}
        />
      )}
      <MiniPlayer />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  empty: { color: colors.textDim, textAlign: "center", marginTop: 40 },
});
