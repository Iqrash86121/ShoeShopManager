import React, { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";

export default function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  secureTextEntry,
  autoCapitalize,
  icon,
  hint,
}) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry);

  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.box, focused && styles.boxFocused, multiline && { alignItems: "flex-start" }]}>
        {icon ? <Ionicons name={icon} size={18} color={focused ? colors.primary : colors.textFaint} style={styles.icon} /> : null}
        <TextInput
          style={[styles.input, multiline && { height: 84, textAlignVertical: "top", paddingTop: 12 }]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textFaint}
          keyboardType={keyboardType || "default"}
          multiline={multiline}
          secureTextEntry={hidden}
          autoCapitalize={autoCapitalize || (secureTextEntry || keyboardType === "email-address" ? "none" : "sentences")}
          autoCorrect={!secureTextEntry}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={colors.textMuted} />
          </TouchableOpacity>
        ) : null}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: "600", marginBottom: 6 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  boxFocused: { borderColor: colors.gold },
  icon: { marginRight: 8 },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12 },
  hint: { color: colors.textFaint, fontSize: 12, marginTop: 4 },
});
