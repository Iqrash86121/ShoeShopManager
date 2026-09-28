import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors, { shadow } from "../theme/colors";
import StatCard from "../components/StatCard";
import Loader from "../components/Loader";
import EmptyState from "../components/EmptyState";
import { useDashboard } from "../hooks/useDashboard";
import { formatDate, money } from "../utils/format";

const FILTER_OPTIONS = [
  { id: "all", label: "All Time", icon: "infinite-outline" },
  { id: "today", label: "Today", icon: "today-outline" },
  { id: "week", label: "This Week", icon: "calendar-outline" },
  { id: "month", label: "This Month", icon: "calendar-number-outline" },
];

function SectionHeader({ icon, title, count }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        <Ionicons name={icon} size={15} color={colors.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {count !== undefined && (
        <Text style={styles.sectionCount}>{count}</Text>
      )}
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError, refetch, isRefetching } = useDashboard();
  const [filter, setFilter] = useState("all");
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const filteredMetrics = useMemo(() => {
    if (!data) return { sales: 0, profit: 0, ordersCount: 0 };

    const t = data.totals || {};
    if (filter === "all") {
      return {
        sales: t.totalSalesAmount || 0,
        profit: t.totalProfit || 0,
        ordersCount: t.totalOrders || 0,
      };
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(now.setDate(diff));
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const salesList = data.recentSales || [];
    let sales = 0;
    let profit = 0;
    let ordersCount = 0;

    salesList.forEach((s) => {
      const saleTime = new Date(s.saleDate).getTime();
      let match = false;

      if (filter === "today" && saleTime >= startOfToday) match = true;
      else if (filter === "week" && saleTime >= startOfWeek.getTime()) match = true;
      else if (filter === "month" && saleTime >= startOfMonth) match = true;

      if (match) {
        sales += s.totalAmount || 0;
        profit += s.totalProfit || 0;
        ordersCount += 1;
      }
    });

    return { sales, profit, ordersCount };
  }, [data, filter]);

  if (isLoading) return <Loader />;
  if (isError || !data) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load dashboard"
          message="Check your connection and pull down to retry."
        />
      </View>
    );
  }

  const t = data.totals || {};
  const isProfit = filteredMetrics.profit >= 0;
  const currentFilterLabel = FILTER_OPTIONS.find((f) => f.id === filter)?.label;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 14, paddingBottom: 35 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <Image source={require("../assets/logo-mark.png")} style={styles.mark} resizeMode="contain" />
          <View>
            <Text style={styles.shopName}>Anwar Shoes</Text>
            <Text style={styles.tagline}>Dashboard</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.filterBtn}
          activeOpacity={0.8}
          onPress={() => setShowFilterDropdown(true)}
        >
          <Ionicons name="funnel-outline" size={12} color={colors.primary} />
          <Text style={styles.filterBtnText}>{currentFilterLabel}</Text>
          <Ionicons name="chevron-down" size={12} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Dropdown Modal */}
      <Modal visible={showFilterDropdown} transparent animationType="fade" onRequestClose={() => setShowFilterDropdown(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setShowFilterDropdown(false)}>
          <View style={[styles.dropdownMenu, { top: insets.top + 50 }]}>
            {FILTER_OPTIONS.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.dropdownItem, filter === item.id && { backgroundColor: colors.primarySoft }]}
                onPress={() => {
                  setFilter(item.id);
                  setShowFilterDropdown(false);
                }}
              >
                <Ionicons name={item.icon} size={15} color={filter === item.id ? colors.primaryDark : colors.textMuted} />
                <Text style={[styles.dropdownItemText, filter === item.id && { color: colors.primaryDark, fontWeight: "700" }]}>
                  {item.label}
                </Text>
                {filter === item.id && <Ionicons name="checkmark" size={15} color={colors.primary} style={{ marginLeft: "auto" }} />}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Mini Hero Card */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>{isProfit ? "Net Profit" : "Net Loss"} • {currentFilterLabel}</Text>
          <Text style={styles.heroValue}>{money(Math.abs(filteredMetrics.profit))}</Text>
        </View>
        <View style={styles.heroBottomRow}>
          <View style={styles.heroStat}>
            <Text style={styles.heroSmallLabel}>Sales</Text>
            <Text style={styles.heroSmallValue}>{money(filteredMetrics.sales)}</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroStat}>
            <Text style={styles.heroSmallLabel}>Purchases (All)</Text>
            <Text style={styles.heroSmallValue}>{money(t.totalPurchaseAmount)}</Text>
          </View>
        </View>
      </View>

      {/* Compact Stat Cards Grid */}
      <View style={styles.grid}>
        <StatCard
          label={filter === "all" ? "Sales Orders" : `${currentFilterLabel}`}
          value={filter === "all" ? t.totalOrders || 0 : filteredMetrics.ordersCount}
          icon="receipt-outline"
          accent={colors.primary}
          soft={colors.primarySoft}
        />
        <StatCard
          label="Purchase Bills"
          value={t.totalPurchaseBills || 0}
          icon="cart-outline"
          accent={colors.warning}
          soft={colors.warningSoft}
        />
        <StatCard
          label="Products"
          value={t.productCount || 0}
          icon="cube-outline"
          accent={colors.info}
          soft={colors.infoSoft}
        />
        <StatCard
          label="Vendors"
          value={t.vendorCount || 0}
          icon="briefcase-outline"
          accent={colors.success}
          soft={colors.successSoft}
        />
      </View>

      {/* Sleek Horizontal Low Stock Pills */}
      {data.lowStockProducts?.length > 0 && (
        <View style={styles.sectionWrap}>
          <SectionHeader icon="alert-circle-outline" title="Low Stock Warning" count={`${data.lowStockProducts.length} items`} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
            {data.lowStockProducts.map((p) => (
              <View key={p._id} style={styles.lowStockPill}>
                <View style={styles.pillDot} />
                <Text style={styles.pillName} numberOfLines={1}>{p.name}</Text>
                <View style={styles.pillBadge}>
                  <Text style={styles.pillBadgeText}>{p.stockQuantity} left</Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Unified Group List: Recent Sales */}
      <View style={styles.sectionWrap}>
        <SectionHeader icon="cash-outline" title="Recent Sales" />
        <View style={styles.groupCard}>
          {data.recentSales?.length ? (
            data.recentSales.slice(0, 4).map((s, idx) => {
              const up = s.totalProfit >= 0;
              const isLast = idx === Math.min(data.recentSales.length, 4) - 1;
              return (
                <View key={s._id} style={[styles.listItem, isLast && styles.noBorder]}>
                  <View style={styles.itemAvatar}>
                    <Ionicons name="arrow-up-circle-outline" size={18} color={colors.success} />
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{s.customerName}</Text>
                    <Text style={styles.itemSubtitle}>{formatDate(s.saleDate)}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.itemAmount}>{money(s.totalAmount)}</Text>
                    <Text style={[styles.itemSubAmount, { color: up ? colors.success : colors.danger }]}>
                      {up ? "+" : "-"}{money(Math.abs(s.totalProfit))}
                    </Text>
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>No sales recorded yet.</Text>
          )}
        </View>
      </View>

      {/* Unified Group List: Recent Purchases */}
      <View style={styles.sectionWrap}>
        <SectionHeader icon="cart-outline" title="Recent Purchases" />
        <View style={styles.groupCard}>
          {data.recentPurchases?.length ? (
            data.recentPurchases.slice(0, 3).map((p, idx) => {
              const isLast = idx === Math.min(data.recentPurchases.length, 3) - 1;
              return (
                <View key={p._id} style={[styles.listItem, isLast && styles.noBorder]}>
                  <View style={[styles.itemAvatar, { backgroundColor: colors.warningSoft }]}>
                    <Ionicons name="arrow-down-circle-outline" size={18} color={colors.warning} />
                  </View>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{p.vendor?.name || "Deleted Vendor"}</Text>
                    <Text style={styles.itemSubtitle}>{formatDate(p.purchaseDate)}</Text>
                  </View>
                  <Text style={styles.itemAmount}>{money(p.totalAmount)}</Text>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>No purchases recorded yet.</Text>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { width: 34, height: 28 },
  shopName: { color: colors.text, fontSize: 16, fontWeight: "800" },
  tagline: { color: colors.textMuted, fontSize: 11 },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    ...shadow,
  },
  filterBtnText: { color: colors.primaryDark, fontSize: 11, fontWeight: "700" },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.15)" },
  dropdownMenu: {
    position: "absolute",
    right: 14,
    width: 150,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 4,
    ...shadow,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  dropdownItemText: { color: colors.text, fontSize: 12, fontWeight: "600" },

  hero: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 8,
    ...shadow,
  },
  heroTop: { marginBottom: 8 },
  heroLabel: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "600" },
  heroValue: { color: colors.white, fontSize: 24, fontWeight: "800", marginTop: 2 },
  heroBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.2)",
  },
  heroStat: { flex: 1 },
  heroDivider: { width: 1, height: 22, backgroundColor: "rgba(255,255,255,0.25)", marginHorizontal: 8 },
  heroSmallLabel: { color: "rgba(255,255,255,0.8)", fontSize: 10 },
  heroSmallValue: { color: colors.white, fontSize: 13, fontWeight: "700", marginTop: 1 },

  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 4 },

  sectionWrap: { marginTop: 10 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  sectionHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 5 },
  sectionTitle: { color: colors.text, fontSize: 13, fontWeight: "800" },
  sectionCount: { color: colors.danger, fontSize: 11, fontWeight: "700" },

  horizontalScroll: { gap: 8, paddingBottom: 4 },
  lowStockPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingVertical: 6,
    paddingHorizontal: 10,
    gap: 6,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.danger },
  pillName: { color: colors.text, fontSize: 12, fontWeight: "600", maxWidth: 130 },
  pillBadge: { backgroundColor: colors.dangerSoft, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 10 },
  pillBadgeText: { color: colors.danger, fontSize: 10, fontWeight: "700" },

  groupCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    ...shadow,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  noBorder: { borderBottomWidth: 0 },
  itemAvatar: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.successSoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  itemTitle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  itemSubtitle: { color: colors.textMuted, fontSize: 10, marginTop: 1 },
  itemAmount: { color: colors.text, fontSize: 13, fontWeight: "800" },
  itemSubAmount: { fontSize: 10, fontWeight: "700", marginTop: 1 },
  emptyText: { color: colors.textMuted, fontSize: 12, paddingVertical: 14, textAlign: "center" },
});