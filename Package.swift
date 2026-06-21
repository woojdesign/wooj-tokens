// swift-tools-version: 5.9
import PackageDescription

// WoojTokens — the generated token layer (colors, spacing, radii, text styles).
// Consume it from an app by adding this package via a local path:
//     .package(path: "../wooj-tokens")
// then `import WoojTokens`. Or just drag Sources/WoojTokens/WoojTokens.swift
// straight into a target to try it immediately.
let package = Package(
    name: "WoojTokens",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [
        .library(name: "WoojTokens", targets: ["WoojTokens"]),
    ],
    targets: [
        .target(name: "WoojTokens", path: "Sources/WoojTokens"),
    ]
)
