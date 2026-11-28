import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Image, Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppNav } from "./nav";
import { colors } from "./theme";

function useKeyboardHeight() {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, (event) => setHeight(event.endCoordinates.height));
    const hide = Keyboard.addListener(hideEvent, () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

type ScrollHandle = ComponentRef<typeof ScrollView>;

export function useScrollAboveKeyboard(ref: RefObject<ScrollHandle | null>, enabled = true) {
  const keyboard = useKeyboardHeight();
  useEffect(() => {
    if (!keyboard || !enabled) return;
    const timer = setTimeout(() => liftFocused(ref), Platform.OS === "ios" ? 40 : 80);
    return () => clearTimeout(timer);
  }, [keyboard, enabled, ref]);
}

function liftFocused(ref: RefObject<ScrollHandle | null>) {
  const input = TextInput.State.currentlyFocusedInput();
  const view = ref.current as (ScrollHandle & {
    scrollResponderScrollNativeHandleToKeyboard?: (node: object, offset?: number, preventNegative?: boolean) => void;
  }) | null;
  if (!input || !view?.scrollResponderScrollNativeHandleToKeyboard) return;
  view.scrollResponderScrollNativeHandleToKeyboard(input, 140, true);
}

export function Screen({
  children,
  onHome,
  action,
  footer,
  scroll = true,
  showOptions = true,
}: {
  children: ReactNode;
  onHome?: () => void;
  action?: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
  showOptions?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const scrollRef = useRef<ScrollHandle>(null);
  useEffect(() => {
    if (!keyboard || !scroll) return;
    const timer = setTimeout(() => liftFocused(scrollRef), Platform.OS === "ios" ? 40 : 80);
    return () => clearTimeout(timer);
  }, [keyboard, scroll]);

  const body = scroll ? (
    <ScrollView
      ref={scrollRef}
      style={styles.fill}
      contentContainerStyle={styles.body}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  ) : (
    <View style={styles.fill}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <View style={styles.top}>
        <Pressable onPress={onHome} disabled={!onHome} style={styles.logoHit}>
          <Image source={require("../assets/logo-mark.png")} style={styles.logo} resizeMode="contain" />
        </Pressable>
        <View style={styles.topActions}>
          {action}
          {showOptions ? <OptionsButton /> : null}
        </View>
      </View>
      <View style={[styles.fill, { marginBottom: keyboard > 0 ? keyboard : insets.bottom }]}>
        {body}
        {footer ? (
          <ScrollView style={styles.footerScroll} contentContainerStyle={styles.footer} keyboardShouldPersistTaps="handled" bounces={false}>
            {footer}
          </ScrollView>
        ) : null}
      </View>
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
  full = false,
}: {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  full?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const scrollRef = useRef<ScrollHandle>(null);
  useEffect(() => {
    if (!keyboard) return;
    const timer = setTimeout(() => liftFocused(scrollRef), Platform.OS === "ios" ? 40 : 80);
    return () => clearTimeout(timer);
  }, [keyboard]);
  return (
    <Modal visible animationType="slide" transparent={!full} onRequestClose={onClose}>
      <View style={[full ? styles.fullWrap : styles.sheetWrap, { marginBottom: keyboard > 0 ? keyboard : 0 }]}>
        {full ? null : <Pressable style={styles.backdrop} onPress={onClose} />}
        <View style={[styles.sheet, { paddingBottom: keyboard > 0 ? 12 : insets.bottom + 16 }, full && styles.sheetFull, full && { paddingTop: insets.top + 12 }]}>
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{title}</Text>
            {onClose ? (
              <Pressable onPress={onClose} style={styles.close}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            ) : null}
          </View>
          <ScrollView
            ref={scrollRef}
            style={full ? styles.fill : styles.sheetScroll}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={styles.sheetBody}
          >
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
  footerScroll: { flexGrow: 0, flexShrink: 1, maxHeight: "58%", borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
  footer: {
    backgroundColor: colors.bg,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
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
  fullWrap: { flex: 1, backgroundColor: colors.bg },
  close: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { color: colors.white, fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
  sheetWrap: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(12,46,34,0.4)" },
  sheet: {
    maxHeight: "86%",
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 16,
    paddingHorizontal: 16,
    overflow: "hidden",
  },
  sheetFull: {
    flex: 1,
    maxHeight: "100%",
    backgroundColor: colors.bg,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sheetTitle: { color: colors.ink, fontSize: 26, fontWeight: "600" },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  sheetBody: { paddingBottom: 8, gap: 10 },
  muted: { color: colors.muted, fontSize: 14 },
});
