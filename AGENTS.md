# AI Agent Instructions for Mapbox WebMCP Server

> **Note**: If you're using Claude Code specifically, see CLAUDE.md instead. This file is for general AI coding assistants (Cursor, Continue, Aider, etc.).

## What This Project Does

This is a browser library that registers Mapbox GL JS map interactions as [WebMCP](https://github.com/webmachinelearning/webmcp) tools. WebMCP is a browser API proposal (`navigator.modelContext`) that lets web pages expose typed tools to AI agents running via browser extensions. This library implements those tools for a Mapbox GL JS map instance.

It is a **browser-side complement** to the [Mapbox MCP Server](https://github.com/mapbox/mcp-server) — where the server-side MCP gives agents geospatial data, WebMCP gives agents live map control.

## Tech Stack

- **Language**: TypeScript (strict mode), targeting browser ES2020
- **Build (library)**: `tsc` — pure ESM output, no CJS
- **Build (demo)**: Vite — bundles the demo page with Mapbox GL JS
- **Package Manager**: npm

## Project Structure

```
src/
├── types.ts              # WebMCP interface definitions (ToolDescriptor, ModelContextProvider, etc.)
├── polyfill.ts           # navigator.modelContext shim for dev/testing
├── index.ts              # registerMapboxTools(map) — main entry point
└── tools/
    ├── index.ts          # barrel export
    ├── fly-to/           # FlyToTool.ts
    ├── add-marker/       # AddMarkerTool.ts
    ├── clear-markers/    # ClearMarkersTool.ts
    ├── get-viewport/     # GetViewportTool.ts
    ├── show-route/       # ShowRouteTool.ts
    └── set-style/        # SetStyleTool.ts

demo/
├── index.html            # Demo page layout (map + sidebar)
└── main.ts               # Wires up map and registerMapboxTools
```

## Critical Patterns

### Tool factory pattern

Every tool is a factory function — not a class:

```typescript
export function createFlyToTool(map: mapboxgl.Map): ToolDescriptor {
  return {
    name: 'fly_to',
    description: '...',
    inputSchema: { type: 'object', properties: {...}, required: [...] },
    execute(params): ToolResponse | Promise<ToolResponse> {
      // interact with map
    }
  };
}
```

`registerMapboxTools(map)` in `src/index.ts` calls each factory and registers the result via `navigator.modelContext.registerTool()`.

### Types are the source of truth

`src/types.ts` holds all WebMCP interface definitions. Use `import type` for these — they're types only, no runtime value.

### The polyfill is dev-only

`src/polyfill.ts` installs a `navigator.modelContext` shim that stores tools in `window.__webmcp_tools`. Import it only in the demo (`demo/main.ts`), never in the library (`src/index.ts`). In production, a WebMCP browser extension provides the real `navigator.modelContext`.

### mapbox-gl is a peer dependency

Never bundle `mapbox-gl` into the library output. It is an `external` in the build config. The demo bundles it via Vite (dev only). Tools receive the `map` instance via factory arguments — they must not import `mapboxgl` constructors directly if avoidable; prefer using the passed `map` instance's methods.

### Pure ESM — no CJS

The library outputs ESM only (`dist/index.js` + `dist/index.d.ts`). Do not add CJS output, `require()` usage, or CommonJS patterns. No `tshy`, no UMD, no dual builds.

## Essential Commands

```bash
npm install          # Install dependencies
npm run dev          # Vite dev server for the demo
npm run type-check   # tsc --noEmit (no build artifacts)
npm run lint         # ESLint
npm run lint:fix     # ESLint with auto-fix
npm run format       # Prettier check
npm run format:fix   # Prettier auto-fix
npm run build:lib    # tsc -p tsconfig.lib.json → dist/
npm run build:demo   # vite build → dist-demo/
```

## Common Pitfalls to Avoid

1. **Don't import the polyfill from library code** — it's for the demo only
2. **Don't bundle mapbox-gl** — it's a peer dep, keep it external
3. **Don't add CJS output** — this is a browser ESM library
4. **Don't make network calls from tools** — tools interact with the map instance only; data fetching is for the server-side MCP
5. **Don't add `any` types** — `unknown` + type narrowing is always preferable
6. **Don't skip the `ToolResponse` return shape** — `{ content: [{ type: 'text', text: '...' }] }` is required by the WebMCP spec

## Factual Errors to Watch For

- The library entry point is `src/index.ts`, which exports `registerMapboxTools` — not a class or default export
- The polyfill is `installPolyfill()` from `src/polyfill.ts` — not `setupPolyfill` or `initPolyfill`
- `window.__webmcp_tools` is populated by the polyfill only — in production it doesn't exist
- Tools are registered at runtime when `registerMapboxTools(map)` is called, not at import time
