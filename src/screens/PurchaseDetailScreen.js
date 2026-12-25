import React from "react";
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors, { shadow } from "../theme/colors";
import { formatDate, money } from "../utils/format";
import { useDeletePurchase, usePurchases } from "../hooks/usePurchases";
import { useAlert } from "../context/AlertContext";

export default function PurchaseDetailScreen({ route, navigation }) {
  const alert = useAlert();
  const deletePurchase = useDeletePurchase();
  const { data: allPurchases = [] } = usePurchases();

  // Route se direct purchase object ya id nikaalein
  const routePurchase = route.params?.purchase;
  const purchaseId = routePurchase?._id || route.params?.id;

  // Agar param me na mile to query cache se dhoondein
  const purchase =
    routePurchase || allPurchases.find((p) => String(p._id) === String(purchaseId));

  if (!purchase) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.danger} />
        <Text style={styles.emptyText}>Purchase details not found.</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const items = purchase.items || [];

  const handleDelete = () => {
    Alert.alert(
      "Delete Purchase",
      "Kya aap waqai is purchase bill ko delete karna chahte hain? Stock aur vendor total wapas revert ho jayenge.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deletePurchase.mutate(purchase._id, {
              onSuccess: () => {
                alert.success("Deleted", "Purchase bill delete ho gaya.", () => {
                  navigation.goBack();
                });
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

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
      {/* Top Invoice Card */}
      <View style={styles.headerCard}>
        <View style={styles.vendorRow}>
          <View style={styles.avatar}>
            <Ionicons name="receipt-outline" size={24} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.vendorName}>{purchase.vendor?.name || "Deleted Vendor"}</Text>
            {purchase.vendor?.phone ? (
              <Text style={styles.vendorPhone}>{purchase.vendor.phone}</Text>
            ) : null}
          </View>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Purchase</Text>
          </View>
        </View>

        <View style={styles.metaDivider} />

        <View style={styles.metaRow}>
          <View>
            <Text style={styles.metaLabel}>BILL NUMBER</Text>
            <Text style={styles.metaVal}>{purchase.billNumber || "N/A"}</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.metaLabel}>DATE</Text>
            <Text style={styles.metaVal}>{formatDate(purchase.purchaseDate)}</Text>
          </View>
        </View>
      </View>

      {/* Cloudinary Scanned Bill Image */}
      {purchase.billImageUrl ? (
        <View style={styles.imageCard}>
          <View style={styles.sectionHeadingRow}>
            <Ionicons name="image-outline" size={16} color={colors.primary} />
            <Text style={styles.sectionHeading}>Original Bill Photo</Text>
          </View>
          <Image
            source={{ uri: purchase.billImageUrl }}
            style={styles.billImage}
            resizeMode="contain"
          />
        </View>
      ) : null}

      {/* Purchased Items Table */}
      <View style={styles.sectionHeadingRow}>
        <Ionicons name="list-outline" size={16} color={colors.primary} />
        <Text style={styles.sectionHeading}>Purchased Items ({items.length})</Text>
      </View>

      <View style={styles.itemsCard}>
        {items.map((line, idx) => {
          const isLast = idx === items.length - 1;
          const lineQty = Number(line.quantity) || 0;
          const linePrice = Number(line.purchasePrice) || 0;
          const lineSum = line.lineTotal || lineQty * linePrice;

          return (
            <View key={idx} style={[styles.itemRow, isLast && styles.noBorder]}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.productName}>{line.productName}</Text>
                <Text style={styles.priceBreakdown}>
                  {lineQty} × {money(linePrice)}
                </Text>
                {(line.variants || []).length > 0 ? (
                  <Text style={styles.priceBreakdown}>
                    {line.variants.map((v) => `${v.color}${v.size ? ` ${v.size}` : ""}: ${v.quantity}`).join("  •  ")}
                  </Text>
                ) : (line.sizeStock || []).length > 0 ? (
                  <Text style={styles.priceBreakdown}>{line.sizeStock.map((r) => `${r.size}: ${r.quantity}`).join("  •  ")}</Text>
                ) : null}
              </View>
              <Text style={styles.lineTotal}>{money(lineSum)}</Text>
            </View>
          );
        })}

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Grand Total</Text>
          <Text style={styles.totalAmount}>{money(purchase.totalAmount)}</Text>
        </View>
      </View>

      {/* Edit Purchase Button */}
      <TouchableOpacity
        style={styles.editButton}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("AddPurchase", { purchase })}
      >
        <Ionicons name="create-outline" size={20} color={colors.primary} />
        <Text style={styles.editButtonText}>Edit Purchase Bill</Text>
      </TouchableOpacity>

      {/* Delete Purchase Button */}
      <TouchableOpacity
        style={styles.deleteButton}
        activeOpacity={0.8}
        onPress={handleDelete}
        disabled={deletePurchase.isPending}
      >
        <Ionicons name="trash-outline" size={20} color={colors.danger} />
        <Text style={styles.deleteButtonText}>
          {deletePurchase.isPending ? "Deleting..." : "Delete Purchase Bill"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    padding: 20,
    gap: 12,
  },
  emptyText: { color: colors.textMuted, fontSize: 16, fontWeight: "600" },
  backBtn: {
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: 10,
  },
  backBtnText: { color: colors.bg, fontWeight: "700" },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    ...shadow,
  },
  vendorRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  vendorName: { color: colors.text, fontSize: 17, fontWeight: "800" },
  vendorPhone: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { color: colors.primaryDark, fontSize: 11, fontWeight: "700" },
  metaDivider: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { color: colors.textFaint, fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  metaVal: { color: colors.text, fontSize: 13, fontWeight: "700", marginTop: 2 },
  sectionHeadingRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8, marginTop: 4 },
  sectionHeading: { color: colors.text, fontSize: 14, fontWeight: "800" },
  imageCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
    ...shadow,
  },
  billImage: { width: "100%", height: 320, borderRadius: 10, marginTop: 6, backgroundColor: colors.bg },
  itemsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    ...shadow,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  noBorder: { borderBottomWidth: 0 },
  productName: { color: colors.text, fontSize: 14, fontWeight: "700" },
  priceBreakdown: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  lineTotal: { color: colors.text, fontSize: 14, fontWeight: "800" },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1.5,
    borderTopColor: colors.border,
    paddingVertical: 14,
    marginTop: 4,
  },
  totalLabel: { color: colors.text, fontSize: 15, fontWeight: "800" },
  totalAmount: { color: colors.primaryDark, fontSize: 18, fontWeight: "800" },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    gap: 8,
    marginBottom: 12,
  },
  editButtonText: { color: colors.primaryDark, fontSize: 14, fontWeight: "700" },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    gap: 8,
  },
  deleteButtonText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "700",
  },
});