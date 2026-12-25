import React, { useState } from "react";
import { ActivityIndicator, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import colors from "../theme/colors";
import InputField from "./InputField";
import PrimaryButton from "./PrimaryButton";
import SizeStockList from "./SizeStockList";
import ColorPhotoList from "./ColorPhotoList";
import VariantStockList from "./VariantStockList";
import { useAlert } from "../context/AlertContext";
import apiClient from "../api/client";
import { getErrorMessage } from "../utils/format";
import {
  EXTENDED_PALETTE,
  GENDERS,
  GENDER_SIZES,
  TOP_5_COLORS,
  aggregateSizes,
  autoProductName,
  getCategories,
  getColorHex,
  isValidQty,
  sumQty,
} from "../constants/shoeOptions";

const NEW_PHOTO = "__new__"; // photo added with the general "Add Photo" button

/**
 * Shared form for AddProductScreen and EditProductScreen.
 *  - every selected color carries its own photo (colorImages)
 *  - every selected size carries its own stock (sizeStock); stockQuantity = sum of sizes
 * onSubmit(payload) is called with the cleaned payload.
 */
// stockToBill: used when the product is created from a purchase bill. The stock is entered here as usual,
// but the product is saved with 0 stock and the quantities go back to the bill (the bill adds the stock).
export default function ProductForm({ initialProduct, submitTitle, submitIcon = "checkmark", loading, onSubmit, stockToBill = false, existingProduct = false, header = null }) {
  const alert = useAlert();
  const product = initialProduct;

  // ---- initial values -------------------------------------------------
  const imageByColor = {};
  (product?.colorImages || []).forEach((ci) => {
    imageByColor[String(ci.color).toLowerCase()] = ci.image;
  });
  const initialColorNames = product?.colors?.length ? product.colors : product?.color ? [product.color] : [];

  const initialSizeRows = () => {
    if (product?.sizeStock?.length) {
      return product.sizeStock.map((s) => ({ size: s.size, quantity: String(s.quantity ?? "") }));
    }
    const list = product?.sizes?.length ? product.sizes : product?.size ? [product.size] : [];
    return list.map((s) => ({ size: s, quantity: "" }));
  };

  // Old product that has sizes but no per-size stock yet.
  const legacyStock =
    !!product && (product.sizes?.length || product.size) && !product.sizeStock?.length && (product.stockQuantity || 0) > 0;

  const [selectedGender, setSelectedGender] = useState(product?.gender || "Men");
  const [selectedCategory, setSelectedCategory] = useState(product?.category || "Casual");
  const [sizeRows, setSizeRows] = useState(initialSizeRows);
  const [selectedColorObjs, setSelectedColorObjs] = useState(() =>
    initialColorNames.map((n) => ({ name: n, hex: getColorHex(n), image: imageByColor[String(n).toLowerCase()] || "" }))
  );
  // Photos that existed before colors were linked to photos.
  const [legacyImages, setLegacyImages] = useState(() => {
    const used = Object.values(imageByColor);
    return (product?.images || []).filter((u) => !used.includes(u));
  });
  // Stock per color + size
  const [variants, setVariants] = useState(() =>
    (product?.variants || []).map((v) => ({ color: v.color, size: v.size || "", quantity: String(v.quantity ?? ""), sold: v.sold || 0 }))
  );
  const [assignUrl, setAssignUrl] = useState(null); // freshly uploaded photo waiting for a color
  const [customSize, setCustomSize] = useState("");
  const [photoTarget, setPhotoTarget] = useState(null); // color name waiting for camera/gallery choice
  const [uploadingColor, setUploadingColor] = useState(null);
  const [paletteModal, setPaletteModal] = useState(false);

  const [form, setForm] = useState({
    name: product?.name || "",
    sku: product?.sku || "",
    purchasePrice: product && product.currentPurchasePrice ? String(product.currentPurchasePrice) : "",
    sellingPrice: product ? String(product.sellingPrice ?? "") : "",
    stockQuantity: product ? String(product.stockQuantity ?? "") : "",
    lowStockThreshold: String(product?.lowStockThreshold ?? "3"),
  });
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  // ---- sizes ----------------------------------------------------------
  const handleGenderChange = (genderId) => {
    setSelectedGender(genderId);
    setSizeRows([]);
    setVariants([]);
    if (!getCategories(genderId).includes(selectedCategory)) setSelectedCategory("Casual");
  };

  const toggleSize = (szVal) => {
    if (sizeRows.some((r) => r.size === szVal)) setVariants((v) => v.filter((x) => x.size !== szVal));
    setSizeRows((prev) =>
      prev.some((r) => r.size === szVal) ? prev.filter((r) => r.size !== szVal) : [...prev, { size: szVal, quantity: "" }]
    );
  };

  const handleAddCustomSize = () => {
    const trimmed = customSize.trim();
    if (!trimmed) return;
    setSizeRows((prev) => (prev.some((r) => r.size === trimmed) ? prev : [...prev, { size: trimmed, quantity: "" }]));
    setCustomSize("");
  };

  // ---- colors + photos ------------------------------------------------
  const toggleColorObj = (c) => {
    if (selectedColorObjs.some((x) => x.name.toLowerCase() === c.name.toLowerCase())) {
      setVariants((v) => v.filter((x) => x.color.toLowerCase() !== c.name.toLowerCase()));
    }
    setSelectedColorObjs((prev) => {
      const exists = prev.some((x) => x.name.toLowerCase() === c.name.toLowerCase());
      return exists
        ? prev.filter((x) => x.name.toLowerCase() !== c.name.toLowerCase())
        : [...prev, { name: c.name, hex: c.hex, image: "" }];
    });
  };

  const removeColor = (name) => {
    setVariants((v) => v.filter((x) => x.color !== name));
    setSelectedColorObjs((prev) => prev.filter((c) => c.name !== name));
  };
  const setColorImage = (name, image) =>
    setSelectedColorObjs((prev) => prev.map((c) => (c.name === name ? { ...c, image } : c)));

  const handleImagePicked = async (target, response) => {
    setPhotoTarget(null);
    if (!target || response.didCancel || response.errorCode) return;
    const asset = response.assets?.[0];
    if (!asset) return;

    const formData = new FormData();
    formData.append("shoeImage", {
      uri: asset.uri,
      name: asset.fileName || "shoe.jpg",
      type: asset.type || "image/jpeg",
    });

    try {
      setUploadingColor(target);
      const res = await apiClient.post("/products/upload-studio-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data?.imageUrl) {
        if (target === NEW_PHOTO) {
          if (selectedColorObjs.length) setAssignUrl(res.data.imageUrl);
          else setLegacyImages((l) => [...l, res.data.imageUrl]);
        } else {
          setColorImage(target, res.data.imageUrl);
          alert.success("AI Studio Ready", `${target} photo enhanced with luxury studio background.`);
        }
      }
    } catch (err) {
      alert.error("Upload Failed", getErrorMessage(err, "Could not upload image."));
    } finally {
      setUploadingColor(null);
    }
  };

  const openCamera = () => {
    const target = photoTarget;
    launchCamera({ mediaType: "photo", quality: 0.8 }, (r) => handleImagePicked(target, r));
  };
  const openGallery = () => {
    const target = photoTarget;
    launchImageLibrary({ mediaType: "photo", quality: 0.8 }, (r) => handleImagePicked(target, r));
  };

  // ---- submit ---------------------------------------------------------
  const handleSubmit = () => {
    const colorMode = selectedColorObjs.length > 0;
    const sizeNames = sizeRows.map((r) => r.size);
    // Only keep stock rows for colors/sizes that are still selected
    const liveVariants = variants.filter(
      (v) => selectedColorObjs.some((c) => c.name === v.color) && (sizeNames.length ? sizeNames.includes(v.size) : v.size === "")
    );
    if (colorMode ? liveVariants.some((v) => !isValidQty(v.quantity)) : sizeRows.some((r) => !isValidQty(r.quantity))) {
      return alert.warning("Invalid stock", "Stock must be a whole number.");
    }
    const sizeTotal = colorMode ? sumQty(liveVariants) : sumQty(sizeRows);
    if (stockToBill) {
      const qty = colorMode || sizeRows.length ? sizeTotal : Number(form.stockQuantity) || 0;
      if (qty < 1) return alert.warning("Quantity needed", "Enter how many pairs you bought (per color / size).");
      if (form.purchasePrice === "") return alert.warning("Purchase price needed", "Enter the purchase price from the bill.");
    }
    if (!stockToBill && colorMode && !(product?.variants || []).length && (product?.stockQuantity || 0) > 0 && sizeTotal === 0) {
      return alert.warning(
        "Enter color-wise stock",
        `This product had ${product.stockQuantity} pairs in total. Please enter how many pairs you have in each color${sizeNames.length ? " and size" : ""}.`
      );
    }
    if (!stockToBill && !colorMode && legacyStock && sizeRows.length && sizeTotal === 0) {
      return alert.warning(
        "Enter size-wise stock",
        `This product had ${product.stockQuantity} pairs in total. Please enter how many pairs you have in each size.`
      );
    }

    const colorImages = selectedColorObjs.filter((c) => c.image).map((c) => ({ color: c.name, image: c.image }));

    const payload = {
      name: form.name.trim() || autoProductName(selectedGender, selectedCategory),
      sku: form.sku.trim() || undefined,
      gender: selectedGender,
      category: selectedCategory,
      sizes: sizeRows.map((r) => r.size),
      sizeStock: colorMode
        ? aggregateSizes(liveVariants.map((v) => ({ ...v, quantity: Number(v.quantity) || 0 })))
        : sizeRows.map((r) => ({ size: r.size, quantity: Number(r.quantity) || 0 })),
      variants: colorMode
        ? liveVariants.map((v) => ({ color: v.color, size: v.size, quantity: Number(v.quantity) || 0, sold: Number(v.sold) || 0 }))
        : [],
      colors: selectedColorObjs.map((c) => c.name),
      colorImages,
      images: [...colorImages.map((c) => c.image), ...legacyImages],
      currentPurchasePrice: form.purchasePrice !== "" ? Number(form.purchasePrice) || 0 : undefined,
      sellingPrice: Number(form.sellingPrice) || 0,
      stockQuantity: colorMode || sizeRows.length ? sizeTotal : Number(form.stockQuantity) || 0,
      lowStockThreshold: Number(form.lowStockThreshold) || 3,
    };
    if (stockToBill) {
      onSubmit(
        { ...payload, sizeStock: [], variants: [], stockQuantity: 0 },
        { variants: payload.variants, sizeStock: payload.sizeStock, stockQuantity: payload.stockQuantity }
      );
    } else onSubmit(payload);
  };

  const currentSizesList = GENDER_SIZES[selectedGender] || GENDER_SIZES.Men;
  const autoName = autoProductName(selectedGender, selectedCategory);
  // Keep the saved type visible even if it is not in the list for this group.
  const baseCats = getCategories(selectedGender);
  const categoryList = baseCats.includes(selectedCategory) ? baseCats : [...baseCats, selectedCategory];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 14, paddingBottom: 50 }} keyboardShouldPersistTaps="handled">
      {header}
      {/* Camera vs Gallery picker */}
      <Modal visible={photoTarget !== null} transparent animationType="fade" onRequestClose={() => setPhotoTarget(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPhotoTarget(null)}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerSheetTitle}>{photoTarget === NEW_PHOTO ? "Add shoe photo" : `Photo for ${photoTarget}`}</Text>
            <Text style={styles.pickerSheetSub}>AI will enhance the photo and apply a luxury studio background.</Text>
            <TouchableOpacity style={styles.pickerBtn} onPress={openCamera}>
              <Ionicons name="camera-outline" size={20} color={colors.primary} />
              <Text style={styles.pickerBtnText}>Take Photo (Camera)</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.pickerBtn} onPress={openGallery}>
              <Ionicons name="images-outline" size={20} color={colors.primary} />
              <Text style={styles.pickerBtnText}>Choose from Gallery</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Which color is the new photo for? */}
      <Modal visible={!!assignUrl} transparent animationType="fade" onRequestClose={() => setAssignUrl(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setAssignUrl(null)}>
          <View style={styles.pickerSheet}>
            <Text style={styles.pickerSheetTitle}>Which color is this photo for?</Text>
            {assignUrl ? <Image source={{ uri: assignUrl }} style={styles.assignPreview} resizeMode="contain" /> : null}
            <View style={styles.optionsWrapCompact}>
              {selectedColorObjs.map((c) => (
                <TouchableOpacity
                  key={c.name}
                  style={styles.colorChip}
                  onPress={() => {
                    setColorImage(c.name, assignUrl);
                    setAssignUrl(null);
                  }}
                >
                  <View style={[styles.colorDot, { backgroundColor: c.hex, borderWidth: 1, borderColor: colors.border }]} />
                  <Text style={styles.chipText}>{c.name}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.catChip}
                onPress={() => {
                  setLegacyImages((l) => [...l, assignUrl]);
                  setAssignUrl(null);
                }}
              >
                <Text style={styles.chipText}>No color (general)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* Full palette */}
      <Modal visible={paletteModal} transparent animationType="slide" onRequestClose={() => setPaletteModal(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPaletteModal(false)} />
          <View style={styles.paletteSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.pickerSheetTitle}>Full Color Palette (45+ Shades)</Text>
            <Text style={styles.pickerSheetSub}>Choose ladies, gents, or kids shades with exact color dots.</Text>
            <FlatList
              data={EXTENDED_PALETTE}
              keyExtractor={(item) => item.name}
              numColumns={3}
              contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
              columnWrapperStyle={{ gap: 8 }}
              renderItem={({ item }) => {
                const active = selectedColorObjs.some((c) => c.name.toLowerCase() === item.name.toLowerCase());
                return (
                  <TouchableOpacity
                    style={[styles.paletteGridItem, active && styles.paletteGridItemActive]}
                    onPress={() => toggleColorObj(item)}
                  >
                    <View style={[styles.paletteLargeDot, { backgroundColor: item.hex, borderWidth: 1, borderColor: colors.border }]} />
                    <Text style={[styles.paletteItemText, active && styles.paletteItemTextActive]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={15} color={colors.primary} style={styles.paletteCheck} />}
                  </TouchableOpacity>
                );
              }}
            />
            <PrimaryButton title="Done Selecting" onPress={() => setPaletteModal(false)} />
          </View>
        </View>
      </Modal>

      {existingProduct ? (
        <View style={styles.basicsCard}>
          <Text style={styles.basicsName}>{product?.name}</Text>
          <Text style={styles.basicsSub}>
            {GENDERS.find((g) => g.id === selectedGender)?.label} · {selectedCategory}
          </Text>
          <Text style={styles.basicsHint}>Name and type come from the selected product. Colors, photos, sizes, quantities and prices below go on this bill.</Text>
        </View>
      ) : (
        <>
      <InputField label="Product Name (optional)" value={form.name} onChangeText={set("name")} placeholder={autoName} hint="Leave empty to use the name above." />

      <Text style={styles.label}>Target Category *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScrollWrap}>
        {GENDERS.map((g) => {
          const active = selectedGender === g.id;
          return (
            <TouchableOpacity key={g.id} style={[styles.genderChip, active && styles.genderChipActive]} onPress={() => handleGenderChange(g.id)}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{g.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.label}>Footwear Type *</Text>
      <View style={styles.optionsWrapCompact}>
        {categoryList.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity key={cat} style={[styles.catChip, active && styles.catChipActive]} onPress={() => setSelectedCategory(cat)}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

        </>
      )}

      {/* Colors + their photos */}
      <View style={styles.sectionHeaderBetween}>
        <View style={styles.headerLeft}>
          <Text style={styles.label}>Colors & Photos</Text>
          <View style={styles.aiBadge}>
            <Ionicons name="sparkles" size={11} color={colors.primary} />
            <Text style={styles.aiBadgeText}>AI Studio</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.openPaletteBtn} onPress={() => setPaletteModal(true)}>
          <Ionicons name="color-palette-outline" size={15} color={colors.primary} />
          <Text style={styles.openPaletteBtnText}>More Colors</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.optionsWrapCompact}>
        {TOP_5_COLORS.map((col) => {
          const active = selectedColorObjs.some((c) => c.name.toLowerCase() === col.name.toLowerCase());
          return (
            <TouchableOpacity key={col.name} style={[styles.colorChip, active && styles.colorChipActive]} onPress={() => toggleColorObj(col)}>
              <View style={[styles.colorDot, { backgroundColor: col.hex, borderWidth: 1, borderColor: colors.border }]} />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{col.name}</Text>
              {active && <Ionicons name="checkmark" size={13} color={colors.white} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <TouchableOpacity style={styles.addPhotoBtn} onPress={() => setPhotoTarget(NEW_PHOTO)} disabled={uploadingColor === NEW_PHOTO}>
        {uploadingColor === NEW_PHOTO ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons name="camera-outline" size={18} color={colors.primary} />
        )}
        <Text style={styles.addPhotoText}>{uploadingColor === NEW_PHOTO ? "Uploading..." : "Add Photo"}</Text>
      </TouchableOpacity>

      <ColorPhotoList
        items={selectedColorObjs}
        uploadingName={uploadingColor}
        onAddPhoto={setPhotoTarget}
        onRemovePhoto={(name) => setColorImage(name, "")}
        onRemoveColor={removeColor}
      />

      {legacyImages.length > 0 && (
        <View style={styles.legacyBox}>
          <Text style={styles.legacyTitle}>Other photos (not linked to a color)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {legacyImages.map((uri, i) => (
              <View key={uri + i} style={{ marginRight: 8 }}>
                <Image source={{ uri }} style={styles.legacyThumb} resizeMode="contain" />
                <TouchableOpacity style={styles.legacyX} onPress={() => setLegacyImages((l) => l.filter((_, idx) => idx !== i))}>
                  <Ionicons name="close" size={11} color={colors.white} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Sizes + stock per size */}
      <Text style={styles.label}>Sizes for {GENDERS.find((g) => g.id === selectedGender)?.label}</Text>
      <View style={styles.optionsWrapCompact}>
        {currentSizesList.map((item) => {
          const active = sizeRows.some((r) => r.size === item.val);
          return (
            <TouchableOpacity key={item.val} style={[styles.sizeChipDual, active && styles.sizeChipDualActive]} onPress={() => toggleSize(item.val)}>
              <Text style={[styles.sizeChipTextMain, active && styles.sizeChipTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.inlineRow}>
        <View style={{ flex: 1 }}>
          <InputField value={customSize} onChangeText={setCustomSize} placeholder="Custom size (e.g. 13 (47))" />
        </View>
        <TouchableOpacity style={styles.inlineAddBtn} onPress={handleAddCustomSize}>
          <Text style={styles.inlineAddBtnText}>+ Add Size</Text>
        </TouchableOpacity>
      </View>

      <>
      {legacyStock && sizeRows.length > 0 && sumQty(sizeRows) === 0 ? (
        <Text style={styles.warnText}>
          Old total stock was {product.stockQuantity} pairs. Enter the quantity for each size below.
        </Text>
      ) : null}

      {selectedColorObjs.length > 0 ? (
        <>
          {!(product?.variants || []).length && (product?.stockQuantity || 0) > 0 && sumQty(variants) === 0 ? (
            <Text style={styles.warnText}>
              Old total stock was {product.stockQuantity} pairs. Enter the quantity for each color below.
            </Text>
          ) : null}
          <VariantStockList colors={selectedColorObjs} sizes={sizeRows.map((r) => r.size)} variants={variants} onChange={setVariants} />
        </>
      ) : (
        <SizeStockList items={sizeRows} onChange={setSizeRows} title="Stock per size" totalLabel="Total stock" />
      )}

      </>

      {!stockToBill && <InputField label="SKU / Barcode" value={form.sku} onChangeText={set("sku")} placeholder="Article code" autoCapitalize="characters" />}
      <InputField label="Purchase Price (Rs.)" value={form.purchasePrice} onChangeText={set("purchasePrice")} placeholder="Cost price per pair" keyboardType="numeric" />
      <InputField label="Selling Price (Rs.)" value={form.sellingPrice} onChangeText={set("sellingPrice")} placeholder="Sale price" keyboardType="numeric" />

      <View style={styles.row}>
        {sizeRows.length === 0 && selectedColorObjs.length === 0 && (
          <View style={{ flex: 1 }}>
            <InputField label="Stock Quantity" value={form.stockQuantity} onChangeText={set("stockQuantity")} placeholder="0" keyboardType="numeric" />
          </View>
        )}
        {!stockToBill && (
        <View style={{ flex: 1 }}>
          <InputField label="Low Stock Alert At" value={form.lowStockThreshold} onChangeText={set("lowStockThreshold")} placeholder="3" keyboardType="numeric" />
        </View>
        )}
      </View>

      <PrimaryButton title={submitTitle} icon={submitIcon} onPress={handleSubmit} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionHeaderBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 4 },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: "700", marginTop: 2, marginBottom: 4 },
  openPaletteBtn: { flexDirection: "row", alignItems: "center", gap: 3 },
  openPaletteBtnText: { color: colors.primary, fontSize: 12, fontWeight: "800" },
  aiBadge: { flexDirection: "row", alignItems: "center", backgroundColor: colors.primarySoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, gap: 3 },
  aiBadgeText: { color: colors.primaryDark, fontSize: 10, fontWeight: "700" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  pickerSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: 16, gap: 10 },
  paletteSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, maxHeight: "75%" },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border, alignSelf: "center", marginBottom: 10 },
  pickerSheetTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  pickerSheetSub: { fontSize: 11, color: colors.textMuted, marginTop: 1, marginBottom: 10 },
  pickerBtn: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.bg, gap: 10 },
  pickerBtnText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  paletteGridItem: { flex: 1, alignItems: "center", padding: 6, borderRadius: 8, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border },
  paletteGridItemActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  paletteLargeDot: { width: 22, height: 22, borderRadius: 11, marginBottom: 4 },
  paletteItemText: { fontSize: 10, fontWeight: "700", color: colors.text },
  paletteItemTextActive: { color: colors.primaryDark },
  paletteCheck: { position: "absolute", top: 2, right: 2 },
  horizontalScrollWrap: { gap: 6, marginBottom: 8, paddingVertical: 2 },
  optionsWrapCompact: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 },
  genderChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  genderChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  catChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  catChipActive: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  colorChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  colorChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  colorDot: { width: 10, height: 10, borderRadius: 5 },
  sizeChipDual: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  sizeChipDualActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sizeChipTextMain: { fontSize: 11, fontWeight: "700", color: colors.text },
  sizeChipTextActive: { color: colors.white },
  chipText: { fontSize: 12, fontWeight: "700", color: colors.text },
  chipTextActive: { color: colors.white },
  inlineRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  inlineAddBtn: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 10, paddingHorizontal: 12, height: 44, alignItems: "center", justifyContent: "center", marginTop: -14 },
  inlineAddBtnText: { color: colors.primary, fontWeight: "700", fontSize: 11 },
  warnText: { color: colors.warning, fontSize: 11, fontWeight: "600", marginBottom: 8 },
  legacyBox: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 10 },
  legacyTitle: { color: colors.textMuted, fontSize: 11, fontWeight: "800", marginBottom: 6 },
  legacyThumb: { width: 54, height: 54, borderRadius: 8, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.border },
  legacyX: { position: "absolute", top: -5, right: -5, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", gap: 10 },
  basicsCard: { backgroundColor: colors.primarySoft, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, padding: 12, marginBottom: 12 },
  basicsName: { color: colors.primaryDark, fontSize: 15, fontWeight: "800" },
  basicsSub: { color: colors.primaryDark, fontSize: 12, fontWeight: "600", marginTop: 2 },
  basicsHint: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  addPhotoBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5, borderColor: colors.primary, borderStyle: "dashed", borderRadius: 10, paddingVertical: 11, marginBottom: 10, backgroundColor: colors.primarySoft },
  addPhotoText: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  assignPreview: { width: 110, height: 110, alignSelf: "center", borderRadius: 10, backgroundColor: "#fff", marginVertical: 6 },
});
