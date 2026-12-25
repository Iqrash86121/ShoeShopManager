import React, { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import Card from "../components/Card";
import EmptyState from "../components/EmptyState";
import Fab from "../components/Fab";
import Loader from "../components/Loader";
import SearchBar from "../components/SearchBar";
import { useAlert } from "../context/AlertContext";
import { useDeleteProduct, useProducts } from "../hooks/useProducts";
import { getErrorMessage, money } from "../utils/format";

// 5 target categories + All tab[cite: 5]
const GENDER_FILTERS = [
  { id: "all", label: "All" },
  { id: "Men", label: "Men" },
  { id: "Women", label: "Women" },
  { id: "Juniors", label: "Juniors" },
  { id: "Kids", label: "Kids" },
  { id: "NewBorn", label: "New Born" },
];

export default function ProductsScreen({ navigation }) {
  const alert = useAlert();
  const { data: products = [], isLoading, refetch, isRefetching } = useProducts();
  const deleteProduct = useDeleteProduct();
  const [query, setQuery] = useState("");
  const [selectedGenderFilter, setSelectedGenderFilter] = useState("all");

  const filtered = useMemo(() => {
    let result = products;

    // 1. Gender / Category Filter[cite: 5]
    if (selectedGenderFilter !== "all") {
      result = result.filter(
        (p) => (p.gender || "Men").toLowerCase() === selectedGenderFilter.toLowerCase()
      );
    }

    // 2. Search Query Filter
    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter((p) =>
        [p.name, p.category, p.sku, p.color, ...(p.colors || [])].some(
          (v) => v && String(v).toLowerCase().includes(q)
        )
      );
    }

    return result;
  }, [products, query, selectedGenderFilter]);

  const confirmDelete = (p) =>
    alert.confirm({
      title: "Delete product?",
      message: `"${p.name}" will be removed from your inventory. Past purchase and sale records are not affected.`,
      confirmText: "Delete",
      destructive: true,
      onConfirm: () =>
        deleteProduct.mutate(p._id, {
          onError: (err) => alert.error("Could not delete", getErrorMessage(err)),
        }),
    });

  if (isLoading) return <Loader />;

  return (
    <View style={styles.container}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search products" />

      {/* Category / Gender Horizontal Filter Tabs[cite: 5] */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {GENDER_FILTERS.map((f) => {
            const active = selectedGenderFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setSelectedGenderFilter(f.id)}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
        data={filtered}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="cube-outline"
            title={query || selectedGenderFilter !== "all" ? "No matching products" : "No products yet"}
            message={
              query || selectedGenderFilter !== "all"
                ? "Try a different search or filter category."
                : "Tap the + button to add your first product."
            }
          />
        }
        renderItem={({ item }) => {
          const low = item.stockQuantity <= item.lowStockThreshold;

          // Multiple sizes aur legacy single size format[cite: 2]
          const sizesList =
            item.sizes && item.sizes.length > 0
              ? `Sizes: ${item.sizes.join(", ")}`
              : item.size
              ? `Size ${item.size}`
              : null;

          const categoryWithGender = [item.gender, item.category].filter(Boolean).join(" • ");
          const details = [categoryWithGender, sizesList].filter(Boolean).join("  |  ");
          const hasImage = item.images && item.images.length > 0;

          return (
            <Card
              onPress={() =>
                navigation.navigate("ProductDetail", {
                  product: item,
                  id: item._id,
                })
              }
            >
              <View style={styles.row}>
                {/* Product Thumbnail / Fallback Icon */}
                <View style={styles.thumbWrapper}>
                  {hasImage ? (
                    <Image
                      source={{ uri: item.images[0] }}
                      style={styles.thumbnail}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={styles.placeholderThumb}>
                      <Ionicons name="cube-outline" size={20} color={colors.primary} />
                    </View>
                  )}
                </View>

                {/* Details Section */}
                <View style={{ flex: 1, paddingRight: 6 }}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.name}
                  </Text>
                  {details ? (
                    <Text style={styles.muted} numberOfLines={1}>
                      {details}
                    </Text>
                  ) : null}
                  <Text style={styles.prices}>
                    Cost {money(item.currentPurchasePrice)}  •  Price {money(item.sellingPrice)}
                  </Text>
                </View>

                {/* Status Badge & Delete Icon */}
                <View style={{ alignItems: "flex-end", gap: 8 }}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: low ? colors.dangerSoft : colors.successSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: low ? colors.danger : colors.success },
                      ]}
                    >
                      {item.stockQuantity} in stock
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation(); // Detail screen open hone se rokta hai[cite: 4]
                      confirmDelete(item);
                    }}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.textFaint} />
                  </TouchableOpacity>
                </View>
              </View>
            </Card>
          );
        }}
      />
      <Fab onPress={() => navigation.navigate("AddProduct")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  filterWrap: {
    marginVertical: 6,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.textMuted,
  },
  filterChipTextActive: {
    color: colors.white,
  },
  row: { flexDirection: "row", alignItems: "center" },
  thumbWrapper: { marginRight: 10 },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeholderThumb: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { color: colors.text, fontSize: 15, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  prices: { color: colors.textMuted, fontSize: 11, marginTop: 6, fontWeight: "600" },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 16 },
  badgeText: { fontSize: 11, fontWeight: "700" },
});