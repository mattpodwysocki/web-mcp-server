# Mapbox WebMCP Server

[![npm version](https://img.shields.io/npm/v/@mapbox/web-mcp-server)](https://www.npmjs.com/package/@mapbox/web-mcp-server)

Browser library implementing [WebMCP](https://github.com/webmachinelearning/webmcp) tool registration for Mapbox GL JS.

## Bring AI Agent Control to Your Mapbox Map

The Mapbox WebMCP Server lets AI agents running in the browser control a live Mapbox GL JS map directly — flying the camera, dropping markers, drawing routes, and switching styles — all through structured, typed tool calls rather than DOM scraping.

This is a **browser-side complement** to the [Mapbox MCP Server](https://github.com/mapbox/mcp-server). Where the server-side MCP gives agents access to geospatial data (geocoding, routing, isochrones), WebMCP gives agents the ability to _display_ that data on a live interactive map.

### What agents can do

- **Navigate the map** — animate the camera to any location with `fly_to`
- **Drop markers** — place annotated pins at specific coordinates with `add_marker`
- **Draw routes** — render GeoJSON LineStrings on the map with `show_route`
- **Show reachable areas** — display isochrone polygons via `show_route`
- **Read the viewport** — query the current map center, zoom, and bounds with `get_viewport`
- **Switch styles** — change the map style (streets, satellite, outdoors, etc.) with `set_style`
- **Clear the map** — remove all markers with `clear_markers`

### How it works

WebMCP is a browser API proposal that allows web pages to register typed tools via `navigator.modelContext.registerTool()`. A browser extension (or future native browser support) collects these tools and exposes them to AI agents. This library registers Mapbox GL JS interactions as WebMCP tools when you call `registerMapboxTools(map)`.

> **Status**: WebMCP is an [emerging web standard](https://github.com/webmachinelearning/webmcp) under active development. Browser extension support is required until native browser implementations ship. This library includes a polyfill for local development and testing.

## Installation

```bash
npm install @mapbox/web-mcp-server
```

Requires `mapbox-gl` >=3.0.0 as a peer dependency:

```bash
npm install mapbox-gl
```

## Quick Start

```typescript
import mapboxgl from 'mapbox-gl';
import { registerMapboxTools } from '@mapbox/web-mcp-server';
import { installPolyfill } from '@mapbox/web-mcp-server/polyfill'; // dev only

// In production with a WebMCP browser extension, skip the polyfill
installPolyfill();

mapboxgl.accessToken = 'YOUR_MAPBOX_TOKEN';

const map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/streets-v12',
  center: [-74.006, 40.7128],
  zoom: 12
});

map.on('load', () => {
  registerMapboxTools(map);
  // navigator.modelContext now exposes 6 Mapbox tools to any connected AI agent
});
```

## Tools

### `fly_to`

Animate the map camera to a location.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `longitude` | number | ✓ | Target longitude (−180 to 180) |
| `latitude` | number | ✓ | Target latitude (−90 to 90) |
| `zoom` | number | | Zoom level (0–22). Defaults to current zoom. |

### `add_marker`

Add a marker pin at a location, with an optional popup label.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `longitude` | number | ✓ | Marker longitude |
| `latitude` | number | ✓ | Marker latitude |
| `label` | string | | Popup text shown when the marker is clicked |

### `clear_markers`

Remove all markers previously added by `add_marker`.

### `get_viewport`

Return the current map state: center coordinates, zoom level, bearing, pitch, and bounding box.

### `show_route`

Draw a GeoJSON LineString or Feature on the map as a line layer.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `geojson` | string | ✓ | JSON-encoded GeoJSON LineString or Feature |
| `color` | string | | Line color as a CSS color string. Default: `#3b82f6` |
| `width` | number | | Line width in pixels. Default: `4` |

### `set_style`

Change the map style.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `style` | string | ✓ | Mapbox style shorthand (`streets`, `satellite`, `outdoors`, `light`, `dark`, `navigation-day`, `navigation-night`) or a full `mapbox://styles/...` URL |

## Combining with the Mapbox MCP Server

These tools are designed to be used alongside the server-side [Mapbox MCP Server](https://github.com/mapbox/mcp-server). A typical agent flow:

1. Agent calls `search_and_geocode` (server-side MCP) → gets coordinates
2. Agent calls `fly_to` (WebMCP) → map animates to the location
3. Agent calls `get_directions` (server-side MCP) → gets a GeoJSON route
4. Agent calls `show_route` (WebMCP) → route appears on the map
5. Agent calls `add_marker` (WebMCP) → pins the destination

## Demo

Clone the repo and run the local demo:

```bash
git clone https://github.com/mapbox/web-mcp-server.git
cd web-mcp-server
npm install
echo "VITE_MAPBOX_TOKEN=pk.your_token_here" > .env
npm run dev
```

The demo page shows a live Mapbox GL JS map with a sidebar listing the registered WebMCP tools. Open your browser console and call tools directly:

```javascript
// Test tools without a browser extension
const tools = window.__webmcp_tools;
const flyTo = tools.find(t => t.name === 'fly_to');
await flyTo.execute({ longitude: 2.3522, latitude: 48.8566, zoom: 13 }, {});
```

## Development

```bash
npm install          # Install dependencies
npm run dev          # Start Vite dev server (demo)
npm run type-check   # TypeScript type check
npm run lint         # ESLint
npm run lint:fix     # ESLint with auto-fix
npm run format       # Prettier check
npm run format:fix   # Prettier with auto-fix
npm run build:lib    # Compile library → dist/
npm run build:demo   # Build demo → dist-demo/
```

## Releasing a New Version

```bash
# 1. Bump version in package.json
npm version <new-version> --no-git-tag-version

# 2. Prepare CHANGELOG (replaces "Unreleased" with version and date)
npm run changelog:prepare-release <new-version>

# 3. Update package-lock.json
npm install

# 4. Review, commit, and tag
git add package.json package-lock.json CHANGELOG.md
git commit -m "Release v<new-version>"
git tag v<new-version>
git push && git push --tags
```

## Contributing

We welcome contributions! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a pull request.

- **[docs/design.md](./docs/design.md)** — Architecture and design rationale
- **[CONTRIBUTING.md](./CONTRIBUTING.md)** — Getting started, PR process, quick reference
- **[CLAUDE.md](./CLAUDE.md)** — Patterns and workflows for contributors using Claude Code
- **[AGENTS.md](./AGENTS.md)** — Guide for other AI coding assistants

## Support & Contact

- **Email**: mcp-feedback@mapbox.com
- **GitHub Issues**: [Report bugs and feature requests](https://github.com/mapbox/web-mcp-server/issues)
- **Mapbox Support**: https://support.mapbox.com/
- **WebMCP Spec**: https://github.com/webmachinelearning/webmcp

---

[MIT License](LICENSE)
