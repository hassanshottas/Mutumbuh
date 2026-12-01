import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, router } from "expo-router";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../auth/AuthContext";
import { request } from "../data/client";
import { fetchGenres, fixUrl, FALLBACK_GENRES } from "../data/api";
import { Button, ErrorText, Field } from "../components/ui";
import { colors, genreColors } from "../theme";
import type { Genre } from "../types";

const MAX = 30 * 1024 * 1024;
const BY_EXT: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav" };
const ALLOWED = new Set(Object.values(BY_EXT).concat("audio/x-wav"));

function mimeOf(f: DocumentPicker.DocumentPickerAsset) {
  if (f.mimeType && ALLOWED.has(f.mimeType)) return f.mimeType;
  return BY_EXT[f.name.split(".").pop()?.toLowerCase() ?? ""] ?? null;
}

export default function Upload() {
  const { token } = useAuth();
  const [genres, setGenres] = useState<Genre[]>(FALLBACK_GENRES);
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [language, setLanguage] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    fetchGenres().then(setGenres);
  }, []);

  const pick = async () => {
    setErr(null);
    const r = await DocumentPicker.getDocumentAsync({ type: "audio/*", copyToCacheDirectory: true, multiple: false });
    if (r.canceled) return;
    const f = r.assets[0];
    if (!mimeOf(f)) return setErr("Format non supporté. Utilise mp3, m4a, aac ou wav.");
    if (f.size != null && f.size > MAX) return setErr("Fichier trop gros (30 Mo maximum).");
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
  };

  const submit = async () => {
    if (!file || !genre) return;
    const contentType = mimeOf(file)!;
    setErr(null);
    setBusy(true);
    try {
      const blob = await (await fetch(file.uri)).blob();
      const up = await request<{ audio_key: string; upload_url: string; headers: Record<string, string> }>(
        "/tracks/upload-url",
        { token, body: { content_type: contentType, size: blob.size } }
      );
      const put = await fetch(fixUrl(up.upload_url), { method: "PUT", headers: up.headers, body: blob });
      if (!put.ok) throw new Error("L'envoi du fichier a échoué. Réessaie.");
      await request("/tracks", {
        token,
        body: { title: title.trim(), genre, audio_key: up.audio_key, language: language.trim() || undefined },
      });
      setDone(true);
    } catch (e: any) {
      setErr(e?.message ?? "Erreur");
    } finally {
      setBusy(false);
    }
  };

  if (done)
    return (
      <View style={[styles.screen, { justifyContent: "center", padding: 24 }]}>
        <Stack.Screen options={{ title: "Envoyer un titre" }} />
        <Ionicons name="checkmark-circle" size={64} color={colors.green} style={{ alignSelf: "center" }} />
        <Text style={styles.doneTitle}>Titre envoyé !</Text>
        <Text style={styles.doneSub}>Il sera visible dans l'app une fois validé par notre équipe.</Text>
        <Button title="Terminé" onPress={() => router.back()} />
      </View>
    );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Envoyer un titre" }} />
      <Pressable style={styles.drop} onPress={pick} accessibilityRole="button">
        <Ionicons name={file ? "musical-note" : "cloud-upload-outline"} size={32} color={colors.yellow} />
        <Text style={styles.dropText} numberOfLines={2}>
          {file ? `${file.name}${file.size ? ` · ${(file.size / 1024 / 1024).toFixed(1)} Mo` : ""}` : "Choisir un fichier audio (mp3, m4a, aac, wav)"}
        </Text>
      </Pressable>

      <Field label="Titre" value={title} onChangeText={setTitle} autoCapitalize="words" autoCorrect />
      <Text style={styles.label}>Genre</Text>
      <View style={styles.chips}>
        {genres.map((g) => {
          const on = genre === g.slug;
          return (
            <Pressable
              key={g.slug}
              onPress={() => setGenre(g.slug)}
              style={[styles.chip, on && { backgroundColor: genreColors[g.slug] ?? colors.yellow, borderColor: "transparent" }]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && { color: "#fff", fontWeight: "700" }]}>{g.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Field label="Langue (ex. duala, ewondo, français…)" value={language} onChangeText={setLanguage} autoCapitalize="none" />

      <ErrorText>{err}</ErrorText>
      <Button title="Envoyer" onPress={submit} loading={busy} disabled={!file || !genre || !title.trim()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  drop: { borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.textDim, borderRadius: 12, padding: 20, alignItems: "center", gap: 8, marginBottom: 18 },
  dropText: { color: colors.text, textAlign: "center", fontSize: 15 },
  label: { color: colors.textDim, fontSize: 13, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { borderWidth: 1, borderColor: colors.textDim, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: colors.text, fontSize: 14 },
  doneTitle: { color: colors.text, fontSize: 24, fontWeight: "800", textAlign: "center", marginTop: 12 },
  doneSub: { color: colors.textDim, textAlign: "center", marginVertical: 12 },
});
