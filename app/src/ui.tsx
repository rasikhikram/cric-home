import { useState, type ReactNode } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppNav } from "./nav";
import { colors } from "./theme";

export function Screen({
  children,
  onHome,
  action,
  footer,
  scroll = true,
}: {
  children: ReactNode;
  onHome?: () => void;
  action?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
}) {
  const body = scroll ? (
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fill}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.top}>
        <Pressable onPress={onHome} disabled={!onHome} style={styles.logoHit}>
          <Image source={require("../assets/logo-mark.png")} style={styles.logo} resizeMode="contain" />
        </Pressable>
        <View style={styles.topActions}>
          {action}
          <OptionsButton />
        </View>
      </View>
      {body}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Field({
  value,
  onChangeText,
  placeholder,
  keyboardType = "default",
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  keyboardType?: "default" | "phone-pad" | "number-pad";
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor="#8A918C"
      keyboardType={keyboardType}
      autoCorrect={false}
      style={styles.field}
    />
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.primary, disabled && styles.disabled]}>
      <Text style={styles.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function QuietButton({ label, onPress, danger = false }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.quiet, danger && styles.danger]}>
      <Text style={[styles.quietText, danger && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

export function Choice({
  label,
  selected,
  onPress,
  disabled = false,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.choice, selected && styles.choiceOn, disabled && styles.disabled]}>
      <Text style={[styles.choiceText, selected && styles.choiceTextOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            {onClose ? (
              <Pressable onPress={onClose}>
                <Text style={styles.muted}>Close</Text>
              </Pressable>
            ) : null}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const menuItems = [
  ["Manage teams", "manageTeams"],
  ["Resume match", "resume"],
  ["Start a new match", "newMatch"],
  ["Load history", "history"],
  ["Backup/Restore", "backup"],
  ["Load match from storage", "storage"],
] as const;

function OptionsButton() {
  const nav = useAppNav();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  if (!nav) return null;

  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={styles.options}>
        <Text style={styles.optionsText}>Options</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.menuBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
          <View style={[styles.menuCard, { marginTop: insets.top + 58 }]}>
            {menuItems.map(([label, key]) => (
              <Pressable
                key={key}
                style={styles.menuItem}
                onPress={() => {
                  setOpen(false);
                  nav[key]();
                }}
              >
                <Text style={styles.menuLabel}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  top: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    backgroundColor: colors.bg,
  },
  logoHit: { paddingVertical: 2 },
  logo: { width: 86, height: 58 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  options: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsText: { color: colors.white, fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
  menuBackdrop: { flex: 1, backgroundColor: "rgba(12, 46, 34, 0.28)", alignItems: "flex-end", paddingRight: 12 },
  menuCard: {
    width: 280,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  menuItem: { paddingVertical: 14, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  menuLabel: { color: colors.ink, fontSize: 14, fontWeight: "700", letterSpacing: 0.4, textTransform: "uppercase" },
  body: { paddingHorizontal: 16, paddingBottom: 28 },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  field: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 16,
  },
  primary: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: colors.white, fontSize: 16, fontWeight: "600" },
  quiet: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  quietText: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  danger: { backgroundColor: colors.wicket, borderColor: colors.wicket },
  dangerText: { color: colors.white },
  choice: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    flex: 1,
  },
  choiceOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  choiceText: { color: colors.ink, fontSize: 15, fontWeight: "600" },
  choiceTextOn: { color: colors.white },
  disabled: { opacity: 0.4 },
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(12,46,34,0.4)" },
  sheet: {
    maxHeight: "86%",
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { color: colors.ink, fontSize: 26, fontWeight: "600" },
  sheetBody: { paddingBottom: 28, gap: 10 },
  muted: { color: colors.muted, fontSize: 14 },
});
