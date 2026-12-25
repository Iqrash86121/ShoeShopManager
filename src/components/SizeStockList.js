import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import { sumQty } from "../constants/shoeOptions";

/**
 * One row per selected size with a quantity stepper.
 * items: [{ size: "8 (42)", quantity: "5" }]
 */
export default function SizeStockList({ items, onChange, title = "Stock per size", totalLabel = "Total stock" }) {
  if (!items.length) return null;

  const update = (size, quantity) =>
    onChange(items.map((i) => (i.size === size ? { ...i, quantity } : i)));
  const step = (it, d) => update(it.size, String(Math.max(0, (Number(it.quantity) || 0) + d)));
  const remove = (size) => onChange(items.filter((i) => i.size !== size));

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {items.map((it) => (
        <View key={it.size} style={styles.row}>
          <Text style={styles.size} numberOfLines={1}>
            {it.size}
          </Text>
          <View style={styles.stepper}>
            <TouchableOpacity style={styles.stepBtn} onPress={() => step(it, -1)}>
              <Ionicons name="remove" size={16} color={colors.primary} />
            </TouchableOpacity>
            <TextInput
              style={styles.qtyInput}
              value={String(it.quantity)}
              onChangeText={(v) => update(it.size, v.replace(/[^0-9]/g, ""))}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.textFaint}
              selectTextOnFocus
            />
            <TouchableOpacity style={styles.stepBtn} onPress={() => step(it, 1)}>
              <Ionicons name="add" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => remove(it.size)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={18} color={colors.danger} />
          </TouchableOpacity>
        </View>
      ))}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{totalLabel}</Text>
        <Text style={styles.totalValue}>{sumQty(items)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 10,
  },
  title: { color: colors.textMuted, fontSize: 11, fontWeight: "800", marginBottom: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  size: { flex: 1, color: colors.text, fontSize: 13, fontWeight: "700" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  qtyInput: {
    width: 56,
    height: 34,
    textAlign: "center",
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.bg,
    paddingVertical: 0,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 6,
    paddingTop: 8,
  },
  totalLabel: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  totalValue: { color: colors.primaryDark, fontSize: 14, fontWeight: "800" },
});
