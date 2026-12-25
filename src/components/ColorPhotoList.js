import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";

/**
 * One row per selected color. The photo belongs to that color ("locked" to it).
 * items: [{ name, hex, image }]
 */
export default function ColorPhotoList({ items, onAddPhoto, onRemovePhoto, onRemoveColor, uploadingName }) {
  if (!items.length) {
    return <Text style={styles.hint}>Pick a color above, then attach that color's photo here.</Text>;
  }

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Photo for each color</Text>
      {items.map((c, i) => (
        <View key={c.name} style={[styles.row, i === items.length - 1 && { borderBottomWidth: 0 }]}>
          <View style={[styles.dot, { backgroundColor: c.hex }]} />
          <Text style={styles.name} numberOfLines={1}>
            {c.name}
          </Text>

          {uploadingName === c.name ? (
            <View style={styles.addBtn}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.addText}>Enhancing...</Text>
            </View>
          ) : c.image ? (
            <View style={styles.thumbWrap}>
              <TouchableOpacity onPress={() => onAddPhoto(c.name)} activeOpacity={0.8}>
                <Image source={{ uri: c.image }} style={styles.thumb} resizeMode="contain" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.photoX} onPress={() => onRemovePhoto(c.name)}>
                <Ionicons name="close" size={11} color={colors.white} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.addBtn} onPress={() => onAddPhoto(c.name)}>
              <Ionicons name="sparkles-outline" size={14} color={colors.primary} />
              <Text style={styles.addText}>Add photo</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => onRemoveColor(c.name)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: { color: colors.textFaint, fontSize: 11, marginBottom: 8 },
  box: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 10,
  },
  title: { color: colors.textMuted, fontSize: 11, fontWeight: "800", marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1, borderColor: colors.border },
  name: { flex: 1, color: colors.text, fontSize: 13, fontWeight: "700" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  addText: { color: colors.primaryDark, fontSize: 11, fontWeight: "700" },
  thumbWrap: { position: "relative" },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoX: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
});
