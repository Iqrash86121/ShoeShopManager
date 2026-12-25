import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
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
import { useDeletePurchase, usePurchases } from "../hooks/usePurchases";
import { useAlert } from "../context/AlertContext";
import { formatDate, money } from "../utils/format";

export default function PurchasesScreen({ navigation }) {
  const { data: purchases = [], isLoading, refetch, isRefetching } = usePurchases();
  const deletePurchase = useDeletePurchase();
  const alert = useAlert();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return purchases;
    return purchases.filter(
      (p) =>
        (p.vendor?.name || "").toLowerCase().includes(q) ||
        (p.billNumber || "").toLowerCase().includes(q)
    );
  }, [purchases, query]);

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Purchase",
      `Kya aap waqai ${item.vendor?.name || "is vendor"} ka bill delete karna chahte hain? Is se stock aur vendor balance wapas revert ho jayega.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deletePurchase.mutate(item._id, {
              onSuccess: () => {
                alert.success("Deleted", "Purchase bill delete ho gaya aur stock revert ho chuka hai.");
              },
              onError: (err) => {
                alert.error("Delete Failed", err.message || "Purchase delete nahi ho saki.");
              },
            });
          },
        },
      ]
    );
  };

  if (isLoading) return <Loader />;

  return (
    <View style={styles.container}>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search by vendor or bill number"
      />
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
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
            icon="cart-outline"
            title={query ? "No matching purchases" : "No purchases yet"}
            message={
              query
                ? "Try a different search."
                : "Record a vendor bill to update your stock and cost prices."
            }
          />
        }
        renderItem={({ item }) => (
          <Card
            onPress={() =>
              navigation.navigate("PurchaseDetail", {
                purchase: item,
                id: item._id,
              })
            }
          >
            <View style={styles.cardContent}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.name}>{item.vendor?.name || "Deleted vendor"}</Text>
                <Text style={styles.muted}>
                  {item.billNumber ? `Bill ${item.billNumber}  •  ` : ""}
                  {formatDate(item.purchaseDate)}  •  {item.items?.length || 0}{" "}
                  {item.items?.length === 1 ? "item" : "items"}
                </Text>
              </View>

              <View style={styles.rightActions}>
                <Text style={styles.amount}>{money(item.totalAmount)}</Text>
                
                {/* Trash/Delete Action Icon */}
                <TouchableOpacity
                  style={styles.deleteBtn}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  onPress={(e) => {
                    e.stopPropagation(); // Card navigation ko trigger hone se rokta hai
                    handleDelete(item);
                  }}
                >
                  <Ionicons name="trash-outline" size={18} color={colors.danger} />
                </TouchableOpacity>

                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.textFaint}
                  style={{ marginLeft: 2 }}
                />
              </View>
            </View>
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate("AddPurchase")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  cardContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  rightActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  amount: { color: colors.text, fontSize: 15, fontWeight: "800" },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(220, 38, 38, 0.08)",
  },
});