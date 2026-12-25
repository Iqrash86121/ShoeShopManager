import React, { useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import colors from "../theme/colors";
import ProductForm from "../components/ProductForm";
import SelectField from "../components/SelectField";
import { useAlert } from "../context/AlertContext";
import { useCreateProduct, useProducts } from "../hooks/useProducts";
import { getErrorMessage, money } from "../utils/format";
import { getColorHex } from "../constants/shoeOptions";

/**
 * "Add item" for a purchase bill. It is the normal product screen:
 *  - leave the product empty and fill the form  -> a new product is created and added to the bill
 *  - pick an existing product                    -> its details are filled in, only the quantities / prices are for this bill
 *  - "same style, different price" switch        -> the existing product is copied as a NEW product
 * Params: { index (null = new line), item (the line being edited) }
 */
export default function PurchaseItemScreen({ navigation, route }) {
  const alert = useAlert();
  const { data: products = [] } = useProducts();
  const createProduct = useCreateProduct();
  const index = route.params?.index ?? null;
  const editingItem = route.params?.item || null;

  const [selectedId, setSelectedId] = useState(editingItem?.product || "");
  const [asNew, setAsNew] = useState(false);
  const base = products.find((p) => p._id === selectedId);

  // What the form starts with.
  const initialProduct = (() => {
    if (!base) return undefined;
    // Stock fields are blank: the quantities typed here are the pairs bought on this bill.
    const blank = { ...base, sizeStock: [], variants: [], stockQuantity: 0 };
    if (asNew) return { ...blank, _id: undefined, sku: undefined };
    if (editingItem && editingItem.product === selectedId) {
      const hasVariants = editingItem.variants.length > 0;
      return {
        ...blank,
        colors: editingItem.colors.map((c) => c.name),
        colorImages: editingItem.colors.filter((c) => c.image).map((c) => ({ color: c.name, image: c.image })),
        sizes: editingItem.sizes.map((r) => r.size),
        sizeStock: hasVariants ? [] : editingItem.sizes.map((r) => ({ size: r.size, quantity: Number(r.quantity) || 0 })),
        variants: editingItem.variants.map((v) => ({ color: v.color, size: v.size, quantity: Number(v.quantity) || 0, sold: 0 })),
        stockQuantity: Number(editingItem.quantity) || 0,
        currentPurchasePrice: Number(editingItem.purchasePrice) || 0,
        sellingPrice: Number(editingItem.salePrice) || base.sellingPrice,
      };
    }
    return blank;
  })();

  const toBillItem = (productId, payload, stock) => {
    const colorMode = stock.variants.length > 0;
    const colorPhoto = (name) => payload.colorImages.find((ci) => ci.color === name)?.image || "";
    const used = payload.colorImages.map((ci) => ci.image);
    return {
      product: productId,
      quantity: String(stock.stockQuantity || 1),
      purchasePrice: String(payload.currentPurchasePrice ?? ""),
      salePrice: payload.sellingPrice > 0 ? String(payload.sellingPrice) : "",
      gender: payload.gender,
      sizes: colorMode
        ? payload.sizes.map((s) => ({ size: s, quantity: "" }))
        : stock.sizeStock.map((r) => ({ size: r.size, quantity: String(r.quantity) })),
      colors: payload.colors.map((name) => ({ name, hex: getColorHex(name), image: colorPhoto(name) })),
      variants: stock.variants.map((v) => ({ color: v.color, size: v.size || "", quantity: String(v.quantity), sold: 0 })),
      otherImages: (payload.images || []).filter((u) => !used.includes(u)),
    };
  };

  const finish = (item) => {
    navigation.navigate({ name: "AddPurchase", params: { billItem: { index, item } }, merge: true });
  };

  const handleSubmit = (payload, stock) => {
    if (selectedId && !asNew) return finish(toBillItem(selectedId, payload, stock));
    // New product (or a copy of an existing one): create it with 0 stock; the bill adds the stock.
    createProduct.mutate(payload, {
      onSuccess: (data) => {
        const rec = data?.product || data?.data || data;
        if (!rec?._id) return alert.error("Product saved", "Could not read the new product. Please select it from the list.");
        finish(toBillItem(String(rec._id), payload, stock));
      },
      onError: (err) => alert.error("Could Not Save Product", getErrorMessage(err)),
    });
  };

  const header = (
    <View>
      <SelectField
        label="Product on this bill"
        items={products}
        selectedId={selectedId}
        onSelect={(id) => {
          setSelectedId(id);
          setAsNew(false);
        }}
        allowClear
        placeholder="New product (fill the form below) or choose an existing one"
        subtitleFn={(x) => `Stock ${x.stockQuantity}  •  Cost ${money(x.currentPurchasePrice)}  •  Sale ${money(x.sellingPrice)}`}
        emptyText="No products yet. Fill the form below."
      />
      {base ? (
        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchTitle}>Same style, different price?</Text>
            <Text style={styles.switchSub}>Turn on to save this as a separate new product with its own prices.</Text>
          </View>
          <Switch value={asNew} onValueChange={setAsNew} trackColor={{ true: colors.primary }} />
        </View>
      ) : null}
    </View>
  );

  return (
    <ProductForm
      key={`${selectedId}-${asNew}-${!!base}`}
      initialProduct={initialProduct}
      existingProduct={!!base && !asNew}
      stockToBill
      header={header}
      submitTitle={editingItem ? "Update Item" : "Add to Bill"}
      submitIcon="checkmark"
      loading={createProduct.isPending}
      onSubmit={handleSubmit}
    />
  );
}

const styles = StyleSheet.create({
  switchRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 12, marginBottom: 12 },
  switchTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  switchSub: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
});
