import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import colors, { shadow } from "../theme/colors";
import InputField from "../components/InputField";
import PrimaryButton from "../components/PrimaryButton";
import { useAuth } from "../context/AuthContext";
import { useAlert } from "../context/AlertContext";
import { useChangePassword } from "../hooks/useAuthApi";
import { getErrorMessage } from "../utils/format";

export default function SettingsScreen() {
  const { admin } = useAuth();
  const alert = useAlert();
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return alert.warning("Missing details", "Please fill in all three password fields.");
    }
    if (newPassword.length < 6) {
      return alert.warning("Password too short", "Your new password must be at least 6 characters long.");
    }
    if (newPassword !== confirmPassword) {
      return alert.warning("Passwords don't match", "The new password and confirmation must be the same.");
    }
    if (newPassword === currentPassword) {
      return alert.warning("Choose a different password", "Your new password must be different from the current one.");
    }

    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword("");
          setNewPassword("");
          setConfirmPassword("");
          alert.success("Password updated", "Your password has been changed successfully.");
        },
        onError: (err) => alert.error("Could not update password", getErrorMessage(err)),
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <View style={styles.account}>
        <Text style={styles.accountLabel}>Account</Text>
        <Text style={styles.accountName}>{admin?.name || "Admin"}</Text>
        <Text style={styles.accountUser}>@{admin?.username}</Text>
      </View>

      <Text style={styles.sectionTitle}>Change password</Text>
      <InputField label="Current password" icon="lock-closed-outline" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Enter current password" secureTextEntry />
      <InputField label="New password" icon="key-outline" value={newPassword} onChangeText={setNewPassword} placeholder="At least 6 characters" secureTextEntry />
      <InputField label="Confirm new password" icon="key-outline" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter new password" secureTextEntry />
      <PrimaryButton title="Update Password" icon="shield-checkmark-outline" onPress={handleChangePassword} loading={changePassword.isPending} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  account: { backgroundColor: colors.surface, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 22, ...shadow },
  accountLabel: { color: colors.textFaint, fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  accountName: { color: colors.text, fontSize: 20, fontWeight: "800", marginTop: 6 },
  accountUser: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "800", marginBottom: 12 },
});
