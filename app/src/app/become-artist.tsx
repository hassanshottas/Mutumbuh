import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../auth/AuthContext";
import { request } from "../data/client";
import { Button, ErrorText, Field } from "../components/ui";
import { colors } from "../theme";

// BROUILLON à faire relire par un juriste avant lancement public.
const CONTRACT = [
  "Je suis l'auteur ou le titulaire des droits des titres que j'envoie, ou j'ai l'autorisation de leurs ayants droit.",
  "J'autorise Mutumbuh à diffuser ces titres en streaming dans l'application, de façon non exclusive.",
  "Je peux demander le retrait d'un titre à tout moment.",
  "Mutumbuh peut retirer tout titre qui viole des droits de tiers ou la loi.",
  "Les conditions de rémunération seront communiquées avant toute monétisation.",
];

export default function BecomeArtist() {
  const { token, refresh } = useAuth();
  const [name, setName] = useState("");
  const [region, setRegion] = useState("");
  const [bio, setBio] = useState("");
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      await request("/artists", {
        token,
        body: { name: name.trim(), region: region.trim() || undefined, bio: bio.trim() || undefined, accept_contract: true },
      });
      await refresh();
      router.back();
    } catch (e: any) {
      setErr(e?.message ?? "Erreur");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: "Devenir artiste" }} />
      <Field label="Nom d'artiste" value={name} onChangeText={setName} autoCapitalize="words" />
      <Field label="Région (ex. Littoral, Centre, Ouest…)" value={region} onChangeText={setRegion} autoCapitalize="words" />
      <Field label="Bio (facultatif)" value={bio} onChangeText={setBio} multiline autoCapitalize="sentences" autoCorrect />

      <Text style={styles.h}>Contrat de diffusion</Text>
      <View style={styles.contract}>
        {CONTRACT.map((c, i) => (
          <Text key={i} style={styles.clause}>• {c}</Text>
        ))}
      </View>
      <Pressable style={styles.check} onPress={() => setOk(!ok)} accessibilityRole="checkbox" accessibilityState={{ checked: ok }}>
        <Ionicons name={ok ? "checkbox" : "square-outline"} size={26} color={ok ? colors.yellow : colors.textDim} />
        <Text style={styles.checkText}>J'ai lu et j'accepte le contrat de diffusion</Text>
      </Pressable>

      <ErrorText>{err}</ErrorText>
      <Button title="Créer mon profil artiste" onPress={submit} loading={busy} disabled={!ok || !name.trim()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  h: { color: colors.text, fontSize: 18, fontWeight: "700", marginTop: 8, marginBottom: 8 },
  contract: { backgroundColor: colors.surface, borderRadius: 10, padding: 12, marginBottom: 14 },
  clause: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginBottom: 6 },
  check: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 16 },
  checkText: { color: colors.text, flex: 1, fontSize: 15 },
});
