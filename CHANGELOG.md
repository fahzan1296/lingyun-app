# Changelog

## [Unreleased]

### Removed
- Cloud account, Firestore, Parquet upload, and backend API features; archives stay local.
- Duplicate Settings shortcut from the board utility bar.

### Fixed
- Natural piece-move audio and audio unlock on first user gesture.
- GitHub release model downloads now prefer the bundled model and proxy fallback.
- Strict UCI console validation.
- Android PGN export via Filesystem/Share, haptic moves, and hardware Back handling.
- Offline bundled fonts, proper icon sizes, mobile touch/overscroll CSS, and PWA registration.
- Bundled flagship `.ly1` model in desktop and Android CI artifacts.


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
