import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";
import Card from "../components/Card";
import EmptyState from "../components/EmptyState";
import Fab from "../components/Fab";
import Loader from "../components/Loader";
import SearchBar from "../components/SearchBar";
import { useSales } from "../hooks/useSales";
import { formatDate, money } from "../utils/format";

export default function SalesScreen({ navigation }) {
  const { data: sales = [], isLoading, refetch, isRefetching } = useSales();
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter((s) => (s.customerName || "").toLowerCase().includes(q));
  }, [sales, query]);

  if (isLoading) return <Loader />;

  return (
    <View style={styles.container}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search by customer" />
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        data={filtered}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="cash-outline"
            title={query ? "No matching sales" : "No sales yet"}
            message={query ? "Try a different search." : "Record your first sale to start tracking profit."}
          />
        }
        renderItem={({ item }) => {
          const up = item.totalProfit >= 0;
          const open = expandedId === item._id;
          return (
            <Card onPress={() => setExpandedId(open ? null : item._id)}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.customerName}</Text>
                  <Text style={styles.muted}>
                    {formatDate(item.saleDate)}  •  {item.items.length} {item.items.length === 1 ? "item" : "items"}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.amount}>{money(item.totalAmount)}</Text>
                  <View style={[styles.badge, { backgroundColor: up ? colors.successSoft : colors.dangerSoft }]}>
                    <Text style={[styles.badgeText, { color: up ? colors.success : colors.danger }]}>
                      {up ? "Profit" : "Loss"} {money(Math.abs(item.totalProfit))}
                    </Text>
                  </View>
                </View>
              </View>
              {open &&
                item.items.map((line, i) => {
                  const lineUp = line.lineProfit >= 0;
                  return (
                    <View key={i} style={styles.line}>
                      <View style={styles.row}>
                        <Text style={[styles.lineName, { flex: 1 }]}>{line.productName}{line.color || line.size ? ` (${[line.color, line.size].filter(Boolean).join(", ")})` : ""}</Text>
                        <Text style={{ color: lineUp ? colors.success : colors.danger, fontSize: 12, fontWeight: "700" }}>
                          {lineUp ? "+" : "-"}{money(Math.abs(line.lineProfit))}
                        </Text>
                      </View>
                      <Text style={styles.lineInfo}>
                        {line.quantity} × {money(line.salePrice)}  (cost {money(line.costPriceAtSale)})
                      </Text>
                    </View>
                  );
                })}
            </Card>
          );
        }}
      />
      <Fab onPress={() => navigation.navigate("AddSale")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  amount: { color: colors.text, fontSize: 15, fontWeight: "800" },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, marginTop: 4 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  line: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10, paddingTop: 10 },
  lineName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  lineInfo: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
