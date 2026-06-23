# wooj-tokens

The single source of truth for the Wooj design system. One `tokens.json` →
generated `WoojTokens.swift` (apps) and `tokens.css` (web), so native and web
can never drift.

```
tokens.json                         ← edit here (the only hand-authored file)
build.mjs                           ← zero-dependency generator
Sources/WoojTokens/WoojTokens.swift ← GENERATED — SwiftUI, iOS + macOS
dist/tokens.css                     ← GENERATED — CSS custom properties
Package.swift                       ← exposes the `WoojTokens` SPM library
```

## Regenerate

```sh
make tokens        # or: node build.mjs  /  npm run tokens
```

Only `tokens.json` is hand-edited. The Swift and CSS are build artifacts
(committed, so consumers never run the generator).

## Use it in an app (two ways)

**Quick test —** drag `Sources/WoojTokens/WoojTokens.swift` into any target and:

```swift
import SwiftUI   // WoojTokens types are already in the module

ZStack {
    WoojColor.ground.ignoresSafeArea()
    VStack(spacing: WoojSpace.md) {
        Text("Step away from the noise.").woojStyle(WoojType.title)
        Text("Begin").padding(.horizontal, WoojSpace.lg).padding(.vertical, WoojSpace.sm)
            .background(WoojColor.clay, in: Capsule())
            .foregroundStyle(WoojColor.onClay)
        HStack(spacing: WoojSpace.xs) {
            ForEach(Array(WoojSticky.all.enumerated()), id: \.offset) { _, c in
                RoundedRectangle(cornerRadius: WoojRadius.sm).fill(c).frame(width: 36, height: 36)
            }
        }
    }
    .foregroundStyle(WoojColor.ink)
}
```

**Real —** add the package via local path and `import WoojTokens`:

```swift
// in the app's Package.swift (or Xcode › Add Local Package)
.package(path: "../wooj-tokens")
```

## Use it on web

```css
@import "@wooj/tokens/tokens.css";

.note { background: var(--wooj-sticky-butter); border-radius: var(--wooj-radius-md); }
.btn  { background: var(--wooj-clay); color: var(--wooj-on-clay); }
body  { background: var(--wooj-ground); color: var(--wooj-ink); }
```

## What's in here

- **color** — surfaces (ground / surface / paper), the ink ramp, hairline, and
  the clay accent (+ amber alternate).
- **sticky** — the StickySync note range (`WoojSticky.all`).
- **space** — 4 / 8-pt scale (`xxs`…`huge`).
- **radius** — `sm` 8 · `md` 12 · `lg` 16 · `pill`.
- **type** — roles (display, title, heading, reading, body, label, caption,
  mono) with family, size, line height, weight, tracking.
- **measure** — max reading width (ch).
- **motion** — `WoojMotion` springs/curves (`settle`, `calm`), each exposing a
  ready SwiftUI `.animation` plus raw params for AppKit (`NSAnimationContext`).

## Notes

- Colors are emitted as SwiftUI `Color` (works on iOS + macOS). Fonts use
  `Font.custom` with system fallback. Charter (`reading`) is a macOS system font;
  Geist / Geist Mono (and Charter on iOS) fall back to system until bundled.
- Dynamic Type, materials, and motion live in the **WoojUI** component layer that
  will sit on top of these tokens — not here. Tokens are values only.
