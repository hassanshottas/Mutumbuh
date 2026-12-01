import React, { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../auth/AuthContext";
import { usePlayer } from "../player/PlayerContext";
import { request } from "../data/client";
import { fixUrl } from "../data/api";
import { ErrorText } from "../components/ui";
import { colors } from "../theme";

type Status = "pending" | "published" | "removed";
type AdminTrack = { id: string; title: string; artist: string; status: Status; audio_url: string };

const TABS: { key: Status; label: string }[] = [
  { key: "pending", label: "À valider" },
  { key: "published", label: "Publiés" },
  { key: "removed", label: "Retirés" },
];

export default function Admin() {
  const { me, token } = useAuth();
  const { play, current, isPlaying, toggle } = usePlayer();
  const [tab, setTab] = useState<Status>("pending");
  const [tracks, setTracks] = useState<AdminTrack[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(
    async (s: Status) => {
      setErr(null);
      setTracks(null);
      try {
        setTracks(await request<AdminTrack[]>(`/admin/tracks?status=${s}`, { token }));
      } catch (e: any) {
        setErr(e?.message ?? "Erreur");
        setTracks([]);
      }
    },
    [token]
  );

  useFocusEffect(
    useCallback(() => {
      load(tab);
    }, [load, tab])
  );

  const act = async (t: AdminTrack, action: "publish" | "remove") => {
    setBusyId(t.id);
    setErr(null);
    try {
      await request(`/admin/tracks/${t.id}/${action}`, { token, method: "POST" });
      setTracks((list) => (list ? list.filter((x) => x.id !== t.id) : list));
    } catch (e: any) {
      setErr(e?.message ?? "Erreur");
    } finally {
      setBusyId(null);
    }
  };

  const confirmRemove = (t: AdminTrack) =>
    Alert.alert("Retirer ce titre ?", `« ${t.title} » ne sera plus visible dans l'app.`, [
      { text: "Annuler", style: "cancel" },
      { text: "Retirer", style: "destructive", onPress: () => act(t, "remove") },
    ]);

  const listen = (t: AdminTrack) => {
    const id = Number(t.id);
    if (current?.id === id) return toggle();
    play({ id, title: t.title, artist: t.artist, genre: "", duration_sec: null, language: null, audio_url: fixUrl(t.audio_url) });
  };

  if (me?.role !== "admin")
    return (
      <View style={[styles.screen, { justifyContent: "center", padding: 24 }]}>
        <Stack.Screen options={{ title: "Modération" }} />
        <Text style={styles.empty}>Réservé aux administrateurs.</Text>
      </View>
    );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Modération" }} />
      <View style={styles.tabs}>
        {TABS.map((x) => (
          <Pressable
            key={x.key}
            onPress={() => setTab(x.key)}
            style={[styles.tab, tab === x.key && styles.tabOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: tab === x.key }}
          >
            <Text style={[styles.tabText, tab === x.key && { color: colors.bg, fontWeight: "700" }]}>{x.label}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <ErrorText>{err}</ErrorText>
        {tracks === null ? (
          <ActivityIndicator color={colors.yellow} style={{ marginTop: 40 }} />
        ) : tracks.length === 0 ? (
          <Text style={styles.empty}>Aucun titre ici.</Text>
        ) : (
          tracks.map((t) => {
            const playingThis = current?.id === Number(t.id) && isPlaying;
            const busy = busyId === t.id;
            return (
              <View key={t.id} style={styles.card}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <Pressable onPress={() => listen(t)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Écouter">
                    <Ionicons name={playingThis ? "pause-circle" : "play-circle"} size={40} color={colors.yellow} />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title} numberOfLines={2}>{t.title}</Text>
                    <Text style={styles.artist} numberOfLines={1}>{t.artist}</Text>
                  </View>
                </View>
                <View style={styles.actions}>
                  {t.status !== "published" && (
                    <Pressable
                      disabled={busy}
                      onPress={() => act(t, "publish")}
                      style={[styles.btn, { backgroundColor: colors.green }, busy && { opacity: 0.5 }]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.btnText}>Publier</Text>
                    </Pressable>
                  )}
                  {t.status !== "removed" && (
                    <Pressable
                      disabled={busy}
                      onPress={() => confirmRemove(t)}
                      style={[styles.btn, { backgroundColor: colors.red }, busy && { opacity: 0.5 }]}
                      accessibilityRole="button"
                    >
                      <Text style={styles.btnText}>Retirer</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  tabs: { flexDirection: "row", gap: 8, padding: 16, paddingBottom: 0 },
  tab: { borderWidth: 1, borderColor: colors.textDim, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  tabOn: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  tabText: { color: colors.text, fontSize: 14 },
  empty: { color: colors.textDim, textAlign: "center", marginTop: 40, fontSize: 15 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 12 },
  title: { color: colors.text, fontSize: 16, fontWeight: "700" },
  artist: { color: colors.textDim, fontSize: 13, marginTop: 2 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
