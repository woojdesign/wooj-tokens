// build.mjs — Wooj token generator.
// Zero dependencies (pure Node). Reads tokens.json, writes:
//   • Sources/WoojTokens/WoojTokens.swift   (SwiftUI, iOS + macOS)
//   • dist/tokens.css                        (CSS custom properties)
// Run with:  make tokens   (or: node build.mjs)
//
// This does what Style Dictionary would for a token set this size, with no
// install step. Swap in Style Dictionary later if you want its transforms.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const T = JSON.parse(readFileSync(join(root, "tokens.json"), "utf8"));

// ---- helpers ----
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const kebab = (s) => s.replace(/_/g, "-").toLowerCase();
const trim = (n) => Number(parseFloat(n).toFixed(4)).toString();

function parseHex(hex) {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
    a: h.length >= 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
  };
}
const swiftWeight = (w) =>
  ({ 300: ".light", 400: ".regular", 500: ".medium", 600: ".semibold", 700: ".bold" }[w] ?? ".regular");
const fontStack = (fam) =>
  ({
    Fraunces: "'Fraunces', Georgia, 'Times New Roman', serif",
    Charter: "'Charter', Georgia, serif",
    Apercu: "'Apercu', -apple-system, system-ui, sans-serif",
    ABCDiatypeMono: "'ABC Diatype Mono', ui-monospace, 'SF Mono', Menlo, monospace",
  }[fam] ?? `'${fam}', sans-serif`);

// ---- Swift ----
const S = [];
S.push("// WoojTokens.swift — AUTO-GENERATED from tokens.json. Do not edit by hand.");
S.push("// Regenerate:  make tokens   (or: node build.mjs)");
S.push("//");
S.push("// Pure token values: colors, spacing, radii, and text styles. The WoojUI");
S.push("// component layer wraps these (Dynamic Type, materials, motion).");
S.push("");
S.push("import SwiftUI");
S.push("");

function emitColors(enumName, group) {
  S.push(`public enum ${enumName} {`);
  const keys = [];
  for (const [k, t] of Object.entries(group)) {
    const { r, g, b, a } = parseHex(t.$value);
    if (t.$description) S.push(`    /// ${t.$description} — ${t.$value}`);
    else S.push(`    /// ${t.$value}`);
    S.push(
      `    public static let ${camel(k)} = Color(.sRGB, red: ${trim(r / 255)}, green: ${trim(g / 255)}, blue: ${trim(b / 255)}, opacity: ${trim(a)})`
    );
    keys.push(camel(k));
  }
  return keys;
}

emitColors("WoojColor", T.color);
S.push("}");
S.push("");

const stickyKeys = emitColors("WoojSticky", T.sticky);
S.push(`    /// Every note color, in palette order.`);
S.push(`    public static let all: [Color] = [${stickyKeys.join(", ")}]`);
S.push("}");
S.push("");

S.push("public enum WoojSpace {");
for (const [k, t] of Object.entries(T.space)) S.push(`    public static let ${camel(k)}: CGFloat = ${t.$value}`);
S.push("}");
S.push("");

S.push("public enum WoojRadius {");
for (const [k, t] of Object.entries(T.radius)) S.push(`    public static let ${camel(k)}: CGFloat = ${t.$value}`);
S.push("}");
S.push("");

S.push("public enum WoojMeasure {");
for (const [k, t] of Object.entries(T.measure)) S.push(`    /// ${t.$description ?? ""}`.trimEnd()), S.push(`    public static let ${camel(k)}: CGFloat = ${t.$value}`);
S.push("}");
S.push("");

S.push("/// A text style token: raw values + a convenience fixed-size font.");
S.push("/// WoojUI layers Dynamic Type on top via `relativeTo:`.");
S.push("public struct WoojTextStyle {");
S.push("    public let family: String");
S.push("    public let size: CGFloat");
S.push("    public let lineHeight: CGFloat");
S.push("    public let weight: Font.Weight");
S.push("    public let tracking: CGFloat");
S.push("    /// Extra line spacing to reach `lineHeight` (for SwiftUI `.lineSpacing`).");
S.push("    public var lineSpacing: CGFloat { max(0, lineHeight - size) }");
S.push("    public var font: Font { .custom(family, fixedSize: size).weight(weight) }");
S.push("}");
S.push("");
S.push("public enum WoojType {");
for (const [k, t] of Object.entries(T.type)) {
  const v = t.$value;
  S.push(
    `    public static let ${camel(k)} = WoojTextStyle(family: "${v.fontFamily}", size: ${v.fontSize}, lineHeight: ${v.lineHeight}, weight: ${swiftWeight(v.fontWeight)}, tracking: ${v.letterSpacing ?? 0})`
  );
}
S.push("}");
S.push("");
S.push("public extension Text {");
S.push("    /// Apply a Wooj text style (font, weight, tracking) in one call.");
S.push("    func woojStyle(_ s: WoojTextStyle) -> Text { self.font(s.font).tracking(s.tracking) }");
S.push("}");
S.push("");

// motion — springs + timing curves, exposing a ready SwiftUI Animation plus the
// raw params (so AppKit consumers can rebuild the timing without re-typing them).
S.push("/// A spring motion token: raw params + a ready SwiftUI Animation.");
S.push("public struct WoojSpring {");
S.push("    public let response: Double");
S.push("    public let dampingFraction: Double");
S.push("    public var animation: Animation { .spring(response: response, dampingFraction: dampingFraction) }");
S.push("}");
S.push("");
S.push("/// A timing-curve motion token: raw duration + a ready SwiftUI Animation.");
S.push("public struct WoojTimingCurve {");
S.push("    public let duration: Double");
S.push('    public let curve: String  // "easeInOut" | "easeIn" | "easeOut" | "linear"');
S.push("    public var animation: Animation {");
S.push("        switch curve {");
S.push('        case "easeIn":  return .easeIn(duration: duration)');
S.push('        case "easeOut": return .easeOut(duration: duration)');
S.push('        case "linear":  return .linear(duration: duration)');
S.push("        default:        return .easeInOut(duration: duration)");
S.push("        }");
S.push("    }");
S.push("}");
S.push("");
S.push("public enum WoojMotion {");
for (const [k, t] of Object.entries(T.motion)) {
  const v = t.$value;
  if (v.type === "spring") {
    S.push(`    /// spring(response: ${v.response}, dampingFraction: ${v.dampingFraction})${t.$description ? " — " + t.$description : ""}`);
    S.push(`    public static let ${camel(k)} = WoojSpring(response: ${v.response}, dampingFraction: ${v.dampingFraction})`);
  } else {
    S.push(`    /// ${v.type}(duration: ${v.duration})${t.$description ? " — " + t.$description : ""}`);
    S.push(`    public static let ${camel(k)} = WoojTimingCurve(duration: ${v.duration}, curve: "${v.type}")`);
  }
}
S.push("}");
S.push("");

mkdirSync(join(root, "Sources", "WoojTokens"), { recursive: true });
writeFileSync(join(root, "Sources", "WoojTokens", "WoojTokens.swift"), S.join("\n") + "\n");

// ---- CSS ----
const C = [];
C.push("/* tokens.css — AUTO-GENERATED from tokens.json. Regenerate: make tokens */");
C.push(":root {");
const cssColor = (t) => {
  const { r, g, b, a } = parseHex(t.$value);
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${trim(a)})` : t.$value.slice(0, 7);
};
C.push("  /* color */");
for (const [k, t] of Object.entries(T.color)) C.push(`  --wooj-${kebab(k)}: ${cssColor(t)};`);
C.push("  /* sticky range */");
for (const [k, t] of Object.entries(T.sticky)) C.push(`  --wooj-sticky-${kebab(k)}: ${t.$value};`);
C.push("  /* spacing */");
for (const [k, t] of Object.entries(T.space)) C.push(`  --wooj-space-${kebab(k)}: ${t.$value}px;`);
C.push("  /* radius */");
for (const [k, t] of Object.entries(T.radius)) C.push(`  --wooj-radius-${kebab(k)}: ${k === "pill" ? "9999px" : t.$value + "px"};`);
C.push("  /* type */");
for (const [k, t] of Object.entries(T.type)) {
  const v = t.$value;
  C.push(`  --wooj-type-${kebab(k)}-family: ${fontStack(v.fontFamily)};`);
  C.push(`  --wooj-type-${kebab(k)}-size: ${v.fontSize}px;`);
  C.push(`  --wooj-type-${kebab(k)}-line: ${v.lineHeight}px;`);
  C.push(`  --wooj-type-${kebab(k)}-weight: ${v.fontWeight};`);
  C.push(`  --wooj-type-${kebab(k)}-tracking: ${trim((v.letterSpacing ?? 0) / v.fontSize)}em;`);
}
C.push(`  /* layout */`);
C.push(`  --wooj-measure-reading: ${T.measure.reading.$value}ch;`);
C.push("  /* motion (springs have no native CSS equivalent — raw params exposed for a JS/bezier approximation) */");
for (const [k, t] of Object.entries(T.motion)) {
  const v = t.$value;
  if (v.type === "spring") {
    C.push(`  --wooj-motion-${kebab(k)}-response: ${v.response}s;`);
    C.push(`  --wooj-motion-${kebab(k)}-damping: ${v.dampingFraction};`);
  } else {
    const ease = { easeInOut: "ease-in-out", easeIn: "ease-in", easeOut: "ease-out", linear: "linear" }[v.type] ?? "ease-in-out";
    C.push(`  --wooj-motion-${kebab(k)}-duration: ${Math.round(v.duration * 1000)}ms;`);
    C.push(`  --wooj-motion-${kebab(k)}-ease: ${ease};`);
  }
}
C.push("}");

mkdirSync(join(root, "dist"), { recursive: true });
writeFileSync(join(root, "dist", "tokens.css"), C.join("\n") + "\n");

console.log("✓ wrote Sources/WoojTokens/WoojTokens.swift");
console.log("✓ wrote dist/tokens.css");
