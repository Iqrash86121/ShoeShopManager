import React, { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import colors from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import { useAlert } from "../context/AlertContext";
import { useCreateVendor } from "../hooks/useVendors";
import { getErrorMessage } from "../utils/format";

export default function AddVendorScreen({ navigation }) {
  const alert = useAlert();
  const createVendor = useCreateVendor();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const handleSave = () => {
    if (!name.trim()) return alert.warning("Vendor name required", "Please enter the vendor's name.");
    createVendor.mutate(
      { name: name.trim(), phone: phone.trim(), address: address.trim(), notes: notes.trim() },
      {
        onSuccess: () => alert.success("Vendor added", `${name.trim()} has been saved.`, () => navigation.goBack()),
        onError: (err) => alert.error("Could not save vendor", getErrorMessage(err)),
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
      <InputField label="Vendor name *" icon="briefcase-outline" value={name} onChangeText={setName} placeholder="e.g. Al-Rehman Shoes Supplier" />
      <InputField label="Phone" icon="call-outline" value={phone} onChangeText={setPhone} placeholder="03xx-xxxxxxx" keyboardType="phone-pad" />
      <InputField label="Address" icon="location-outline" value={address} onChangeText={setAddress} placeholder="Shop or city address" />
      <InputField label="Notes" value={notes} onChangeText={setNotes} placeholder="Anything worth remembering (optional)" multiline />
      <PrimaryButton title="Save Vendor" icon="checkmark" onPress={handleSave} loading={createVendor.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.bg } });
