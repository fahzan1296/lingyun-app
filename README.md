<div align="center">

# Lingyun

**Local cross-platform chess workstation & LY-Net v1 (.ly1) NNUE analysis studio**

[![Release](https://img.shields.io/github/v/release/fahzan1296/lingyun-app?style=flat-square)](https://github.com/fahzan1296/lingyun-app/releases)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg?style=flat-square)](LICENSE)

Play · Analyze · Train models — fully offline on **Windows**, **Linux**, **macOS**, and **Android**.

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| **LY-Net v1 NNUE** | Custom two-stage cascade neural evaluation in a Web Worker |
| **Threat-Aware FiLM** | Dynamic modulation based on board danger signals |
| **Triple-Head Output** | `eval`, `sharpness`, `uncertainty` |
| **Polyglot Book** | Bundled `Perfect2023.bin` opening book |
| **Model Studio** | Load local `.ly1` weights or fetch from GitHub Releases |
| **Analysis Tools** | Eval graph, threat inspector, position editor, MultiPV |
| **Game Archive** | Save games locally as PGN |
| **PWA + Desktop + Mobile** | Installable web app, Tauri desktop bundles, Capacitor Android APK |

---

## 📦 Downloads

Grab prebuilt binaries from [GitHub Releases](https://github.com/fahzan1296/lingyun-app/releases):

| Platform | Artifacts |
|---|---|
| Windows | `.msi`, NSIS `.exe` installer |
| Linux | `.deb`, `.AppImage` |
| macOS | `.dmg`, `.app` bundle |
| Android | Debug `.apk` (Capacitor build) |

### Model Weights

The flagship model (`lingyun-model.ly1`) is distributed separately:

- Download from [Lingyun Releases](https://github.com/fahzan1296/lingyun/releases/latest/download/lingyun-model.ly1)
- Or load any compatible `.ly1` file inside the app (**Model** tab → *Load Local Model*)

Without a model, the app falls back to built-in PeSTO evaluation.

---

## 🚀 Run Locally

```sh
git clone https://github.com/fahzan1296/lingyun-app.git
cd lingyun-app
npm install --legacy-peer-deps
npm run dev        # http://localhost:3000
```

### Build Desktop App

Requires Rust stable + platform toolchain (see [Tauri prerequisites](https://tauri.app/start/prerequisites/)).

```sh
npm run build
npx tauri build    # produces installers under src-tauri/target/release/bundle/
```

### Build Android APK

Requires JDK 17 + Android SDK.

```sh
npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## 🏗️ Architecture

```
src/            React UI + components
src/engine/     In-browser chess engine (Web Worker), .ly1 loader, Polyglot book
public/         Static assets + Perfect2023.bin
src-tauri/      Tauri v2 desktop shell (Rust)
capacitor.config.ts  Capacitor Android configuration
server.ts       Optional Express server for cloud sync features
```

Engine logic runs entirely client-side — no network required after loading a model.

---

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Conventional Commits welcome.

---

## 📄 License

Distributed under the Apache-2.0 License. See [LICENSE](LICENSE).
