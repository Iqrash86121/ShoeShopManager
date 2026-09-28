import React, { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";

/**
 * Dropdown that opens a searchable bottom sheet.
 * subtitleFn(item) can return a second line (e.g. stock and cost for products).
 */
export default function SelectField({
  label,
  items = [],
  selectedId,
  onSelect,
  placeholder = "Select",
  valueKey = "_id",
  labelKey = "name",
  subtitleFn,
  allowClear,
  emptyText = "Nothing to select yet",
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = items.find((i) => i[valueKey] === selectedId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => String(i[labelKey]).toLowerCase().includes(q));
  }, [items, query, labelKey]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TouchableOpacity style={styles.box} activeOpacity={0.8} onPress={() => setOpen(true)}>
        <Text style={[styles.value, !selected && { color: colors.textFaint }]} numberOfLines={1}>
          {selected ? selected[labelKey] : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="slide" onRequestClose={close} statusBarTranslucent>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} />
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{label || placeholder}</Text>
            {items.length > 6 && (
              <View style={styles.search}>
                <Ionicons name="search" size={16} color={colors.textFaint} />
                <TextInput
                  style={styles.searchInput}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search"
                  placeholderTextColor={colors.textFaint}
                />
              </View>
            )}
            <FlatList
              data={filtered}
              keyExtractor={(item) => item[valueKey]}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                allowClear && selectedId ? (
                  <TouchableOpacity
                    style={styles.option}
                    onPress={() => {
                      onSelect("");
                      close();
                    }}
                  >
                    <Text style={[styles.optionText, { color: colors.danger }]}>Clear selection</Text>
                  </TouchableOpacity>
                ) : null
              }
              ListEmptyComponent={<Text style={styles.empty}>{items.length ? "No matches" : emptyText}</Text>}
              renderItem={({ item }) => {
                const active = item[valueKey] === selectedId;
                return (
                  <TouchableOpacity
                    style={[styles.option, active && { backgroundColor: colors.primarySoft }]}
                    onPress={() => {
                      onSelect(item[valueKey]);
                      close();
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optionText}>{item[labelKey]}</Text>
                      {subtitleFn ? <Text style={styles.optionSub}>{subtitleFn(item)}</Text> : null}
                    </View>
                    {active ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
                  </TouchableOpacity>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textMuted, fontSize: 13, fontWeight: "600", marginBottom: 6 },
  box: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  value: { flex: 1, color: colors.text, fontSize: 15, marginRight: 8 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginTop: 10, marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: "800", color: colors.text, marginBottom: 10 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  searchInput: { flex: 1, color: colors.text, paddingVertical: 10, fontSize: 14 },
  option: { flexDirection: "row", alignItems: "center", paddingVertical: 13, paddingHorizontal: 10, borderRadius: 10 },
  optionText: { color: colors.text, fontSize: 15, fontWeight: "600" },
  optionSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  empty: { color: colors.textMuted, textAlign: "center", padding: 24 },
});
