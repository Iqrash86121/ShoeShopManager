import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import SelectField from "../components/SelectField";
import { useAlert } from "../context/AlertContext";
import { useCreatePurchase, useScanBill } from "../hooks/usePurchases";
import { useUpdatePurchase } from "../hooks/useUpdatePurchase";
import { useProducts } from "../hooks/useProducts";
import { useCreateVendor, useVendors } from "../hooks/useVendors";
import { getErrorMessage, money } from "../utils/format";
import { getColorHex, isValidQty, sumQty } from "../constants/shoeOptions";

// A bill item (added on the "Add item" screen):
//   item.sizes    = [{ size, quantity }]               quantity bought per size (items without colors)
//   item.colors   = [{ name, hex, image }]             photo is locked to its color
//   item.variants = [{ color, size, quantity }]        quantity bought per color + size (items with colors)
//   item.otherImages = [url]                           photos that are not tied to a color
const emptyItem = () => ({
  product: "",
  quantity: "1",
  purchasePrice: "",
  salePrice: "",
  gender: "Men",
  sizes: [],
  colors: [],
  variants: [],
  otherImages: [],
});

const colorMode = (it) => it.colors.length > 0;
// Only the rows of colors/sizes that are still selected count.
const liveVariants = (it) =>
  it.variants.filter(
    (v) => it.colors.some((c) => c.name === v.color) && (it.sizes.length ? it.sizes.some((r) => r.size === v.size) : v.size === "")
  );
// With colors the line quantity is the sum of color/size quantities; with only sizes, the sum of sizes.
const itemQty = (it) =>
  colorMode(it) ? sumQty(liveVariants(it)) : it.sizes.length ? sumQty(it.sizes) : Number(it.quantity) || 0;
const lineTotal = (it) => itemQty(it) * (Number(it.purchasePrice) || 0);

// Rebuild a bill line for the form when a saved bill is opened for editing.
const itemFromPurchase = (line, products) => {
  const prod = products.find((x) => String(x._id) === String(line.product));
  const imgByColor = {};
  (prod?.colorImages || []).forEach((ci) => {
    imgByColor[String(ci.color).toLowerCase()] = ci.image;
  });
  const vrows = line.variants || [];
  const srows = line.sizeStock || [];
  const colorNames = [...new Set(vrows.map((v) => v.color))];
  const sizeNames = vrows.length ? [...new Set(vrows.map((v) => v.size).filter(Boolean))] : srows.map((r) => r.size);
  return {
    ...emptyItem(),
    product: String(line.product),
    quantity: String(line.quantity || "1"),
    purchasePrice: String(line.purchasePrice ?? ""),
    salePrice: prod?.sellingPrice > 0 ? String(prod.sellingPrice) : "",
    gender: prod?.gender || "Men",
    sizes: vrows.length ? sizeNames.map((s) => ({ size: s, quantity: "" })) : srows.map((r) => ({ size: r.size, quantity: String(r.quantity) })),
    colors: colorNames.map((n) => ({ name: n, hex: getColorHex(n), image: imgByColor[String(n).toLowerCase()] || "" })),
    variants: vrows.map((v) => ({ color: v.color, size: v.size || "", quantity: String(v.quantity), sold: 0 })),
  };
};

// Create-mutations may return the record in different shapes; fall back to a refetch + name match.
const pickCreatedId = (data, list, name) => {
  const rec = data?.vendor || data?.product || data?.data || data;
  if (rec?._id) return String(rec._id);
  const match = [...(list || [])].reverse().find((x) => x.name === name);
  return match ? String(match._id) : "";
};

export default function AddPurchaseScreen({ navigation, route }) {
  const alert = useAlert();
  const { data: vendors = [], refetch: refetchVendors } = useVendors();
  const { data: products = [], refetch: refetchProducts } = useProducts();
  const createPurchase = useCreatePurchase();
  const updatePurchase = useUpdatePurchase();
  const editing = route?.params?.purchase || null; // a saved bill opened for editing
  const saving = editing ? updatePurchase : createPurchase;
  const createVendor = useCreateVendor();
  const scanBill = useScanBill();

  const [vendor, setVendor] = useState(editing ? String(editing.vendor?._id || editing.vendor || "") : "");
  const [billNumber, setBillNumber] = useState(editing?.billNumber || "");
  const [billImageUrl, setBillImageUrl] = useState(editing?.billImageUrl || "");
  const [items, setItems] = useState(() => (editing ? editing.items.map((l) => itemFromPurchase(l, [])) : []));
  const [billPickerModal, setBillPickerModal] = useState(false);

  // quick-add vendor
  const [vendorModal, setVendorModal] = useState(false);
  const [nv, setNv] = useState({ name: "", phone: "", address: "" });
  const [nvError, setNvError] = useState("");

  const total = items.reduce((sum, it) => sum + lineTotal(it), 0);
  const productName = (id) => products.find((p) => String(p._id) === String(id))?.name || editing?.items?.find((l) => String(l.product) === String(id))?.productName || "Product";

  // The products list may load after the screen opens: fill the colors/photos/prices of the saved lines once it is here.
  const hydrated = useRef(false);
  useEffect(() => {
    if (!editing || hydrated.current || !products.length) return;
    hydrated.current = true;
    setItems(editing.items.map((l) => itemFromPurchase(l, products)));
  }, [products]);
  useEffect(() => {
    if (editing) navigation.setOptions({ title: "Edit Purchase" });
  }, []);

  // ---- items come back from the "Add item" screen ------------------------
  const billItem = route?.params?.billItem;
  useEffect(() => {
    if (!billItem) return;
    refetchProducts(); // a new product may have been created
    setItems((list) =>
      billItem.index === null || billItem.index === undefined || !list[billItem.index]
        ? [...list, billItem.item]
        : list.map((it, i) => (i === billItem.index ? billItem.item : it))
    );
    navigation.setParams({ billItem: undefined });
  }, [billItem]);

  const addItem = () => navigation.navigate("PurchaseItem", { index: null });
  const editItem = (index) => navigation.navigate("PurchaseItem", { index, item: items[index] });
  const removeItem = (index) => setItems((list) => list.filter((_, i) => i !== index));

  // ---- AI bill scanner ------------------------------------------------
  const handleBillImagePicked = async (response) => {
    setBillPickerModal(false);
    if (response.didCancel || response.errorCode) return;
    const asset = response.assets?.[0];
    if (!asset) return;

    scanBill.mutate(asset, {
      onSuccess: async (res) => {
        await Promise.all([refetchVendors(), refetchProducts()]);
        if (res.vendorId) setVendor(String(res.vendorId));
        if (res.billNumber) setBillNumber(String(res.billNumber));
        if (res.billImageUrl) setBillImageUrl(String(res.billImageUrl));
        if (res.items && res.items.length > 0) {
          setItems(
            res.items.map((it) => ({
              ...emptyItem(),
              product: it.product ? String(it.product) : "",
              quantity: String(it.quantity || "1"),
              purchasePrice: String(it.purchasePrice || "0"),
            }))
          );
        }
        alert.success("Bill Scanned", `Extracted ${res.items?.length || 0} items. Tap an item to add its colors, sizes and photos.`);
      },
      onError: (err) => alert.error("Scan Failed", getErrorMessage(err, "Could not extract bill data.")),
    });
  };

  const openBillCamera = () => launchCamera({ mediaType: "photo", quality: 0.8 }, handleBillImagePicked);
  const openBillGallery = () => launchImageLibrary({ mediaType: "photo", quality: 0.8 }, handleBillImagePicked);

  // ---- quick add vendor -----------------------------------------------
  const openVendorModal = () => {
    setNv({ name: "", phone: "", address: "" });
    setNvError("");
    setVendorModal(true);
  };

  const saveNewVendor = () => {
    const name = nv.name.trim();
    if (!name) return setNvError("Please enter the vendor's name.");
    setNvError("");
    createVendor.mutate(
      { name, phone: nv.phone.trim(), address: nv.address.trim(), notes: "" },
      {
        onSuccess: async (data) => {
          const fresh = (await refetchVendors())?.data || vendors;
          const id = pickCreatedId(data, fresh, name);
          if (id) setVendor(id);
          setVendorModal(false);
        },
        onError: (err) => setNvError(getErrorMessage(err, "Could not save vendor.")),
      }
    );
  };

  // ---- save purchase --------------------------------------------------
  const handleSave = () => {
    if (!vendors.length) return alert.info("Add a vendor first", "Tap '+ New Vendor' to add the supplier for this bill.");
    if (!vendor) return alert.warning("Vendor required", "Please choose the vendor for this bill.");
    if (!items.length) return alert.warning("No items", "Tap 'Add Item' to add the shoes you bought.");

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const qty = itemQty(it);
      const price = Number(it.purchasePrice);
      if (!it.product) return alert.warning("Product required", `Item ${i + 1} has no product. Tap it to choose one.`);
      if (colorMode(it) ? liveVariants(it).some((v) => !isValidQty(v.quantity)) : it.sizes.some((r) => !isValidQty(r.quantity)))
        return alert.warning("Invalid quantity", `Item ${i + 1}: each quantity must be a whole number.`);
      if (!Number.isInteger(qty) || qty < 1) return alert.warning("Invalid quantity", `Item ${i + 1}: enter how many pairs you bought.`);
      if (it.purchasePrice === "" || isNaN(price) || price < 0)
        return alert.warning("Purchase price required", `Enter the purchase price for item ${i + 1}.`);
    }

    const body = {
      vendor,
      billNumber: billNumber.trim(),
      billImageUrl,
      items: items.map((it) => {
        const colorImages = it.colors.filter((c) => c.image).map((c) => ({ color: c.name, image: c.image }));
        return {
          product: it.product,
          quantity: itemQty(it),
          purchasePrice: Number(it.purchasePrice),
          salePrice: Number(it.salePrice) > 0 ? Number(it.salePrice) : undefined,
          sizes: it.sizes.map((r) => r.size),
          sizeStock: colorMode(it) ? [] : it.sizes.map((r) => ({ size: r.size, quantity: Number(r.quantity) || 0 })),
          variants: colorMode(it)
            ? liveVariants(it)
                .map((v) => ({ color: v.color, size: v.size, quantity: Number(v.quantity) || 0 }))
                .filter((v) => v.quantity > 0)
            : [],
          images: it.otherImages,
          colors: it.colors.map((c) => c.name),
          colorImages,
          imageUrl: colorImages[0]?.image || undefined, // kept for older backend versions
        };
      }),
    };

    const done = (title, message) => alert.success(title, message, () => (editing ? navigation.navigate("PurchasesList") : navigation.goBack()));
    const handlers = {
      onSuccess: () =>
        editing
          ? done("Bill updated", `Bill total ${money(total)}. Stock and prices have been adjusted.`)
          : done("Purchase saved", `Bill total ${money(total)}. Stock, photos, colors, and sizes have been updated.`),
      onError: (err) => alert.error(editing ? "Could not update bill" : "Could not save purchase", getErrorMessage(err)),
    };
    if (editing) updatePurchase.mutate({ id: editing._id, ...body }, handlers);
    else createPurchase.mutate(body, handlers);
  };

  // ---- render ---------------------------------------------------------
  const breakdown = (it) =>
    colorMode(it)
      ? liveVariants(it)
          .filter((v) => Number(v.quantity) > 0)
          .map((v) => `${v.color}${v.size ? ` ${v.size}` : ""}: ${v.quantity}`)
          .join("  •  ")
      : it.sizes
          .filter((r) => Number(r.quantity) > 0)
          .map((r) => `${r.size}: ${r.quantity}`)
          .join("  •  ");

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
      {/* AI Bill Scanner */}
      <TouchableOpacity style={styles.scanBanner} activeOpacity={0.85} onPress={() => setBillPickerModal(true)} disabled={scanBill.isPending}>
        <View style={styles.scanIconWrap}>
          {scanBill.isPending ? (
            <ActivityIndicator size="small" color={colors.primaryDark} />
          ) : (
            <Ionicons name="sparkles" size={18} color={colors.primaryDark} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.scanTitle}>{scanBill.isPending ? "AI is reading your bill..." : "Auto-fill with AI Scanner"}</Text>
          <Text style={styles.scanSub}>Take a photo of the bill to fill items automatically</Text>
        </View>
        <Ionicons name="camera-outline" size={18} color={colors.primaryDark} />
      </TouchableOpacity>

      {/* Bill picker */}
      <Modal visible={billPickerModal} transparent animationType="fade" onRequestClose={() => setBillPickerModal(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setBillPickerModal(false)}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerSheetTitle}>Upload Bill Image</Text>
            <TouchableOpacity style={styles.pickerBtn} onPress={openBillCamera}>
              <Ionicons name="camera-outline" size={20} color={colors.primary} />
              <Text style={styles.pickerBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerBtn} onPress={openBillGallery}>
              <Ionicons name="images-outline" size={20} color={colors.primary} />
              <Text style={styles.pickerBtnText}>Choose from Gallery</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* New vendor */}
      <Modal visible={vendorModal} transparent animationType="slide" onRequestClose={() => setVendorModal(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setVendorModal(false)} />
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={styles.formSheet}>
              <View style={styles.sheetHandle} />
              <Text style={styles.pickerSheetTitle}>New Vendor</Text>
              <Text style={styles.pickerSheetSub}>It will be selected on this bill automatically.</Text>
              <ScrollView keyboardShouldPersistTaps="handled">
                <InputField label="Vendor name *" icon="briefcase-outline" value={nv.name} onChangeText={(v) => setNv((s) => ({ ...s, name: v }))} placeholder="e.g. Al-Rehman Shoes Supplier" />
                <InputField label="Phone" icon="call-outline" value={nv.phone} onChangeText={(v) => setNv((s) => ({ ...s, phone: v }))} placeholder="03xx-xxxxxxx" keyboardType="phone-pad" />
                <InputField label="Address" icon="location-outline" value={nv.address} onChangeText={(v) => setNv((s) => ({ ...s, address: v }))} placeholder="Optional" />
                {nvError ? <Text style={styles.errorText}>{nvError}</Text> : null}
                <PrimaryButton title="Save Vendor" icon="checkmark" onPress={saveNewVendor} loading={createVendor.isPending} />
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Vendor */}
      <SelectField
        label="Vendor *"
        items={vendors}
        selectedId={vendor}
        onSelect={setVendor}
        placeholder="Choose a vendor"
        emptyText="No vendors yet. Tap '+ New Vendor' below."
      />
      <TouchableOpacity style={styles.newLink} onPress={openVendorModal}>
        <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
        <Text style={styles.newLinkText}>New Vendor</Text>
      </TouchableOpacity>

      <InputField label="Bill number" value={billNumber} onChangeText={setBillNumber} placeholder="Optional" />

      <Text style={styles.sectionTitle}>Items ({items.length})</Text>
      {items.map((item, index) => {
        const thumb = item.colors.find((c) => c.image)?.image || item.otherImages[0];
        const detail = breakdown(item);
        return (
          <TouchableOpacity key={index} style={styles.itemCard} activeOpacity={0.85} onPress={() => editItem(index)}>
            {thumb ? (
              <Image source={{ uri: thumb }} style={styles.itemThumb} resizeMode="contain" />
            ) : (
              <View style={[styles.itemThumb, styles.itemThumbEmpty]}>
                <Ionicons name="footsteps-outline" size={20} color={colors.textFaint} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.itemName} numberOfLines={1}>
                {productName(item.product)}
              </Text>
              {detail ? (
                <Text style={styles.itemDetail} numberOfLines={2}>
                  {detail}
                </Text>
              ) : null}
              <Text style={styles.itemPrice}>
                {itemQty(item)} × {money(Number(item.purchasePrice) || 0)}
                {Number(item.salePrice) > 0 ? `   •   Sale ${money(Number(item.salePrice))}` : ""}
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 8 }}>
              <Text style={styles.itemTotal}>{money(lineTotal(item))}</Text>
              <TouchableOpacity onPress={() => removeItem(index)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.addItemBtn} onPress={addItem}>
        <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
        <Text style={styles.addItemText}>Add Item</Text>
      </TouchableOpacity>

      <View style={styles.totalBox}>
        <Text style={styles.totalLabel}>Bill total</Text>
        <Text style={styles.totalValue}>{money(total)}</Text>
      </View>

      <PrimaryButton title={editing ? "Save Changes" : "Save Purchase"} icon="checkmark" onPress={handleSave} loading={saving.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scanBanner: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, padding: 10, marginBottom: 12, gap: 10 },
  scanIconWrap: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  scanTitle: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  scanSub: { color: colors.primaryDark, fontSize: 10, opacity: 0.85, marginTop: 1 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  pickerSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, gap: 10 },
  formSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 24, maxHeight: "85%" },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginBottom: 10 },
  pickerSheetTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  pickerSheetSub: { fontSize: 11, color: colors.textMuted, marginTop: 1, marginBottom: 10 },
  pickerBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.bg, gap: 10 },
  pickerBtnText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  errorText: { color: colors.danger, fontSize: 12, fontWeight: "600", marginBottom: 10 },
  newLink: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-end", marginTop: -6, marginBottom: 10 },
  newLinkText: { color: colors.primary, fontWeight: "800", fontSize: 12 },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: "800", marginTop: 2, marginBottom: 8 },
  itemCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: 14, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  itemThumb: { width: 52, height: 52, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border },
  itemThumbEmpty: { alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  itemName: { color: colors.text, fontSize: 14, fontWeight: "800" },
  itemDetail: { color: colors.textMuted, fontSize: 11, fontWeight: "600", marginTop: 2 },
  itemPrice: { color: colors.textMuted, fontSize: 11, fontWeight: "700", marginTop: 3 },
  itemTotal: { color: colors.primaryDark, fontSize: 14, fontWeight: "800" },
  addItemBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5, borderColor: colors.primary, borderStyle: "dashed", borderRadius: 12, paddingVertical: 13, marginBottom: 14, backgroundColor: colors.primarySoft },
  addItemText: { color: colors.primaryDark, fontWeight: "800", fontSize: 14 },
  totalBox: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.primarySoft, padding: 14, borderRadius: 12, marginBottom: 14 },
  totalLabel: { color: colors.primaryDark, fontWeight: "700" },
  totalValue: { color: colors.primaryDark, fontWeight: "800", fontSize: 16 },
});
