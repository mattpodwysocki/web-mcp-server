# Design: Why WebMCP for Mapbox GL JS

## The Problem With Server-Side MCP Alone

The [Mapbox MCP Server](https://github.com/mapbox/mcp-server) gives AI agents access to geospatial data: geocoding, turn-by-turn directions, isochrones, category search. An agent can ask "what's the drive time from downtown Seattle to Sea-Tac?" and get a structured answer back. That's powerful.

But there's a gap. The agent has the data — coordinates, a GeoJSON route, a polygon — and nowhere to put it. A map is not a read-only data source; it's a live, stateful canvas that lives in the browser. The server-side MCP has no handle on it. The agent can describe a route, but it can't draw one.

WebMCP closes that gap.

## What WebMCP Actually Is

WebMCP (`navigator.modelContext`) is an emerging browser API that lets a web page register typed tools directly with whatever AI agent is connected to the browser. The page calls `navigator.modelContext.registerTool(descriptor)` — exactly like an MCP server calls `server.tool()` — and from that point on, the agent can invoke those tools as part of its normal reasoning loop.

The key insight is that the tool definition lives *in the page*, co-located with the object it controls. The map instance is captured in the factory's closure. There's no serialization layer between "agent wants to fly to Tokyo" and `map.flyTo({ center: [139.69, 35.68] })`.

## Two MCPs, One Agent Loop

The design intentionally splits responsibilities across two layers:

```
Agent
 ├── Mapbox MCP Server (server-side, Node.js)
 │     geocode, directions, isochrone, search, static maps
 │     → returns coordinates, GeoJSON, structured data
 │
 └── Mapbox WebMCP Server (browser-side, this library)
       fly_to, add_marker, show_route, set_style, get_viewport, clear_markers
       → controls the live map instance directly
```

A complete agent workflow looks like this:

1. User asks: "Show me a coffee shop near the Eiffel Tower and draw walking directions from my hotel."
2. Agent calls `search_and_geocode` (server MCP) → gets coordinates for the coffee shop
3. Agent calls `fly_to` (WebMCP) → map animates to Paris
4. Agent calls `add_marker` (WebMCP) → drops a pin on the coffee shop
5. Agent calls `get_directions` (server MCP) → gets a GeoJSON route
6. Agent calls `show_route` (WebMCP) → the walking path appears on the map

Neither layer could do this alone. The server MCP has the data pipeline; the WebMCP has the rendering handle. Together they give the agent a complete sense-and-act loop over a live geospatial interface.

## Why Mapbox GL JS Specifically

Mapbox GL JS is a natural fit for WebMCP tool registration for several reasons.

**The API is imperative and verb-shaped.** `map.flyTo()`, `map.setStyle()`, `new mapboxgl.Marker().addTo(map)` — these read like tool calls because they *are* tool calls. The mapping from MCP tool verb to GL JS method is almost one-to-one, which means tools stay thin and obvious rather than being adapters over a complex abstraction.

**The map instance is the unit of control.** A single `mapboxgl.Map` object owns the camera, the style, all layers, and all event listeners. Capturing it in a factory closure gives every tool a coherent, consistent handle on the full map state without any shared mutable globals or dependency injection machinery.

**Peer dependency keeps the library lightweight.** The library never bundles `mapbox-gl` — it's a peer dependency. This means the library is a thin registration layer (~5KB unminified) that works with whatever version of Mapbox GL JS the host application is already using. Agents get the tools; the page keeps control of the map lifecycle.

**The tool set maps to real agent tasks.** Navigation (`fly_to`), annotation (`add_marker`, `clear_markers`), data visualization (`show_route`), contextual awareness (`get_viewport`), and presentation (`set_style`) cover the full range of what an agent needs to do with a map — not as a list of features but as a vocabulary derived from what the server-side MCP produces and what a user actually wants to see.

## The Tool Factory Pattern

Each tool is a factory function, not a class:

```typescript
export function createFlyToTool(map: mapboxgl.Map): ToolDescriptor {
  return {
    name: 'fly_to',
    description: 'Animate the map camera to a location.',
    inputSchema: { ... },
    execute(params) {
      map.flyTo({ center: [params.longitude, params.latitude], zoom: params.zoom });
      return { content: [{ type: 'text', text: 'Flying to location.' }] };
    }
  };
}
```

This pattern has several deliberate properties:

- **The map is captured, not passed.** `execute` is a closure over the `map` instance. The WebMCP runtime calls `execute(params)` — it never knows or cares about the map. The tool is self-contained.
- **No class hierarchy.** There's nothing to extend, nothing to mock, no base class to satisfy. A tool is just an object with a name, a schema, and a function.
- **Selective registration.** `registerMapboxTools(map, { tools: ['fly_to', 'add_marker'] })` lets the host application register only the tools it wants to expose. A read-only kiosk might register only `get_viewport`; a full agent dashboard registers all six.
- **Testable in isolation.** Each factory can be called with a mock map instance and its `execute` function called directly in tests. No browser, no extension, no WebMCP runtime required.

## The Registration Layer

`registerMapboxTools(map)` is deliberately minimal:

```typescript
export function registerMapboxTools(map: Map, options = {}): void {
  const tools = [
    createFlyToTool(map),
    createAddMarkerTool(map, markers),
    // ...
  ];
  for (const tool of tools) {
    navigator.modelContext.registerTool(tool, options);
  }
}
```

It calls factories, collects descriptors, and registers them. That's it. The library has no opinions about routing, styling, state management, or how the host application is structured. It assumes `navigator.modelContext` exists — provided either by a WebMCP-capable browser, the `@mcp-b/global` polyfill, or a future native implementation — and hands off from there.

## The @mcp-b/global Integration

Because native `navigator.modelContext` browser support doesn't exist yet outside early Chromium previews, the demo uses `@mcp-b/global` as the polyfill layer. Importing it replaces `navigator.modelContext` with a `BrowserMcpServer` instance that implements the full WebMCP API surface and adds a tab-server transport for cross-context communication.

The library itself has no dependency on `@mcp-b/global`. It only requires `navigator.modelContext` to exist at registration time. The polyfill, the native browser API, or a future browser extension are all valid providers — the library doesn't know or care which one is active.

## Connecting Claude Desktop Today

The MCP-B Chrome extension that would natively bridge `navigator.modelContext` tools to desktop AI clients is not yet publicly available. In the interim, the `chrome-devtools-mcp` package provides a working path:

1. Claude Desktop connects to `chrome-devtools-mcp`, which exposes Chrome DevTools Protocol as MCP tools.
2. The agent uses `navigate_page` to open the demo, then `execute_script` to invoke tools via `navigator.modelContextTesting.executeTool('fly_to', JSON.stringify({ longitude, latitude }))`.
3. The demo sidebar provides a copyable system prompt that explains this workflow to the agent automatically.

This is a workaround, not the end state. When the MCP-B extension (or native browser support) ships, `fly_to` will be a first-class named tool in Claude's tool list — no `execute_script` indirection, no system prompt required.

## What Native Browser Support Changes

When `navigator.modelContext` is natively supported by browsers, the integration collapses to its essential form:

- The page imports this library and calls `registerMapboxTools(map)`.
- The browser extension (or built-in agent runtime) discovers the tools automatically.
- The agent calls `fly_to` as a named MCP tool with no JavaScript evaluation indirection.
- No polyfill, no system prompt, no CDP bridge.

The library is already written for that world. The current `@mcp-b/global` integration is a shim over the same API that native implementations will expose.

## Summary

WebMCP and server-side MCP are complementary, not competing. Server MCP is the data plane — it knows where things are. WebMCP is the display plane — it controls what the user sees. Mapbox GL JS sits at the intersection of both: rich geospatial data in, live interactive map out. Registering its interactions as WebMCP tools makes the map a first-class participant in the agent's reasoning loop, not just a passive rendering target.
