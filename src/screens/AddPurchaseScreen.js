import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import SelectField from "../components/SelectField";
import { useAlert } from "../context/AlertContext";
import { useCreatePurchase } from "../hooks/usePurchases";
import { useProducts } from "../hooks/useProducts";
import { useVendors } from "../hooks/useVendors";
import { getErrorMessage, money } from "../utils/format";

const emptyItem = () => ({ product: "", quantity: "1", purchasePrice: "" });

// Records a vendor bill. Saving updates each product's cost price and stock,
// and the vendor's totals, so later sales calculate profit from this bill.
export default function AddPurchaseScreen({ navigation }) {
  const alert = useAlert();
  const { data: vendors = [] } = useVendors();
  const { data: products = [] } = useProducts();
  const createPurchase = useCreatePurchase();

  const [vendor, setVendor] = useState("");
  const [billNumber, setBillNumber] = useState("");
  const [items, setItems] = useState([emptyItem()]);

  const updateItem = (index, field, value) =>
    setItems((list) => list.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  const addRow = () => setItems((list) => [...list, emptyItem()]);
  const removeRow = (index) => setItems((list) => list.filter((_, i) => i !== index));

  const lineTotal = (it) => (Number(it.quantity) || 0) * (Number(it.purchasePrice) || 0);
  const total = items.reduce((sum, it) => sum + lineTotal(it), 0);

  const handleSave = () => {
    if (!vendors.length) return alert.info("Add a vendor first", "You need at least one vendor before recording a purchase. Go to More → Vendors.");
    if (!products.length) return alert.info("Add a product first", "You need at least one product before recording a purchase. Go to the Products tab.");
    if (!vendor) return alert.warning("Vendor required", "Please choose the vendor for this bill.");

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const qty = Number(it.quantity);
      const price = Number(it.purchasePrice);
      if (!it.product) return alert.warning("Product required", `Choose a product for item ${i + 1}.`);
      if (!Number.isInteger(qty) || qty < 1) return alert.warning("Invalid quantity", `Item ${i + 1} needs a whole-number quantity of at least 1.`);
      if (it.purchasePrice === "" || isNaN(price) || price < 0) return alert.warning("Purchase price required", `Enter the bill price per unit for item ${i + 1}.`);
    }

    createPurchase.mutate(
      {
        vendor,
        billNumber: billNumber.trim(),
        items: items.map((it) => ({ product: it.product, quantity: Number(it.quantity), purchasePrice: Number(it.purchasePrice) })),
      },
      {
        onSuccess: () =>
          alert.success("Purchase saved", `Bill total ${money(total)}. Stock and cost prices have been updated.`, () => navigation.goBack()),
        onError: (err) => alert.error("Could not save purchase", getErrorMessage(err)),
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <SelectField label="Vendor *" items={vendors} selectedId={vendor} onSelect={setVendor} placeholder="Choose a vendor" emptyText="No vendors yet. Add one from More → Vendors." />
      <InputField label="Bill number" value={billNumber} onChangeText={setBillNumber} placeholder="Optional" />

      <Text style={styles.sectionTitle}>Items</Text>
      {items.map((item, index) => (
        <View key={index} style={styles.itemBox}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemLabel}>ITEM {index + 1}</Text>
            {items.length > 1 && (
              <TouchableOpacity onPress={() => removeRow(index)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            )}
          </View>
          <SelectField
            items={products}
            selectedId={item.product}
            onSelect={(val) => updateItem(index, "product", val)}
            placeholder="Choose a product"
            subtitleFn={(p) => `Stock ${p.stockQuantity}  •  Last cost ${money(p.currentPurchasePrice)}`}
            emptyText="No products yet. Add one from the Products tab."
          />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <InputField label="Quantity" value={item.quantity} onChangeText={(v) => updateItem(index, "quantity", v)} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <InputField label="Price per unit" value={item.purchasePrice} onChangeText={(v) => updateItem(index, "purchasePrice", v)} placeholder="From bill" keyboardType="numeric" />
            </View>
          </View>
          <Text style={styles.lineTotal}>Line total: {money(lineTotal(item))}</Text>
        </View>
      ))}

      <TouchableOpacity style={styles.addItemBtn} onPress={addRow}>
        <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
        <Text style={styles.addItemText}>Add another item</Text>
      </TouchableOpacity>

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Bill total</Text>
        <Text style={styles.totalValue}>{money(total)}</Text>
      </View>

      <PrimaryButton title="Save Purchase" icon="checkmark" onPress={handleSave} loading={createPurchase.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginTop: 4, marginBottom: 10 },
  itemBox: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  itemLabel: { color: colors.textFaint, fontWeight: "800", fontSize: 11, letterSpacing: 1 },
  row: { flexDirection: "row", gap: 12 },
  lineTotal: { color: colors.textMuted, fontSize: 12, fontWeight: "600", textAlign: "right" },
  addItemBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 18, alignSelf: "flex-start" },
  addItemText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  totalBox: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.primarySoft, padding: 16, borderRadius: 14, marginBottom: 16 },
  totalLabel: { color: colors.primaryDark, fontWeight: "700" },
  totalValue: { color: colors.primaryDark, fontWeight: "800", fontSize: 18 },
});
