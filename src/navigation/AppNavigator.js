import React from "react";
import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";

import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from "../screens/DashboardScreen";
import ProductsScreen from "../screens/ProductsScreen";
import AddProductScreen from "../screens/AddProductScreen";
import PurchasesScreen from "../screens/PurchasesScreen";
import AddPurchaseScreen from "../screens/AddPurchaseScreen";
import PurchaseItemScreen from "../screens/PurchaseItemScreen";
import SalesScreen from "../screens/SalesScreen";
import AddSaleScreen from "../screens/AddSaleScreen";
import MoreScreen from "../screens/MoreScreen";
import VendorsScreen from "../screens/VendorsScreen";
import AddVendorScreen from "../screens/AddVendorScreen";
import VendorDetailScreen from "../screens/VendorDetailScreen";
import CustomersScreen from "../screens/CustomersScreen";
import AddCustomerScreen from "../screens/AddCustomerScreen";
import SettingsScreen from "../screens/SettingsScreen";
import PurchaseDetailScreen from "../screens/PurchaseDetailScreen";
import ProductDetailScreen from "../screens/ProductDetailScreen";
import EditProductScreen from "../screens/EditProductScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary },
};

const stackOptions = {
  headerStyle: { backgroundColor: colors.surface },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: "800" },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
};

function PurchasesStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="PurchasesList" component={PurchasesScreen} options={{ title: "Purchases" }} />
      <Stack.Screen name="AddPurchase" component={AddPurchaseScreen} options={{ title: "New Purchase" }} />
      <Stack.Screen name="PurchaseItem" component={PurchaseItemScreen} options={{ title: "Add Item" }} />
      <Stack.Screen
        name="PurchaseDetail"
        component={PurchaseDetailScreen}
        options={({ route }) => ({
          title: route.params?.purchase?.billNumber
            ? `Bill #${route.params.purchase.billNumber}`
            : "Bill Details",
        })}
      />
    </Stack.Navigator>
  );
}

function SalesStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="SalesList" component={SalesScreen} options={{ title: "Sales" }} />
      <Stack.Screen name="AddSale" component={AddSaleScreen} options={{ title: "New Sale" }} />
    </Stack.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="MoreHome" component={MoreScreen} options={{ title: "More" }} />
      <Stack.Screen name="Vendors" component={VendorsScreen} options={{ title: "Vendors" }} />
      <Stack.Screen name="AddVendor" component={AddVendorScreen} options={{ title: "New Vendor" }} />
      <Stack.Screen name="VendorDetail" component={VendorDetailScreen} options={({ route }) => ({ title: route.params?.vendorName || "Vendor" })} />
      <Stack.Screen name="Customers" component={CustomersScreen} options={{ title: "Customers" }} />
      <Stack.Screen name="AddCustomer" component={AddCustomerScreen} options={{ title: "New Customer" }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
      <Stack.Screen name="Products" component={ProductsScreen} options={{ title: "Products" }} />
      <Stack.Screen name="AddProduct" component={AddProductScreen} options={{ title: "New Product" }} />
      <Stack.Screen
        name="ProductDetail"
        component={ProductDetailScreen}
        options={({ route }) => ({ title: route.params?.product?.name || "Product Details" })}
      />
      <Stack.Screen name="EditProduct" component={EditProductScreen} options={{ title: "Edit Product" }} />
    </Stack.Navigator>
  );
}

const icons = {
  DashboardTab: ["grid", "grid-outline"],
  PurchasesTab: ["cart", "cart-outline"],
  SalesTab: ["cash", "cash-outline"],
  MoreTab: ["menu", "menu-outline"],
};

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 64, paddingBottom: 8, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarIcon: ({ focused, color }) => <Ionicons name={icons[route.name][focused ? 0 : 1]} size={22} color={color} />,
      })}
    >
      <Tab.Screen name="DashboardTab" component={DashboardScreen} options={{ title: "Dashboard" }} />
      <Tab.Screen name="PurchasesTab" component={PurchasesStack} options={{ title: "Purchases" }} />
      <Tab.Screen name="SalesTab" component={SalesStack} options={{ title: "Sales" }} />
      <Tab.Screen name="MoreTab" component={MoreStack} options={{ title: "More" }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isBooting } = useAuth();

  if (isBooting) return <Loader />;
  if (!isAuthenticated) return <LoginScreen />;

  return (
    <NavigationContainer theme={navTheme}>
      <MainTabs />
    </NavigationContainer>
  );
}
