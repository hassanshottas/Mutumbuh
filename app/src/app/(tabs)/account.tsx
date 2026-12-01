import React, { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useAuth } from "../../auth/AuthContext";
import { request } from "../../data/client";
import { Button, ErrorText, Field } from "../../components/ui";
import { colors } from "../../theme";

type MyTrack = { id: string; title: string; status: "pending" | "published" | "removed"; play_count: string };
const STATUS: Record<MyTrack["status"], string> = {
  pending: "En attente de validation",
  published: "Publié",
  removed: "Retiré",
};

export default function Account() {
  const { ready, me } = useAuth();
  if (!ready) return <ActivityIndicator color={colors.yellow} style={{ marginTop: 100 }} />;
  return me ? <Profile /> : <AuthForm />;
}

function AuthForm() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (mode === "login") await login(id.trim(), pw);
      else await register({ display_name: name.trim(), login: id.trim(), password: pw });
    } catch (e: any) {
      setErr(e?.message ?? "Erreur");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{mode === "login" ? "Connexion" : "Créer un compte"}</Text>
      {mode === "register" && <Field label="Nom affiché" value={name} onChangeText={setName} autoCapitalize="words" />}
      <Field
        label="Email ou téléphone (6XX XX XX XX)"
        value={id}
        onChangeText={setId}
        keyboardType="email-address"
      />
      <Field
        label={mode === "register" ? "Mot de passe (8 caractères minimum)" : "Mot de passe"}
        value={pw}
        onChangeText={setPw}
        secureTextEntry
      />
      <ErrorText>{err}</ErrorText>
      <Button
        title={mode === "login" ? "Se connecter" : "S'inscrire"}
        onPress={submit}
        loading={busy}
        disabled={!id || !pw || (mode === "register" && !name)}
      />
      <Button
        variant="ghost"
        title={mode === "login" ? "Pas de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
        onPress={() => {
          setErr(null);
          setMode(mode === "login" ? "register" : "login");
        }}
      />
    </ScrollView>
  );
}

function Profile() {
  const { me, token, logout, refresh } = useAuth();
  const [tracks, setTracks] = useState<MyTrack[] | null>(null);
  const isArtist = !!me?.artist_id;

  useFocusEffect(
    useCallback(() => {
      refresh();
      if (isArtist && token) request<MyTrack[]>("/me/tracks", { token }).then(setTracks).catch(() => setTracks([]));
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isArtist, token])
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: 40 }}>
      <Text style={styles.title}>{me?.display_name}</Text>
      <Text style={styles.sub}>{me?.email ?? me?.phone}</Text>
      <Text style={styles.badge}>{me?.role === "admin" ? "Admin" : isArtist ? "Artiste" : "Auditeur"}</Text>

      {me?.role === "admin" && <Button title="Modération des titres" onPress={() => router.push("/admin")} />}

      {isArtist ? (
        <>
          <Button title="Envoyer un titre" onPress={() => router.push("/upload")} />
          <Text style={styles.section}>Mes titres</Text>
          {tracks === null ? (
            <ActivityIndicator color={colors.yellow} />
          ) : tracks.length === 0 ? (
            <Text style={styles.sub}>Aucun titre envoyé pour le moment.</Text>
          ) : (
            tracks.map((t) => (
              <View key={t.id} style={styles.trackRow}>
                <Text style={styles.trackTitle}>{t.title}</Text>
                <Text style={[styles.status, t.status === "published" && { color: colors.green }]}>{STATUS[t.status]}</Text>
              </View>
            ))
          )}
        </>
      ) : (
        <>
          <Text style={styles.sub}>Tu es artiste camerounais ? Publie ta musique sur Mutumbuh.</Text>
          <Button title="Devenir artiste" onPress={() => router.push("/become-artist")} />
        </>
      )}

      <View style={{ height: 24 }} />
      <Button variant="ghost" title="Se déconnecter" onPress={logout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: 56, paddingHorizontal: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800", marginBottom: 16 },
  sub: { color: colors.textDim, fontSize: 14, marginBottom: 12 },
  badge: { color: colors.yellow, fontSize: 13, fontWeight: "700", marginBottom: 16 },
  section: { color: colors.text, fontSize: 20, fontWeight: "700", marginTop: 24, marginBottom: 8 },
  trackRow: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, marginBottom: 8 },
  trackTitle: { color: colors.text, fontSize: 16, fontWeight: "600" },
  status: { color: colors.textDim, fontSize: 13, marginTop: 2 },
});
