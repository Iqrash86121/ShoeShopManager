import React from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors, { shadow } from "../theme/colors";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";

const MENU = [
  { key: "Products", title: "Products", subtitle: "Inventory, colors, sizes and stock", icon: "cube-outline" },
  { key: "Vendors", title: "Vendors", subtitle: "Suppliers and their bill history", icon: "briefcase-outline" },
  { key: "Customers", title: "Customers", subtitle: "Saved customers and their spending", icon: "people-outline" },
  { key: "Settings", title: "Settings", subtitle: "Change your password", icon: "settings-outline" },
];

export default function MoreScreen({ navigation }) {
  const { admin, logout } = useAuth();
  const alert = useAlert();

  const confirmLogout = () =>
    alert.confirm({
      title: "Sign out?",
      message: "You will need to sign in again to use the app.",
      confirmText: "Sign Out",
      destructive: true,
      onConfirm: logout,
    });

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.profile}>
        <Image source={require("../assets/logo-mark.png")} style={styles.mark} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={styles.shop}>Anwar Shoes House</Text>
          <Text style={styles.user}>Signed in as {admin?.name || admin?.username}</Text>
        </View>
      </View>

      {MENU.map((m) => (
        <TouchableOpacity key={m.key} style={styles.item} activeOpacity={0.8} onPress={() => navigation.navigate(m.key)}>
          <View style={styles.iconWrap}>
            <Ionicons name={m.icon} size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.itemTitle}>{m.title}</Text>
            <Text style={styles.itemSub}>{m.subtitle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textFaint} />
        </TouchableOpacity>
      ))}

      <TouchableOpacity style={[styles.item, { marginTop: 10 }]} activeOpacity={0.8} onPress={confirmLogout}>
        <View style={[styles.iconWrap, { backgroundColor: colors.dangerSoft }]}>
          <Ionicons name="log-out-outline" size={22} color={colors.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.itemTitle, { color: colors.danger }]}>Sign out</Text>
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  mark: { width: 60, height: 46 },
  shop: { color: colors.text, fontSize: 18, fontWeight: "800" },
  user: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  iconWrap: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: "center", justifyContent: "center" },
  itemTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  itemSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
});
