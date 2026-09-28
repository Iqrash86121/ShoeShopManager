import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import SelectField from "../components/SelectField";
import { useAlert } from "../context/AlertContext";
import { useCustomers } from "../hooks/useCustomers";
import { useProducts } from "../hooks/useProducts";
import { useCreateSale } from "../hooks/useSales";
import { getErrorMessage, money } from "../utils/format";

const emptyItem = () => ({ product: "", quantity: "1", salePrice: "" });

// Profit per line = (sale price - product cost price from the latest vendor bill) x quantity.
export default function AddSaleScreen({ navigation }) {
  const alert = useAlert();
  const { data: customers = [] } = useCustomers();
  const { data: products = [] } = useProducts();
  const createSale = useCreateSale();

  const [customer, setCustomer] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [items, setItems] = useState([emptyItem()]);

  const getProduct = (id) => products.find((p) => p._id === id);

  const updateItem = (index, field, value) =>
    setItems((list) =>
      list.map((it, i) => {
        if (i !== index) return it;
        const next = { ...it, [field]: value };
        // Pre-fill the sale price from the product's default selling price.
        if (field === "product" && !it.salePrice) {
          const p = getProduct(value);
          if (p?.sellingPrice > 0) next.salePrice = String(p.sellingPrice);
        }
        return next;
      })
    );
  const addRow = () => setItems((list) => [...list, emptyItem()]);
  const removeRow = (index) => setItems((list) => list.filter((_, i) => i !== index));

  const lineProfit = (it) => {
    const p = getProduct(it.product);
    if (!p) return 0;
    return ((Number(it.salePrice) || 0) - p.currentPurchasePrice) * (Number(it.quantity) || 0);
  };

  const { total, profit } = useMemo(() => {
    let t = 0;
    let pr = 0;
    items.forEach((it) => {
      t += (Number(it.quantity) || 0) * (Number(it.salePrice) || 0);
      pr += lineProfit(it);
    });
    return { total: t, profit: pr };
  }, [items, products]);

  const submit = () => {
    createSale.mutate(
      {
        customer: customer || undefined,
        customerName: customer ? undefined : customerName.trim() || "Walk-in Customer",
        items: items.map((it) => ({ product: it.product, quantity: Number(it.quantity), salePrice: Number(it.salePrice) })),
      },
      {
        onSuccess: () =>
          alert.success(
            "Sale recorded",
            `Total ${money(total)}. ${profit >= 0 ? "Profit" : "Loss"} ${money(Math.abs(profit))}.`,
            () => navigation.goBack()
          ),
        onError: (err) => alert.error("Could not save sale", getErrorMessage(err)),
      }
    );
  };

  const handleSave = () => {
    if (!products.length) return alert.info("Add a product first", "You need at least one product before recording a sale.");

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const qty = Number(it.quantity);
      const price = Number(it.salePrice);
      const p = getProduct(it.product);
      if (!p) return alert.warning("Product required", `Choose a product for item ${i + 1}.`);
      if (!Number.isInteger(qty) || qty < 1) return alert.warning("Invalid quantity", `Item ${i + 1} needs a whole-number quantity of at least 1.`);
      if (qty > p.stockQuantity) return alert.warning("Not enough stock", `Only ${p.stockQuantity} of "${p.name}" in stock, but you entered ${qty}.`);
      if (it.salePrice === "" || isNaN(price) || price < 0) return alert.warning("Sale price required", `Enter the sale price per unit for item ${i + 1}.`);
    }

    const missingCost = items.map((it) => getProduct(it.product)).filter((p) => p && !p.currentPurchasePrice);
    if (missingCost.length) {
      return alert.confirm({
        title: "Cost price missing",
        message: `"${missingCost[0].name}" has no purchase price yet, so its profit will be counted as the full sale price. Record a vendor bill first for accurate profit.`,
        confirmText: "Save anyway",
        onConfirm: submit,
      });
    }
    submit();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <SelectField
        label="Customer (optional)"
        items={customers}
        selectedId={customer}
        onSelect={setCustomer}
        placeholder="Choose a saved customer"
        allowClear
        emptyText="No saved customers yet."
      />
      {!customer && (
        <InputField label="Or walk-in customer name" value={customerName} onChangeText={setCustomerName} placeholder="Walk-in Customer" />
      )}

      <Text style={styles.sectionTitle}>Items</Text>
      {items.map((item, index) => {
        const p = getProduct(item.product);
        const lp = lineProfit(item);
        return (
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
              subtitleFn={(x) => `Stock ${x.stockQuantity}  •  Cost ${money(x.currentPurchasePrice)}`}
              emptyText="No products yet."
            />
            {p ? (
              <Text style={styles.costHint}>
                In stock: {p.stockQuantity}   •   Cost price: {money(p.currentPurchasePrice)}
              </Text>
            ) : null}
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <InputField label="Quantity" value={item.quantity} onChangeText={(v) => updateItem(index, "quantity", v)} keyboardType="numeric" />
              </View>
              <View style={{ flex: 1 }}>
                <InputField label="Sale price per unit" value={item.salePrice} onChangeText={(v) => updateItem(index, "salePrice", v)} keyboardType="numeric" />
              </View>
            </View>
            {p && item.salePrice !== "" ? (
              <View style={[styles.chip, { backgroundColor: lp >= 0 ? colors.successSoft : colors.dangerSoft }]}>
                <Text style={{ color: lp >= 0 ? colors.success : colors.danger, fontSize: 12, fontWeight: "700" }}>
                  {lp >= 0 ? "Profit" : "Loss"} on this item: {money(Math.abs(lp))}
                </Text>
              </View>
            ) : null}
          </View>
        );
      })}

      <TouchableOpacity style={styles.addItemBtn} onPress={addRow}>
        <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
        <Text style={styles.addItemText}>Add another item</Text>
      </TouchableOpacity>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Total amount</Text>
          <Text style={styles.summaryValue}>{money(total)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>{profit >= 0 ? "Estimated profit" : "Estimated loss"}</Text>
          <Text style={[styles.summaryValue, { color: profit >= 0 ? colors.success : colors.danger }]}>{money(Math.abs(profit))}</Text>
        </View>
      </View>

      <PrimaryButton title="Save Sale" icon="checkmark" onPress={handleSave} loading={createSale.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginTop: 4, marginBottom: 10 },
  itemBox: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  itemLabel: { color: colors.textFaint, fontWeight: "800", fontSize: 11, letterSpacing: 1 },
  costHint: { color: colors.warning, fontSize: 12, fontWeight: "600", marginTop: -6, marginBottom: 12 },
  row: { flexDirection: "row", gap: 12 },
  chip: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  addItemBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 18, alignSelf: "flex-start" },
  addItemText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  summary: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 16, gap: 10, borderWidth: 1, borderColor: colors.border },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  summaryLabel: { color: colors.textMuted, fontWeight: "600" },
  summaryValue: { color: colors.text, fontWeight: "800", fontSize: 17 },
});
