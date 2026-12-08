# Serverless Workflow Builder

A **Visual Studio Code extension** (also works in **Cursor**) that provides a visual drag-and-drop editor for [Serverless Workflow](https://serverlessworkflow.io/) `*.sw.json` files. The same React + React Flow UI powers the extension webview and an optional browser build for local development.

[![VS Code](https://img.shields.io/badge/VS%20Code-Extension-007ACC?logo=visualstudiocode)](https://code.visualstudio.com/)
[![React](https://img.shields.io/badge/React-18.2.0-blue?logo=react)](https://reactjs.org/)
[![React Flow](https://img.shields.io/badge/React%20Flow-11.10.4-purple?logo=react)](https://reactflow.dev/)
[![License](https://img.shields.io/badge/License-ISC-green.svg)](LICENSE)

## Based on

This extension and its React webview are derived from the upstream **Serverless Workflow Builder** web application:

- Repository: [https://github.com/Kshitiz1403/serverless-workflow-builder](https://github.com/Kshitiz1403/serverless-workflow-builder)

## What it does

- Registers a **custom editor** for `*.sw.json` workflows.
- Keeps the on-disk JSON in sync with the canvas; save with **`Ctrl+S` / `Cmd+S`** (no separate “export to file” step in the extension).
- Reuses the full visual editor: nodes, switch conditions, import helpers, undo/redo, and workspace operations where configured.

**Try it in the browser (optional):** [GitHub Pages demo](https://kshitiz1403.github.io/serverless-workflow-builder) — useful for quick trials; the **supported product surface is the editor in VS Code / Cursor**.

## Features

### Visual workflow design

- **Drag & drop**: Node-based workflow creation on a canvas
- **Connections**: Link states with handles; condition labels on switch branches
- **Auto-layout**: Sensible positioning when importing existing JSON

### Node types

- **Start** — entry points and workflow metadata
- **Operation** — functions, actions, retries, timeouts
- **Switch** — data and event conditions with default paths
- **Event** — event-driven transitions
- **End** — termination and outputs

### File & workflow workflow

- **Open `*.sw.json`** in the Serverless Workflow Builder custom editor (extension).
- **Import JSON** inside the UI (paste, upload, or examples) when bootstrapping from snippets.
- **Browser demo / CRA dev**: export and localStorage behave like a standalone web app.

### Standards

- Aligned with [Serverless Workflow specification](https://github.com/serverlessworkflow/specification) (v0.9.x family)
- Preserves metadata on import/export
- Optional operations API integration (see Configuration)

## Technology stack

| Layer | Stack |
|--------|--------|
| Extension host | TypeScript, VS Code Custom Editor API |
| Webview UI | React 18, React Flow 11, Lucide React, CSS |
| Webview build | Create React App (`build:vscode` → `extension/media`) |
| Optional web deploy | GitHub Pages (`npm run build`) |

## Installation & development

### Prerequisites

- Node.js 16+ (18 recommended)
- npm
- VS Code or Cursor 1.85+

### Install from source (extension)

1. Clone and install dependencies:

   ```bash
   git clone https://github.com/kshitiz1403/serverless-workflow-builder.git
   cd serverless-workflow-builder
   npm install
   npm install --prefix extension
   ```

2. Build the webview bundle and compile the extension:

   ```bash
   npm run build:vscode
   npm run vscode:compile
   ```

3. In VS Code / Cursor, press **F5** and choose **Run Serverless Workflow Extension** (Extension Development Host).

4. In the host window, open [`examples/hello.sw.json`](examples/hello.sw.json) and pick the **Serverless Workflow Builder** editor if prompted.

### Package a `.vsix`

```bash
npm run vscode:package
```

The `.vsix` is produced under `extension/`. Install it via **Extensions: Install from VSIX**.

> **Note:** Root `package.json` `homepage` applies only to `npm run build` (GitHub Pages). The extension uses `npm run build:vscode`, which sets `PUBLIC_URL=.` so assets load correctly inside the webview.

### Optional: run as a web app

For UI work without launching the extension host:

```bash
npm install
npm start
```

Open `http://localhost:3000`. Production static build: `npm run build` → `build/`.

## Usage

### In VS Code / Cursor (primary)

1. Open or create a `*.sw.json` file.
2. Use the **Serverless Workflow Builder** custom editor.
3. Drag nodes from the palette, connect handles, edit properties in the sidebar.
4. **Save** the file to persist changes to disk.

### In the browser demo

1. Use **Import JSON** or examples to load a workflow.
2. Edit on the canvas; use **Export JSON** or project features as in the web UI.
3. Settings and drafts may use browser `localStorage`.

### Switch conditions

- **Data**: expressions such as `.data == true`
- **Event**: named events on transitions
- **Default**: fallback edge when no condition matches

## Configuration

### Operations API (optional)

Configure an external operations catalog (common in the web app; extension can use workspace-backed operations where implemented):

1. Open **Settings** from the sidebar footer.
2. Set base URL (default `http://localhost:3001`), timeout, and retries.
3. Use **Test Connection** for a health check.

See [API_SPECIFICATION.md](API_SPECIFICATION.md) and [MOCK_SERVER_SETUP.md](MOCK_SERVER_SETUP.md) for a local mock API.

## Project structure

```
extension/                 # VS Code / Cursor extension (TypeScript)
├── src/
│   ├── extension.ts       # Activation
│   ├── workflowEditorProvider.ts
│   ├── workflowDocument.ts
│   └── webviewHtml.ts
├── media/                 # Built React app (from build:vscode)
└── package.json

src/                       # React webview (shared with optional CRA app)
├── components/
│   ├── core/              # Canvas, node types
│   ├── editors/           # Property panels
│   ├── import-export/     # JSON import/export
│   └── ui/                # Sidebar, modals
├── vscode/                # Extension webview bridge
├── hooks/
└── lib/                   # Publishable workflow editor package

examples/                  # Sample *.sw.json files
.vscode/                   # Launch config for F5 debugging
```

## Contributing

1. Fork the repo and create a feature branch.
2. For extension changes: run `npm run build:vscode` and `npm run vscode:compile` before testing with F5.
3. Run `npm run format:check` if you touch formatted files.
4. Open a pull request with a clear description.

Ideas: new state types, validation, webview performance, extension packaging/CI, docs and examples.

## Roadmap

- [ ] Workflow validation in the editor
- [x] Undo/redo
- [ ] Collaborative editing
- [ ] Cloud / remote workflow storage
- [ ] Expanded template library
- [ ] Execution / debug simulation
- [x] Additional export formats (web)
- [ ] Duplicate project

## Known issues

- Very large graphs can feel slow in the webview.
- Mobile layout is not a focus; the extension targets desktop editors.

## License

ISC — see [LICENSE](LICENSE).

## Acknowledgments

- [Kshitiz1403/serverless-workflow-builder](https://github.com/Kshitiz1403/serverless-workflow-builder) — original visual editor and web app this project builds on
- [Serverless Workflow](https://serverlessworkflow.io/) community and specification
- [React Flow](https://reactflow.dev/), [Lucide](https://lucide.dev/), [Create React App](https://create-react-app.dev/)

## Support

- [GitHub Issues](https://github.com/kshitiz1403/serverless-workflow-builder/issues)
- [GitHub Discussions](https://github.com/kshitiz1403/serverless-workflow-builder/discussions)
- [Serverless Workflow specification](https://github.com/serverlessworkflow/specification)

---

**Built for editing Serverless Workflows in Visual Studio Code and Cursor**