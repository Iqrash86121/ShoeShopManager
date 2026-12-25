import React from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import { sumQty } from "../constants/shoeOptions";

/**
 * Stock per color AND size.
 *   colors:   [{ name, hex }]
 *   sizes:    ["8 (42)", ...]   (empty = no sizes, one quantity per color)
 *   variants: [{ color, size, quantity, sold }]
 */
export default function VariantStockList({ colors: colorList, sizes, variants, onChange, title = "Stock per color & size" }) {
  if (!colorList.length) return null;
  const sizeKeys = sizes.length ? sizes : [""];

  const qtyOf = (color, size) => {
    const v = variants.find((x) => x.color === color && (x.size || "") === size);
    return v ? String(v.quantity) : "";
  };
  const soldOf = (color, size) => {
    const v = variants.find((x) => x.color === color && (x.size || "") === size);
    return v ? Number(v.sold) || 0 : 0;
  };

  const setQty = (color, size, quantity) => {
    const exists = variants.some((x) => x.color === color && (x.size || "") === size);
    onChange(
      exists
        ? variants.map((x) => (x.color === color && (x.size || "") === size ? { ...x, quantity } : x))
        : [...variants, { color, size, quantity, sold: 0 }]
    );
  };
  const step = (color, size, d) => setQty(color, size, String(Math.max(0, (Number(qtyOf(color, size)) || 0) + d)));

  const colorTotal = (color) => sumQty(variants.filter((v) => v.color === color));

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{title}</Text>
      {colorList.map((c) => (
        <View key={c.name} style={styles.colorBlock}>
          <View style={styles.colorHead}>
            <View style={[styles.dot, { backgroundColor: c.hex || "#ccc" }]} />
            <Text style={styles.colorName}>{c.name}</Text>
            <Text style={styles.colorTotal}>{colorTotal(c.name)} pcs</Text>
          </View>
          {sizeKeys.map((sz) => {
            const sold = soldOf(c.name, sz);
            return (
              <View key={sz || "_"} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.size} numberOfLines={1}>
                    {sz || "Quantity"}
                  </Text>
                  {sold > 0 ? <Text style={styles.sold}>{sold} sold</Text> : null}
                </View>
                <View style={styles.stepper}>
                  <TouchableOpacity style={styles.stepBtn} onPress={() => step(c.name, sz, -1)}>
                    <Ionicons name="remove" size={16} color={colors.primary} />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.qtyInput}
                    value={qtyOf(c.name, sz)}
                    onChangeText={(v) => setQty(c.name, sz, v.replace(/[^0-9]/g, ""))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={colors.textFaint}
                    selectTextOnFocus
                  />
                  <TouchableOpacity style={styles.stepBtn} onPress={() => step(c.name, sz, 1)}>
                    <Ionicons name="add" size={16} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total stock</Text>
        <Text style={styles.totalValue}>{sumQty(variants)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 10 },
  title: { color: colors.textMuted, fontSize: 11, fontWeight: "800", marginBottom: 6 },
  colorBlock: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, marginTop: 6 },
  colorHead: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1, borderColor: colors.border },
  colorName: { flex: 1, color: colors.text, fontSize: 13, fontWeight: "800" },
  colorTotal: { color: colors.primaryDark, fontSize: 12, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  size: { color: colors.text, fontSize: 13, fontWeight: "700" },
  sold: { color: colors.textMuted, fontSize: 10, fontWeight: "600" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, borderColor: colors.primary, alignItems: "center", justifyContent: "center", backgroundColor: colors.primarySoft },
  qtyInput: { width: 56, height: 34, textAlign: "center", color: colors.text, fontSize: 14, fontWeight: "700", borderWidth: 1, borderColor: colors.border, borderRadius: 8, backgroundColor: colors.bg, paddingVertical: 0 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: colors.border, marginTop: 8, paddingTop: 8 },
  totalLabel: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  totalValue: { color: colors.primaryDark, fontSize: 14, fontWeight: "800" },
});
