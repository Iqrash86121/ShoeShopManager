import React, { useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors, { shadow } from "../theme/colors";
import { money } from "../utils/format";
import { useDeleteProduct } from "../hooks/useProducts";
import { useAlert } from "../context/AlertContext";

const { width } = Dimensions.get("window");

export default function ProductDetailScreen({ route, navigation }) {
  const { product } = route.params;
  const alert = useAlert();
  const deleteProduct = useDeleteProduct();
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const galleryRef = useRef(null);

  // Photos are locked to their color: gallery = color photos first, then any other photos.
  const colorImageMap = {};
  (product?.colorImages || []).forEach((ci) => {
    colorImageMap[String(ci.color).toLowerCase()] = ci.image;
  });
  const colorPhotoUrls = Object.values(colorImageMap);

  // Stock + sales grouped per color: [{ color, remaining, sold, sizes: [{size, quantity, sold}] }]
  const colorStock = [];
  (product?.variants || []).forEach((v) => {
    let g = colorStock.find((x) => x.color.toLowerCase() === String(v.color).toLowerCase());
    if (!g) {
      g = { color: v.color, remaining: 0, sold: 0, sizes: [] };
      colorStock.push(g);
    }
    g.remaining += v.quantity || 0;
    g.sold += v.sold || 0;
    if (v.size) g.sizes.push({ size: v.size, quantity: v.quantity || 0, sold: v.sold || 0 });
  });
  const images = [...colorPhotoUrls, ...(product?.images || []).filter((u) => !colorPhotoUrls.includes(u))];
  const activeColorName = (product?.colorImages || []).find((ci) => ci.image === images[activeImgIndex])?.color;
  const sizeQty = {};
  (product?.sizeStock || []).forEach((s) => {
    sizeQty[s.size] = s.quantity;
  });
  const focusColor = (name) => {
    const url = colorImageMap[String(name).toLowerCase()];
    const idx = url ? images.indexOf(url) : -1;
    if (idx >= 0) {
      galleryRef.current?.scrollTo({ x: idx * width, animated: true });
      setActiveImgIndex(idx);
    }
  };
  const sizes = product?.sizes && product.sizes.length > 0 ? product.sizes : product?.size ? [product.size] : [];
  const colorsList = product?.colors && product.colors.length > 0 ? product.colors : product?.color ? [product.color] : [];
  const isLowStock = (product?.stockQuantity || 0) <= (product?.lowStockThreshold || 3);

  const handleDelete = () => {
    Alert.alert(
      "Delete Product",
      `Are you sure you want to remove "${product.name}" from inventory?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deleteProduct.mutate(product._id, {
              onSuccess: () => {
                alert.success("Deleted", "Product has been removed from inventory.", () => {
                  navigation.goBack();
                });
              },
              onError: (err) => {
                alert.error("Delete Failed", err.message || "Could not delete product.");
              },
            });
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 50 }}>
      {/* 1. Images Gallery Carousel */}
      {images.length > 0 ? (
        <View style={styles.carouselContainer}>
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) => {
              const slide = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImgIndex(slide);
            }}
            scrollEventThrottle={16}
          >
            {images.map((imgUri, idx) => (
              <Image key={idx} source={{ uri: imgUri }} style={styles.slideImage} resizeMode="contain" />
            ))}
          </ScrollView>
          {activeColorName ? (
            <View style={styles.colorTag}>
              <Text style={styles.colorTagText}>{activeColorName}</Text>
            </View>
          ) : null}
          {images.length > 1 && (
            <View style={styles.paginationDots}>
              {images.map((_, idx) => (
                <View
                  key={idx}
                  style={[styles.dot, activeImgIndex === idx && styles.dotActive]}
                />
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.noImageBanner}>
          <Ionicons name="cube-outline" size={54} color={colors.primary} />
          <Text style={styles.noImageText}>No Product Image Available</Text>
        </View>
      )}

      <View style={styles.contentWrap}>
        {/* 2. Title, Gender, Category & Stock Badge */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.productName}>{product.name}</Text>
            <View style={styles.tagRow}>
              <View style={styles.genderTag}>
                <Ionicons
                  name={
                    product.gender === "Women"
                      ? "woman-outline"
                      : product.gender === "Kids"
                      ? "people-outline"
                      : "man-outline"
                  }
                  size={13}
                  color={colors.primaryDark}
                />
                <Text style={styles.genderTagText}>{product.gender || "Men"}</Text>
              </View>
              <Text style={styles.categoryText}>•  {product.category || "Casual"}</Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: isLowStock ? colors.dangerSoft : colors.successSoft }]}>
            <Text style={[styles.badgeText, { color: isLowStock ? colors.danger : colors.success }]}>
              {product.stockQuantity || 0} in stock
            </Text>
          </View>
        </View>

        {/* 3. Pricing Cards */}
        <View style={styles.priceRow}>
          <View style={styles.priceBox}>
            <Text style={styles.priceLabel}>Selling Price</Text>
            <Text style={styles.priceValue}>{money(product.sellingPrice)}</Text>
          </View>
          <View style={styles.priceBox}>
            <Text style={styles.priceLabel}>Last Cost Price</Text>
            <Text style={styles.costValue}>{money(product.currentPurchasePrice)}</Text>
          </View>
        </View>

        {/* 4. Available Colors */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Available Colors</Text>
          {colorsList.length > 0 ? (
            <View style={styles.optionsWrap}>
              {colorsList.map((col, idx) => (
                <TouchableOpacity key={idx} style={styles.colorPill} activeOpacity={0.8} onPress={() => focusColor(col)}>
                  {colorImageMap[String(col).toLowerCase()] ? (
                    <Image source={{ uri: colorImageMap[String(col).toLowerCase()] }} style={styles.colorThumb} resizeMode="contain" />
                  ) : (
                    <Ionicons name="color-palette-outline" size={14} color={colors.primaryDark} />
                  )}
                  <Text style={styles.colorText}>{col}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <Text style={styles.faintText}>No specific colors added.</Text>
          )}
        </View>

        {/* 5. Available Sizes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Available Sizes</Text>
          {sizes.length > 0 ? (
            <View style={styles.optionsWrap}>
              {sizes.map((sz, idx) => (
                <View key={idx} style={styles.sizeChip}>
                  <Text style={styles.sizeText}>{sz}</Text>
                  {sizeQty[sz] !== undefined ? <Text style={styles.sizeQty}>{sizeQty[sz]} pcs</Text> : null}
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.faintText}>No sizes added for this product.</Text>
          )}
        </View>

        {/* Stock by color: what is left and what sold */}
        {colorStock.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Stock by Color</Text>
            {colorStock.map((g) => (
              <View key={g.color} style={styles.stockRow}>
                <View style={styles.stockHead}>
                  <Text style={styles.stockColor}>{g.color}</Text>
                  <Text style={[styles.stockBadge, { color: g.remaining > 0 ? colors.success : colors.danger }]}>
                    {g.remaining > 0 ? `${g.remaining} left` : "Out of stock"}
                  </Text>
                  <Text style={styles.stockSold}>{g.sold} sold</Text>
                </View>
                {g.sizes.length > 0 && (
                  <Text style={styles.stockSizes}>
                    {g.sizes.map((x) => `${x.size}: ${x.quantity}${x.sold ? ` (${x.sold} sold)` : ""}`).join("   •   ")}
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* 6. Meta Information */}
        <View style={styles.metaCard}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>SKU / ARTICLE</Text>
            <Text style={styles.metaValue}>{product.sku || "N/A"}</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>LOW STOCK ALERT AT</Text>
            <Text style={styles.metaValue}>{product.lowStockThreshold || 3} pairs</Text>
          </View>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>ONLINE STORE SHOWCASE</Text>
            <Text style={[styles.metaValue, { color: colors.success }]}>
              {product.isAvailableOnline !== false ? "Visible" : "Hidden"}
            </Text>
          </View>
        </View>
<View style={styles.actionButtonGroup}>
  <TouchableOpacity
    style={styles.editButton}
    activeOpacity={0.8}
    onPress={() => navigation.navigate("EditProduct", { product })}
  >
    <Ionicons name="create-outline" size={20} color={colors.primary} />
    <Text style={styles.editButtonText}>Edit Product</Text>
  </TouchableOpacity>

  <TouchableOpacity
    style={styles.deleteButton}
    activeOpacity={0.8}
    onPress={handleDelete}
    disabled={deleteProduct.isPending}
  >
    <Ionicons name="trash-outline" size={19} color={colors.danger} />
    <Text style={styles.deleteButtonText}>
      {deleteProduct.isPending ? "Deleting..." : "Delete Product"}
    </Text>
  </TouchableOpacity>
</View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  colorTag: {
    position: "absolute",
    top: 10,
    left: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  colorTagText: { color: colors.white, fontSize: 11, fontWeight: "800" },
  colorThumb: { width: 22, height: 22, borderRadius: 6, backgroundColor: "#fff" },
  stockRow: { backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 8 },
  stockHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  stockColor: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "800" },
  stockBadge: { fontSize: 12, fontWeight: "800" },
  stockSold: { color: colors.textMuted, fontSize: 12, fontWeight: "700" },
  stockSizes: { color: colors.textMuted, fontSize: 11, fontWeight: "600", marginTop: 5, lineHeight: 17 },
  sizeQty: { color: colors.textMuted, fontSize: 10, fontWeight: "700", textAlign: "center", marginTop: 1 },
  carouselContainer: {
    width: width,
    height: 280,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  slideImage: { width: width, height: 260 },
  paginationDots: {
    position: "absolute",
    bottom: 10,
    flexDirection: "row",
    gap: 6,
  },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotActive: { backgroundColor: colors.primary, width: 18 },
  noImageBanner: {
    width: width,
    height: 180,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  noImageText: { color: colors.primaryDark, fontSize: 13, fontWeight: "700" },
  contentWrap: { padding: 16 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  productName: { color: colors.text, fontSize: 20, fontWeight: "800" },
  tagRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  genderTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  genderTagText: { color: colors.primaryDark, fontSize: 11, fontWeight: "700" },
  categoryText: { color: colors.textMuted, fontSize: 12, fontWeight: "600" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  priceRow: { flexDirection: "row", gap: 12, marginBottom: 16 },
  priceBox: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  priceLabel: { color: colors.textMuted, fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  priceValue: { color: colors.primaryDark, fontSize: 18, fontWeight: "800", marginTop: 4 },
  costValue: { color: colors.text, fontSize: 18, fontWeight: "800", marginTop: 4 },
  section: { marginBottom: 16 },
  sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 8 },
  optionsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  colorPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  colorText: { color: colors.text, fontSize: 13, fontWeight: "700" },
  sizeChip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  sizeText: { color: colors.primaryDark, fontWeight: "800", fontSize: 13 },
  faintText: { color: colors.textFaint, fontSize: 12 },
  metaCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    gap: 10,
    ...shadow,
  },
  metaItem: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { color: colors.textFaint, fontSize: 11, fontWeight: "700" },
  metaValue: { color: colors.text, fontSize: 13, fontWeight: "700" },
  actionButtonGroup: {
  flexDirection: "row",
  gap: 12,
  marginTop: 6,
},
editButton: {
  flex: 1,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  paddingVertical: 14,
  borderRadius: 14,
  backgroundColor: colors.surface,
  borderWidth: 1.5,
  borderColor: colors.primary,
  gap: 8,
},
editButtonText: {
  color: colors.primary,
  fontSize: 14,
  fontWeight: "700",
},
deleteButton: {
  flex: 1,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  paddingVertical: 14,
  borderRadius: 14,
  backgroundColor: colors.surface,
  borderWidth: 1.5,
  borderColor: colors.danger,
  gap: 8,
},
deleteButtonText: {
  color: colors.danger,
  fontSize: 14,
  fontWeight: "700",
},
  
});