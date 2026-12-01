import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { usePlayer } from "../../player/PlayerContext";
import { TrackRow } from "../../components/TrackRow";
import { colors } from "../../theme";

export default function Library() {
  const { favorites } = usePlayer();
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Ma musique</Text>
      <FlatList
        data={favorites}
        keyExtractor={(t) => String(t.id)}
        renderItem={({ item }) => <TrackRow track={item} queue={favorites} />}
        ListEmptyComponent={<Text style={styles.empty}>Touche le cœur sur un titre pour le retrouver ici.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", marginBottom: 12 },
  empty: { color: colors.textDim, textAlign: "center", marginTop: 40 },
});
