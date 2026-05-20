import '@mcp-b/global';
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

// Register all Mapbox tools with navigator.modelContext
registerMapboxTools(map);

// ---------------------------------------------------------------------------
// Demo sidebar — render the registered tools for inspection
// ---------------------------------------------------------------------------
function renderTools(): void {
  const toolsList = document.getElementById('tools-list');
  if (!toolsList) return;

  const tools = navigator.modelContextTesting?.listTools() ?? [];

  if (tools.length === 0) {
    toolsList.innerHTML =
      '<div class="empty-state">No tools registered yet.</div>';
    return;
  }

  toolsList.innerHTML = tools
    .map(
      (tool) => `
        <div class="tool-card">
          <div class="tool-name">${tool.name}</div>
          <div class="tool-desc">${tool.description}</div>
        </div>
      `
    )
    .join('');

  // Update status bar
  const statusText = document.getElementById('status-text');
  if (statusText) {
    statusText.textContent = `MCP-B active — ${tools.length} tool${tools.length !== 1 ? 's' : ''} registered`;
  }
}

// Render once tools are registered (synchronous, so next microtask is fine)
queueMicrotask(renderTools);

// ---------------------------------------------------------------------------
// System prompt — copyable snippet for Claude Desktop / Projects
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `You have access to a live Mapbox GL JS map at http://localhost:5173 via the chrome-devtools MCP server.

To control the map, use the chrome-devtools navigate_page tool to open that URL, then call execute_script with:
  await navigator.modelContextTesting.executeTool('<tool>', JSON.stringify(<args>))

Available map tools:
• fly_to          – Animate camera. Args: { longitude, latitude, zoom? }
• add_marker      – Drop a pin.    Args: { longitude, latitude, label? }
• clear_markers   – Remove pins.   Args: {}
• get_viewport    – Read map state. Args: {}
• show_route      – Draw a route.  Args: { geojson, color?, width? }
• set_style       – Change style.  Args: { style: 'streets'|'satellite'|'outdoors'|'light'|'dark' }

Workflow: use the mapbox MCP server to geocode locations or get directions, then visualize the results on the live map using the tools above.`;

const promptEl = document.getElementById('prompt-text');
if (promptEl) promptEl.textContent = SYSTEM_PROMPT;

const copyBtn = document.getElementById('copy-prompt');
if (copyBtn) {
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(SYSTEM_PROMPT).then(() => {
      copyBtn.textContent = 'Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => {
        copyBtn.textContent = 'Copy prompt';
        copyBtn.classList.remove('copied');
      }, 2000);
    });
  });
}
