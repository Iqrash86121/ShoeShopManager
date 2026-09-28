import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";

export default function PrimaryButton({ title, onPress, loading, disabled, variant = "primary", icon, style }) {
  const filled = variant === "primary" || variant === "danger";
  const bg = variant === "danger" ? colors.danger : variant === "primary" ? colors.primary : "transparent";
  const fg = filled ? colors.white : variant === "danger-outline" ? colors.danger : colors.primary;
  const border = variant === "danger-outline" ? colors.danger : filled ? bg : colors.primary;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={loading || disabled}
      style={[styles.btn, { backgroundColor: bg, borderColor: border }, (disabled || loading) && { opacity: 0.7 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
          <Text style={[styles.text, { color: fg }]}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1.5, paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  text: { fontSize: 15, fontWeight: "700" },
});
