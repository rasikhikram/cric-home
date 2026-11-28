import { StyleSheet, type TextStyle } from "react-native";

const REGULAR = "PlusJakartaSans_400Regular";
const SEMI = "PlusJakartaSans_600SemiBold";
const BOLD = "PlusJakartaSans_700Bold";

function face(weight: TextStyle["fontWeight"]) {
  const value = String(weight ?? "");
  if (value === "700" || value === "bold") return BOLD;
  if (value === "500" || value === "600") return SEMI;
  return REGULAR;
}

function isText(style: TextStyle) {
  return (
    style.fontSize != null ||
    style.fontWeight != null ||
    style.letterSpacing != null ||
    style.textTransform != null ||
    style.lineHeight != null ||
    (style.color != null && style.backgroundColor == null && style.flexDirection == null)
  );
}

function withType(style: TextStyle): TextStyle {
  if (!isText(style) || style.fontFamily) return style;
  const weight = String(style.fontWeight ?? "");
  const size = typeof style.fontSize === "number" ? style.fontSize : 0;
  const strong = weight === "600" || weight === "700" || weight === "bold" || weight === "500";
  const next: Record<string, unknown> = { ...style, fontFamily: face(style.fontWeight) };
  const heading = size >= 20 || (strong && (size === 0 || size >= 15) && style.backgroundColor == null);
  if (!style.textTransform && heading) next.textTransform = "capitalize";
  return next as TextStyle;
}

const mark = Symbol.for("crichome.type");
const sheet = StyleSheet as typeof StyleSheet & Record<symbol, boolean>;
if (!sheet[mark]) {
  sheet[mark] = true;
  const create = StyleSheet.create.bind(StyleSheet);
  (StyleSheet as { create: typeof create }).create = ((styles: Record<string, TextStyle>) => {
    const next: Record<string, TextStyle> = {};
    for (const key of Object.keys(styles)) {
      const style = styles[key];
      next[key] = style && typeof style === "object" ? withType(style) : style;
    }
    return create(next);
  }) as typeof StyleSheet.create;
}
