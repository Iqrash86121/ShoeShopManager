import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Animated, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import colors from "../theme/colors";

const AlertContext = createContext(null);

const TYPES = {
  success: { icon: "checkmark-circle", color: colors.success, soft: colors.successSoft },
  error: { icon: "close-circle", color: colors.danger, soft: colors.dangerSoft },
  warning: { icon: "warning", color: colors.warning, soft: colors.warningSoft },
  info: { icon: "information-circle", color: colors.info, soft: colors.infoSoft },
  confirm: { icon: "help-circle", color: colors.primary, soft: colors.primarySoft },
};

/**
 * Branded replacement for Alert.alert.
 *   const alert = useAlert();
 *   alert.success("Saved", "Vendor added.", () => navigation.goBack());
 *   alert.error("Oops", "Something failed.");
 *   alert.confirm({ title, message, confirmText: "Delete", destructive: true, onConfirm });
 */
export function AlertProvider({ children }) {
  const [config, setConfig] = useState(null);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (config) {
      anim.setValue(0);
      Animated.spring(anim, { toValue: 1, friction: 8, tension: 90, useNativeDriver: true }).start();
    }
  }, [config, anim]);

  const dismiss = useCallback(
    (afterClose) => {
      Animated.timing(anim, { toValue: 0, duration: 140, useNativeDriver: true }).start(() => {
        setConfig(null);
        if (typeof afterClose === "function") afterClose();
      });
    },
    [anim]
  );

  const show = useCallback((opts) => setConfig({ type: "info", cancelable: true, ...opts }), []);

  const api = useMemo(() => {
    const simple = (type) => (title, message, onClose) =>
      show({ type, title, message, buttons: [{ text: "OK", onPress: onClose }] });
    return {
      show,
      success: simple("success"),
      error: simple("error"),
      warning: simple("warning"),
      info: simple("info"),
      confirm: ({ title, message, confirmText = "Confirm", cancelText = "Cancel", destructive = false, onConfirm }) =>
        show({
          type: destructive ? "warning" : "confirm",
          title,
          message,
          buttons: [
            { text: cancelText, style: "cancel" },
            { text: confirmText, style: destructive ? "danger" : "primary", onPress: onConfirm },
          ],
        }),
    };
  }, [show]);

  const meta = TYPES[config?.type] || TYPES.info;
  const buttons = config?.buttons?.length ? config.buttons : [{ text: "OK" }];
  const fade = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: "clamp" });
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });

  const buttonColor = (b) => {
    if (b.style === "danger") return colors.danger;
    if (config?.type === "error") return colors.danger;
    return colors.primary;
  };

  return (
    <AlertContext.Provider value={api}>
      {children}
      <Modal
        visible={!!config}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => config?.cancelable && dismiss()}
      >
        <Animated.View style={[styles.backdrop, { opacity: fade }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => config?.cancelable && dismiss()} />
          <Animated.View style={[styles.card, { opacity: fade, transform: [{ scale }] }]}>
            <View style={[styles.iconWrap, { backgroundColor: meta.soft }]}>
              <Ionicons name={meta.icon} size={38} color={meta.color} />
            </View>
            {!!config?.title && <Text style={styles.title}>{config.title}</Text>}
            {!!config?.message && <Text style={styles.message}>{config.message}</Text>}

            <View style={[styles.buttons, buttons.length === 1 && { flexDirection: "column" }]}>
              {buttons.map((b, i) => {
                const isCancel = b.style === "cancel";
                return (
                  <TouchableOpacity
                    key={i}
                    activeOpacity={0.85}
                    onPress={() => dismiss(b.onPress)}
                    style={[
                      styles.btn,
                      isCancel
                        ? { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border }
                        : { backgroundColor: buttonColor(b) },
                    ]}
                  >
                    <Text style={[styles.btnText, isCancel && { color: colors.text }]}>{b.text}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>
        </Animated.View>
      </Modal>
    </AlertContext.Provider>
  );
}

export const useAlert = () => useContext(AlertContext);

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.overlay, alignItems: "center", justifyContent: "center", padding: 28 },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  iconWrap: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", marginBottom: 14 },
  title: { fontSize: 18, fontWeight: "800", color: colors.text, textAlign: "center" },
  message: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginTop: 8, lineHeight: 20 },
  buttons: { flexDirection: "row", gap: 10, marginTop: 22, width: "100%" },
  btn: { flex: 1, paddingVertical: 13, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontSize: 15, fontWeight: "700" },
});
