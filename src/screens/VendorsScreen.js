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
import { useDeleteVendor, useVendors } from "../hooks/useVendors";
import { getErrorMessage, money } from "../utils/format";

export default function VendorsScreen({ navigation }) {
  const alert = useAlert();
  const { data: vendors = [], isLoading, refetch, isRefetching } = useVendors();
  const deleteVendor = useDeleteVendor();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vendors;
    return vendors.filter((v) => v.name.toLowerCase().includes(q) || (v.phone || "").includes(q));
  }, [vendors, query]);

  const confirmDelete = (v) =>
    alert.confirm({
      title: "Delete vendor?",
      message: `"${v.name}" will be removed. Their existing purchase bills stay in your records.`,
      confirmText: "Delete",
      destructive: true,
      onConfirm: () =>
        deleteVendor.mutate(v._id, {
          onError: (err) => alert.error("Could not delete", getErrorMessage(err)),
        }),
    });

  if (isLoading) return <Loader />;

  return (
    <View style={styles.container}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="Search vendors" />
      <FlatList
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        data={filtered}
        keyExtractor={(item) => item._id}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            icon="briefcase-outline"
            title={query ? "No matching vendors" : "No vendors yet"}
            message={query ? "Try a different search." : "Add the suppliers you buy shoes from."}
          />
        }
        renderItem={({ item }) => (
          <Card onPress={() => navigation.navigate("VendorDetail", { vendorId: item._id, vendorName: item.name })}>
            <View style={styles.row}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.muted}>{item.phone || "No phone number"}</Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 8 }}>
                <Text style={styles.amount}>{money(item.totalPurchaseAmount)}</Text>
                <Text style={styles.muted}>{item.totalPurchaseOrders} bills</Text>
              </View>
              <TouchableOpacity onPress={() => confirmDelete(item)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }} style={{ marginLeft: 12 }}>
                <Ionicons name="trash-outline" size={19} color={colors.textFaint} />
              </TouchableOpacity>
            </View>
          </Card>
        )}
      />
      <Fab onPress={() => navigation.navigate("AddVendor")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  avatarText: { color: colors.primary, fontSize: 17, fontWeight: "800" },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  amount: { color: colors.text, fontSize: 15, fontWeight: "800" },
});
