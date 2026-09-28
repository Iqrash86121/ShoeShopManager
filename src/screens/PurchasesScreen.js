import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";
import Card from "../components/Card";
import EmptyState from "../components/EmptyState";
import Fab from "../components/Fab";
import Loader from "../components/Loader";
import SearchBar from "../components/SearchBar";
import { usePurchases } from "../hooks/usePurchases";
import { formatDate, money } from "../utils/format";

export default function PurchasesScreen({ navigation }) {
  const { data: purchases = [], isLoading, refetch, isRefetching } = usePurchases();
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return purchases;
    return purchases.filter(
      (p) => (p.vendor?.name || "").toLowerCase().includes(q) || (p.billNumber || "").toLowerCase().includes(q)
    );
  }, [purchases, query]);

  if (isLoading) return <Loader />;

  return (
    <View style={styles.container}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search by vendor or bill number" />
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        data={filtered}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="cart-outline"
            title={query ? "No matching purchases" : "No purchases yet"}
            message={query ? "Try a different search." : "Record a vendor bill to update your stock and cost prices."}
          />
        }
        renderItem={({ item }) => {
          const open = expandedId === item._id;
          return (
            <Card onPress={() => setExpandedId(open ? null : item._id)}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.vendor?.name || "Deleted vendor"}</Text>
                  <Text style={styles.muted}>
                    {item.billNumber ? `Bill ${item.billNumber}  •  ` : ""}
                    {formatDate(item.purchaseDate)}  •  {item.items.length} {item.items.length === 1 ? "item" : "items"}
                  </Text>
                </View>
                <Text style={styles.amount}>{money(item.totalAmount)}</Text>
              </View>
              {open &&
                item.items.map((line, i) => (
                  <View key={i} style={styles.line}>
                    <Text style={styles.lineName}>{line.productName}</Text>
                    <Text style={styles.lineInfo}>
                      {line.quantity} × {money(line.purchasePrice)} = {money(line.lineTotal)}
                    </Text>
                  </View>
                ))}
            </Card>
          );
        }}
      />
      <Fab onPress={() => navigation.navigate("AddPurchase")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  amount: { color: colors.text, fontSize: 15, fontWeight: "800" },
  line: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10, paddingTop: 10 },
  lineName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  lineInfo: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
