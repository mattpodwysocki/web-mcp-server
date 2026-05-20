import mapboxgl from 'mapbox-gl';
import { registerMapboxTools } from '../src/index.js';

// ---------------------------------------------------------------------------
// Mapbox token
// Set VITE_MAPBOX_TOKEN in a .env file at the repo root, or replace the
// placeholder below with your public token for quick local testing.
// ---------------------------------------------------------------------------
const token = import.meta.env['VITE_MAPBOX_TOKEN'] as string | undefined;
if (!token) {
  console.warn(
    '[demo] No VITE_MAPBOX_TOKEN env var found. ' +
      'Create a .env file with VITE_MAPBOX_TOKEN=pk.your_token_here'
  );
}

mapboxgl.accessToken = token ?? '';

const map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/streets-v12',
  center: [-74.006, 40.7128], // New York City
  zoom: 12
});

map.addControl(new mapboxgl.NavigationControl(), 'top-left');
map.addControl(new mapboxgl.ScaleControl(), 'bottom-left');

// Register all Mapbox tools with navigator.modelContext (polyfill auto-installed)
registerMapboxTools(map);

// ---------------------------------------------------------------------------
// Demo sidebar — render the registered tools for inspection
// ---------------------------------------------------------------------------
function renderTools(): void {
  const toolsList = document.getElementById('tools-list');
  if (!toolsList) return;

  const tools = window.__webmcp_tools ?? [];

  if (tools.length === 0) {
    toolsList.innerHTML =
      '<div class="empty-state">No tools registered yet.</div>';
    return;
  }

  toolsList.innerHTML = tools
    .map((tool) => {
      const annotations = tool.annotations ?? {};
      const badges: string[] = [];
      if (annotations.readOnlyHint)
        badges.push('<span class="badge readonly">read-only</span>');
      if (annotations.destructiveHint)
        badges.push('<span class="badge destructive">destructive</span>');
      if (annotations.idempotentHint)
        badges.push('<span class="badge">idempotent</span>');

      return `
        <div class="tool-card">
          <div class="tool-name">${tool.name}</div>
          ${annotations.title ? `<div class="tool-title">${annotations.title}</div>` : ''}
          <div class="tool-desc">${tool.description}</div>
          ${badges.length > 0 ? `<div class="tool-badges">${badges.join('')}</div>` : ''}
        </div>
      `;
    })
    .join('');

  // Update status bar
  const statusText = document.getElementById('status-text');
  if (statusText) {
    const extensionActive = !!navigator.modelContext && !window.__webmcp_tools;
    statusText.textContent = extensionActive
      ? 'Browser extension detected — tools forwarded to agent'
      : `Polyfill active — ${tools.length} tool${tools.length !== 1 ? 's' : ''} registered on window.__webmcp_tools`;
  }
}

// Render once tools are registered (synchronous, so next microtask is fine)
queueMicrotask(renderTools);
