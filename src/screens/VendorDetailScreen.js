import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import colors from "../theme/colors";
import Card from "../components/Card";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import { useVendor } from "../hooks/useVendors";
import { formatDate, money } from "../utils/format";

export default function VendorDetailScreen({ route }) {
  const { vendorId } = route.params;
  const { data, isLoading, refetch, isRefetching } = useVendor(vendorId);
  const [expandedId, setExpandedId] = useState(null);

  if (isLoading) return <Loader />;

  const { vendor, purchases = [] } = data || {};

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={purchases}
      keyExtractor={(item) => item._id}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
      ListHeaderComponent={
        <View>
          <View style={styles.header}>
            <Text style={styles.name}>{vendor?.name}</Text>
            {vendor?.phone ? <Text style={styles.muted}>{vendor.phone}</Text> : null}
            {vendor?.address ? <Text style={styles.muted}>{vendor.address}</Text> : null}
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{money(vendor?.totalPurchaseAmount)}</Text>
                <Text style={styles.statLabel}>Total purchased</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{vendor?.totalPurchaseOrders || 0}</Text>
                <Text style={styles.statLabel}>Bills</Text>
              </View>
            </View>
          </View>
          <Text style={styles.sectionTitle}>Bill history</Text>
        </View>
      }
      ListEmptyComponent={<EmptyState icon="receipt-outline" title="No bills yet" message="Purchases from this vendor will appear here." />}
      renderItem={({ item }) => {
        const open = expandedId === item._id;
        return (
          <Card onPress={() => setExpandedId(open ? null : item._id)}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{item.billNumber ? `Bill ${item.billNumber}` : `Bill #${item._id.slice(-5).toUpperCase()}`}</Text>
                <Text style={styles.muted}>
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { backgroundColor: colors.surface, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 18 },
  name: { color: colors.text, fontSize: 21, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  statsRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  stat: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: 12, padding: 12 },
  statValue: { color: colors.primaryDark, fontSize: 17, fontWeight: "800" },
  statLabel: { color: colors.primaryDark, fontSize: 12, marginTop: 2, opacity: 0.8 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 10 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  amount: { color: colors.text, fontSize: 15, fontWeight: "800" },
  line: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 10, paddingTop: 10 },
  lineName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  lineInfo: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
