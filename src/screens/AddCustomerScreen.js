import React, { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import { useAlert } from "../context/AlertContext";
import { useCreateCustomer } from "../hooks/useCustomers";
import { getErrorMessage } from "../utils/format";

export default function AddCustomerScreen({ navigation }) {
  const alert = useAlert();
  const createCustomer = useCreateCustomer();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const handleSave = () => {
    if (!name.trim()) return alert.warning("Customer name required", "Please enter the customer's name.");
    createCustomer.mutate(
      { name: name.trim(), phone: phone.trim(), address: address.trim() },
      {
        onSuccess: () => alert.success("Customer added", `${name.trim()} has been saved.`, () => navigation.goBack()),
        onError: (err) => alert.error("Could not save customer", getErrorMessage(err)),
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <InputField label="Customer name *" icon="person-outline" value={name} onChangeText={setName} placeholder="e.g. Ahmed Raza" />
      <InputField label="Phone" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="03xx-xxxxxxx" keyboardType="phone-pad" />
      <InputField label="Address" icon="location-outline" value={address} onChangeText={setAddress} placeholder="Optional" />
      <PrimaryButton title="Save Customer" icon="checkmark" onPress={handleSave} loading={createCustomer.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.bg } });
