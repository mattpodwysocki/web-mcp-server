# Changelog

## Unreleased

- Initial project scaffold: WebMCP tool registration for Mapbox GL JS
- Tools: `fly_to`, `add_marker`, `clear_markers`, `get_viewport`, `show_route`, `set_style`
- `navigator.modelContext` polyfill for dev/demo environments
- Vite-based build (lib mode for npm, app mode for demo)
- Demo page with live map and registered-tool sidebar
- Integrate `@mcp-b/global` to replace custom polyfill with the MCP-B transport layer
- Demo sidebar shows tools via `navigator.modelContextTesting`
- Demo sidebar includes a copyable Claude system prompt for use with `chrome-devtools-mcp`
- Add `docs/design.md` explaining the WebMCP + Mapbox GL JS architecture and design rationale
- Add `list_markers` tool: read back all current markers as JSON
- Add `fit_bounds` tool: animate the camera to frame all current markers
- Add `onToolCall` option to `registerMapboxTools` for observing live tool calls
- Rebrand demo into an "AI Trip Planner" UI with a live itinerary panel and activity log driven by real tool calls, replacing the static tool-definition list
- Add an embedded BYOK (bring your own key) chat widget to the demo, so a visitor can drive the trip planner directly from the deployed page without a WebMCP browser extension or Claude Desktop — the API key is stored only in the visitor's browser and sent directly to Anthropic, never to any server this project runs
- Add three demo-only data tools (`geocode_place`, `search_category`, `get_directions`) that call Mapbox's public Search Box and Directions REST APIs directly from the browser — these live only in `demo/` and are never exported from the published library
- Demote the "Claude System Prompt" box to a collapsed "Use with Claude Desktop instead" section now that the embedded chat is the primary way to try the demo
- Guide the embedded chat's system prompt to call `clear_markers` before starting a fresh trip plan, and de-dupe adjacent identical `add_marker` calls in the itinerary panel, after observing an agent occasionally re-add the same stop within one turn
