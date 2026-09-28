import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from "react-native";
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

export default function ProductsScreen({ navigation }) {
  const alert = useAlert();
  const { data: products = [], isLoading, refetch, isRefetching } = useProducts();
  const deleteProduct = useDeleteProduct();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => [p.name, p.category, p.sku, p.color].some((v) => v && String(v).toLowerCase().includes(q)));
  }, [products, query]);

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
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        data={filtered}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="cube-outline"
            title={query ? "No matching products" : "No products yet"}
            message={query ? "Try a different search." : "Tap the + button to add your first product."}
          />
        }
        renderItem={({ item }) => {
          const low = item.stockQuantity <= item.lowStockThreshold;
          const details = [item.category, item.size ? `Size ${item.size}` : null, item.color].filter(Boolean).join("  •  ");
          return (
            <Card>
              <View style={styles.row}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  {details ? <Text style={styles.muted}>{details}</Text> : null}
                  <Text style={styles.prices}>
                    Cost {money(item.currentPurchasePrice)}   •   Price {money(item.sellingPrice)}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 10 }}>
                  <View style={[styles.badge, { backgroundColor: low ? colors.dangerSoft : colors.successSoft }]}>
                    <Text style={[styles.badgeText, { color: low ? colors.danger : colors.success }]}>{item.stockQuantity} in stock</Text>
                  </View>
                  <TouchableOpacity onPress={() => confirmDelete(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <Ionicons name="trash-outline" size={19} color={colors.textFaint} />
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
  row: { flexDirection: "row", justifyContent: "space-between" },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  prices: { color: colors.textMuted, fontSize: 12, marginTop: 8, fontWeight: "600" },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  badgeText: { fontSize: 12, fontWeight: "700" },
});
