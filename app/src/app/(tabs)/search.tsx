import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fetchTracks } from "../../data/api";
import { TrackRow } from "../../components/TrackRow";
import { colors } from "../../theme";
import type { Track } from "../../types";

const norm = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default function Search() {
  const [all, setAll] = useState<Track[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetchTracks().then((r) => setAll(r.tracks));
  }, []);

  const results = useMemo(() => {
    const n = norm(q.trim());
    if (!n) return all;
    return all.filter((t) => norm(`${t.title} ${t.artist} ${t.genre} ${t.language ?? ""}`).includes(n));
  }, [q, all]);

  return (
    <View style={styles.screen}>
      <View style={styles.box}>
        <Ionicons name="search" size={20} color={colors.textDim} />
        <TextInput
          style={styles.input}
          placeholder="Artiste, titre, genre, langue…"
          placeholderTextColor={colors.textDim}
          value={q}
          onChangeText={setQ}
          autoCorrect={false}
          returnKeyType="search"
        />
      </View>
      <FlatList
        data={results}
        keyExtractor={(t) => String(t.id)}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <TrackRow track={item} queue={results} />}
        ListEmptyComponent={<Text style={styles.empty}>Aucun résultat.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 16 },
  box: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, marginBottom: 12 },
  input: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 },
  empty: { color: colors.textDim, textAlign: "center", marginTop: 40 },
});
