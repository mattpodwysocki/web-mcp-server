# Mapbox WebMCP Server

A browser library that registers Mapbox GL JS map interactions as [WebMCP](https://github.com/webmachinelearning/webmcp) tools — enabling AI agents in the browser to control a live Mapbox map through structured tool calls.

## Tech Stack

- **Language**: TypeScript (strict mode), targeting browser ES2020
- **Build (library)**: `tsc` — pure ESM output only, no CJS
- **Build (demo)**: Vite — bundles the demo page
- **Package Manager**: npm

## Project Structure

```
src/
├── types.ts              # WebMCP interface definitions
├── polyfill.ts           # navigator.modelContext shim for dev/testing
├── index.ts              # registerMapboxTools(map) — main export
└── tools/
    ├── index.ts          # barrel
    └── */                # Individual tool factories (one directory per tool)

demo/
├── index.html            # Demo page (map + sidebar)
└── main.ts               # Wires up map + registerMapboxTools
```

## Key Patterns

### Tool Architecture

- Every tool is a **factory function**, not a class: `createFlyToTool(map): ToolDescriptor`
- `registerMapboxTools(map)` in `src/index.ts` calls all factories and registers them via `navigator.modelContext.registerTool()`
- Tools must return `{ content: [{ type: 'text', text: '...' }] }` — the WebMCP `ToolResponse` shape

### WebMCP Types

- All WebMCP interfaces live in `src/types.ts`
- Always use `import type` for these — no runtime value
- The `ModelContextProvider`, `ToolDescriptor`, `ToolResponse`, and `AgentInterface` interfaces are defined there

### Polyfill

- `installPolyfill()` from `src/polyfill.ts` installs a `navigator.modelContext` shim that stores tools in `window.__webmcp_tools`
- **Import only in demo code**, never in `src/index.ts` or any library code
- In production, a WebMCP browser extension provides the real `navigator.modelContext`

### ESM Only — No CJS

- Library output is pure ESM: `dist/index.js` + `dist/index.d.ts`
- `mapbox-gl` is a peer dependency — never bundled into the library
- No tshy, no UMD, no dual builds

## Essential Workflows

### Development

```bash
npm install          # Install dependencies
npm run dev          # Vite dev server for the demo (requires .env with VITE_MAPBOX_TOKEN)
npm run type-check   # TypeScript check (no emit)
npm run lint         # ESLint
npm run lint:fix     # ESLint with auto-fix
npm run format       # Prettier check
npm run build:lib    # Compile library → dist/
npm run build:demo   # Bundle demo → dist-demo/
```

### Adding a New Tool

1. Create `src/tools/my-tool/MyTool.ts` with a factory function:
   ```typescript
   export function createMyTool(map: mapboxgl.Map): ToolDescriptor { ... }
   ```
2. Export from `src/tools/index.ts`
3. Register in `registerMapboxTools()` in `src/index.ts`
4. Add a sidebar card in `demo/main.ts`

### Pull Requests

- **Always update CHANGELOG.md** — entry under `Unreleased` with the PR number
- Follow the existing changelog format

### Release Process

```bash
# 1. Bump version
npm version <new-version> --no-git-tag-version

# 2. Prepare CHANGELOG
npm run changelog:prepare-release <new-version>

# 3. Update lockfile
npm install

# 4. Commit and tag
git add package.json package-lock.json CHANGELOG.md
git commit -m "Release v<new-version>"
git tag v<new-version>
git push && git push --tags
```

## Important Constraints

- **No CJS output**: Pure ESM. Don't add `require()`, dual builds, or tshy.
- **No bundled mapbox-gl**: It's a peer dep. Keep it external in the build.
- **Polyfill is demo-only**: Never import `installPolyfill` from library code.
- **Strict types**: No `any`. Use `unknown` + narrowing.
- **No network calls from tools**: Tools control the map instance — data fetching belongs in the server-side MCP.
