# ADB Utility

<p align="center">
  <strong>A terminal-based tool for managing Android devices via ADB</strong><br>
  Build, install, and manage APKs across multiple devices from a single TUI.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue" alt="Version">
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/node-%3E%3E%3D14-brightgreen" alt="Node.js">
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey" alt="Platform">
</p>

---

## Features

- **Device Management** — Add, edit, remove, and connect to Android devices via ADB
- **Auto-discovery** — Detects connected ADB devices automatically
- **Gradle Integration** — Parses `build.gradle` / `build.gradle.kts` for flavors and variants
- **Multi-flavor Builds** — Supports multiple flavor dimensions (e.g., version × auth × device)
- **Build & Install** — Build debug/release APKs and install on multiple devices at once
- **Logcat Viewer** — Stream logcat output from connected devices
- **Wipe & Reinstall** — Uninstall previous data before installing
- **Auto-launch** — Opens the app on devices after successful install
- **Real-time Build Output** — Streams Gradle build progress in real-time
- **Multi-language** — English, Portuguese, Spanish, Japanese, Chinese, Italian

## Screenshots

```
┌─ ADB Utility ─────────────────────────────┐
│                                            │
│  Menu Principal                            │
│  ┌──────────────────────────────────────┐  │
│  │ Dispositivos (conectados: 2)         │  │
│  │ Flavors (atual: neoRedMacAddressTv)  │  │
│  │ Projetos (ativo: UniTV)              │  │
│  │ Buildar e instalar (debug)           │  │
│  │ Ver Logcat do app                    │  │
│  │ Sair                                 │  │
│  └──────────────────────────────────────┘  │
│  Enter: selecionar | Espaco: marcar | q:.. │
└────────────────────────────────────────────┘
```

## Prerequisites

- **Node.js** >= 14
- **ADB** installed and in your PATH
- **Android SDK** / Gradle wrapper (`gradlew`) in your projects

## Installation

```bash
git clone https://github.com/your-username/adbUtility.git
cd adbUtility
npm install
```

## Usage

```bash
npm start
```

### Navigation

| Key | Action |
|-----|--------|
| `↑` / `↓` | Navigate lists |
| `Enter` | Select / Confirm |
| `Space` | Toggle device selection |
| `e` | Edit item |
| `r` | Remove item |
| `Esc` | Back / Cancel |
| `q` | Quit |

### Workflow

1. **Add a project** — Go to Projects and register your Android project path
2. **Select a flavor** — Go to Flavors to pick a build variant
3. **Connect devices** — Go to Devices to add or select ADB-connected devices
4. **Build & Install** — Choose a build type (debug/release) and install on all selected devices

### Install Options

| Option | Description |
|--------|-------------|
| Build and install (debug) | Always builds, uses debug signing |
| Build and install (release) | Always builds, uses release signing |
| Install (debug) | Uses existing debug APK, builds only if missing |
| Install (release) | Uses existing release APK, builds only if missing |

## Project Structure

```
adbUtility/
├── src/
│   ├── adb/              # ADB commands (connect, install, logcat)
│   ├── config/           # Settings and device/project persistence
│   ├── gradle/           # Gradle parsing and build execution
│   ├── i18n/             # Internationalization (6 languages)
│   └── ui/               # Terminal UI (blessed-based)
│       ├── components/   # Reusable UI components (popup, footer)
│       └── pages/        # Application pages
├── tests/                # Unit tests (Jest)
├── data/                 # Runtime data (devices, projects, settings)
└── package.json
```

## Supported Languages

| Language | Code | Status |
|----------|------|--------|
| English | `en` | Default |
| Português | `pt` | Complete |
| Español | `es` | Complete |
| 日本語 | `ja` | Complete |
| 中文 | `zh` | Complete |
| Italiano | `it` | Complete |

## Testing

```bash
npm test
```

```
Test Suites: 3 passed, 3 total
Tests:       45 passed, 45 total
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Adding a New Language

1. Create a new JSON file in `src/i18n/` (e.g., `fr.json`)
2. Copy the keys from `src/i18n/en.json` and translate
3. Register the locale in `src/i18n/index.js`
4. Add the language option in `src/ui/pages/languagePage.js`

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

You are free to use, modify, and distribute this software, provided that the original copyright notice and attribution are preserved.

## Acknowledgments

- [blessed](https://github.com/chjj/blessed) — Terminal UI library for Node.js
- [Android Debug Bridge (ADB)](https://developer.android.com/tools/adb) — Android device communication tool

---

<p align="center">
  Made with care for Android developers who live in the terminal.
</p>
