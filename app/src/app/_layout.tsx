import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PlayerProvider } from "../player/PlayerContext";
import { AuthProvider } from "../auth/AuthContext";
import { colors } from "../theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <PlayerProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="genre/[slug]" options={{ title: "" }} />
          <Stack.Screen name="become-artist" options={{ title: "Devenir artiste" }} />
          <Stack.Screen name="upload" options={{ title: "Envoyer un titre" }} />
          <Stack.Screen name="admin" options={{ title: "Modération" }} />
          <Stack.Screen name="player" options={{ presentation: "modal", headerShown: false }} />
        </Stack>
      </PlayerProvider>
    </AuthProvider>
  );
}
