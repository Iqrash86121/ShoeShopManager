import React from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import colors, { shadow } from "../theme/colors";

export default function Card({ children, onPress, onLongPress, style }) {
  const Wrapper = onPress || onLongPress ? TouchableOpacity : View;
  return (
    <Wrapper activeOpacity={0.8} onPress={onPress} onLongPress={onLongPress} style={[styles.card, style]}>
      {children}
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
});
