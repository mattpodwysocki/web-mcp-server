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
