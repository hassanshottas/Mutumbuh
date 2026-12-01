import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { colors } from "../theme";

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textDim}
        autoCapitalize="none"
        autoCorrect={false}
        {...props}
        style={[styles.input, props.multiline && { height: 90, textAlignVertical: "top" }]}
      />
    </View>
  );
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "ghost";
}) {
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      accessibilityRole="button"
      style={[styles.btn, variant === "ghost" ? styles.ghost : styles.primary, off && { opacity: 0.5 }]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "ghost" ? colors.text : colors.bg} />
      ) : (
        <Text style={[styles.btnText, variant === "ghost" && { color: colors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  return children ? <Text style={styles.error}>{children}</Text> : null;
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { color: colors.textDim, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: colors.surface, color: colors.text, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16 },
  btn: { borderRadius: 24, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  primary: { backgroundColor: colors.yellow },
  ghost: { backgroundColor: "transparent", borderWidth: 1, borderColor: colors.textDim },
  btnText: { color: colors.bg, fontSize: 16, fontWeight: "700" },
  error: { color: "#FF6B6B", marginBottom: 10 },
});
