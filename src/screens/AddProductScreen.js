import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import { useAlert } from "../context/AlertContext";
import { useCreateProduct } from "../hooks/useProducts";
import { getErrorMessage } from "../utils/format";

export default function AddProductScreen({ navigation }) {
  const alert = useAlert();
  const createProduct = useCreateProduct();
  const [form, setForm] = useState({
    name: "",
    sku: "",
    category: "",
    size: "",
    color: "",
    sellingPrice: "",
    stockQuantity: "",
    lowStockThreshold: "3",
  });
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = () => {
    if (!form.name.trim()) return alert.warning("Product name required", "Please enter a name for this product.");

    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim() || undefined,
      category: form.category.trim() || undefined,
      size: form.size.trim() || undefined,
      color: form.color.trim() || undefined,
      sellingPrice: Number(form.sellingPrice) || 0,
      stockQuantity: Number(form.stockQuantity) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 3,
    };

    createProduct.mutate(payload, {
      onSuccess: () => alert.success("Product added", `${payload.name} is now in your inventory.`, () => navigation.goBack()),
      onError: (err) => alert.error("Could not save product", getErrorMessage(err)),
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <InputField label="Product name *" value={form.name} onChangeText={set("name")} placeholder="e.g. Nike Air Max 270" />
      <InputField label="Category" value={form.category} onChangeText={set("category")} placeholder="Sneakers, Formal, Sandals..." />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <InputField label="Size" value={form.size} onChangeText={set("size")} placeholder="e.g. 42" />
        </View>
        <View style={{ flex: 1 }}>
          <InputField label="Color" value={form.color} onChangeText={set("color")} placeholder="e.g. Black" />
        </View>
      </View>
      <InputField label="SKU / code" value={form.sku} onChangeText={set("sku")} placeholder="Optional" autoCapitalize="characters" />
      <InputField label="Selling price (Rs.)" value={form.sellingPrice} onChangeText={set("sellingPrice")} placeholder="Default sale price" keyboardType="numeric" />
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <InputField label="Opening stock" value={form.stockQuantity} onChangeText={set("stockQuantity")} placeholder="0" keyboardType="numeric" />
        </View>
        <View style={{ flex: 1 }}>
          <InputField label="Low stock alert at" value={form.lowStockThreshold} onChangeText={set("lowStockThreshold")} placeholder="3" keyboardType="numeric" />
        </View>
      </View>

      <View style={styles.note}>
        <Text style={styles.noteText}>
          The cost price is set automatically from your vendor bills. Add a purchase to record it.
        </Text>
      </View>

      <PrimaryButton title="Save Product" icon="checkmark" onPress={handleSave} loading={createProduct.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: "row", gap: 12 },
  note: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12, marginBottom: 18 },
  noteText: { color: colors.primaryDark, fontSize: 12, lineHeight: 18 },
});
