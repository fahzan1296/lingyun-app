# Changelog

## [Unreleased]

### Changed
- CI builds Windows and Linux for x64/ARM64 plus an Android APK, with macOS support removed.


## [1.00.0] - 2026-12-30

### Added
- Cross-platform Lingyun desktop app (Tauri v2 + React)
- In-browser LY-Net v1 (.ly1) NNUE engine via Web Worker
- Polyglot opening book (`Perfect2023.bin`)
- Model Studio: load local `.ly1` weights or fetch from GitHub Releases
- Analysis tools: eval graph, threat inspector, position editor, MultiPV
- Local PGN game archive
- PWA install support
- CI workflow building Windows, Linux, macOS bundles on tag push
