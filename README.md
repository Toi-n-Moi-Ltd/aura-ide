# Aura IDE

A professional desktop IDE for the **Aura Intent-Oriented Programming Language**. Write programs in natural English, see them compile in real time, and explore the full language documentation — all within a sleek, modern interface.

**Author: Arun Asok**

![Aura IDE](https://img.shields.io/badge/Aura_IDE-v3.0.0-10b981?style=for-the-badge&logo=electron&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-macOS%20•%20Windows%20•%20Linux-blue?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

---

## Features

### ⌘ Code Editor
- **Monaco Editor** with custom Aura syntax highlighting
- Natural-language-aware editing with intelligent code suggestions
- Dark theme designed specifically for Aura's intent-oriented syntax

### ◎ Compiler Panel
- **5-stage pipeline visualiser** — inspect how your statements are normalised, parsed, scored, emitted, and executed
- Step through Normalisation → Intent Parsing → IR Emission → Type Checking → Execution
- Real-time pipeline inspection for any single statement

### 📖 Documentation Viewer
- **9 built-in documentation guides** accessible directly within the IDE:
  - Getting Started, User Guide, Training Manual, CLI Reference
  - Language Reference, Standard Library, Technical Architecture
  - Best Practices, Contributing
- Markdown rendering with syntax-highlighted code blocks

### ⚙ Settings
- Configurable Python binary path (for environments with multiple Python versions)
- Full keyboard shortcut reference

### Console
- Integrated output console with colour-coded streams:
  - **stdout** (white), **stderr** (red), **system** (grey/italic)
- Auto-scrolling, clearable, and resizeable via drag handle

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘ 1` | Switch to Editor |
| `⌘ 2` | Switch to Compiler |
| `⌘ 3` | Switch to Docs |
| `⌘ 4` | Switch to Settings |
| `⌘ ↵` | Run Script |

---

## Prerequisites

Before using Aura IDE, you need the **Aura Language** compiler installed:

```bash
# Option 1: Install from pip
pip install aura-lang

# Option 2: Clone and install from source
git clone https://github.com/arun2030/Aura-Language.git
cd Aura-Language
pip install -e .
```

**Requirements:**
- **Node.js** ≥ 18
- **Python** ≥ 3.10
- **Aura Language** compiler (`aura-lang` package or source checkout)

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/arun2030/aura-ide.git
cd aura-ide
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run in Development Mode

**Web mode** (browser, recommended for development):
```bash
npm run dev
```
This starts both the Vite dev server (http://localhost:5173) and the Express backend API server (http://localhost:3456) concurrently.

**Electron mode** (desktop app):
```bash
npm run dev:electron
```
This starts Vite, waits for it to be ready, then launches the Electron window.

### 4. Build for Production

```bash
# Build the web frontend
npm run build

# Package as a desktop app (macOS + Windows)
npm run package
```

---

## Architecture

```
aura-ide/
├── main.cjs              # Electron main process (window, IPC handlers)
├── preload.cjs            # Electron preload (context bridge for IPC)
├── server.cjs             # Express dev API server (web-mode fallback)
├── vite.config.ts         # Vite config with Tailwind CSS + API proxy
├── index.html             # App entry point
├── src/
│   ├── main.tsx           # React entry point
│   ├── App.tsx            # Main IDE shell (sidebar, panels, console)
│   ├── App.css            # Component-specific styles
│   ├── index.css          # Global styles (glassmorphism, animations)
│   ├── auraApi.ts         # Compiler bridge (Electron IPC / HTTP fallback)
│   ├── components/
│   │   ├── AuraEditor.tsx     # Monaco editor with Aura tokenizer
│   │   ├── CompilerPanel.tsx  # 5-stage pipeline visualiser
│   │   └── AuraDocs.tsx       # Documentation viewer
│   ├── docs/              # Bundled Aura documentation (9 guides)
│   └── assets/            # Icons and images
├── public/                # Static assets (favicon, icons)
├── package.json
├── tsconfig.json
└── eslint.config.js
```

### How It Works

The IDE communicates with the Aura compiler through a **dual-mode bridge** (`auraApi.ts`):

- **Electron mode**: Uses IPC (`ipcMain.handle` / `ipcRenderer.invoke`) to spawn the Aura compiler directly as a child process. Output is streamed live via IPC events.
- **Web mode**: Falls back to an Express HTTP server (`server.cjs`) that exposes the same API at `POST /api/run` and `POST /api/inspect`. Vite proxies `/api` requests to the backend.

Both modes support:
- `runAuraScript` — execute a full `.aura` script with streaming stdout/stderr
- `compileInspect` — inspect a single statement through the 5-stage pipeline (returns JSON)

The Aura compiler is resolved relative to the IDE directory at `../Aura Language/aura.py`.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Tailwind CSS 4 |
| **Editor** | Monaco Editor (`@monaco-editor/react`) |
| **Desktop** | Electron 41 |
| **Build** | Vite 8, `electron-builder` |
| **Backend** | Express 5 (dev mode only) |
| **Compiler** | Aura Language v3.0.0 (Python) |

---

## Related Projects

- **[Aura Language](https://github.com/arun2030/Aura-Language)** — The Aura compiler, REPL, standard library, and language documentation.

---

## License

MIT License. Created and authored by **Arun Asok**.
