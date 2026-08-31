import '@mcp-b/global';
import mapboxgl from 'mapbox-gl';
import { registerMapboxTools, type MapStop } from '../src/index.js';
import type { ToolResponse } from '../src/types.js';
import {
  createGeocodePlaceTool,
  createSearchCategoryTool,
  createGetDirectionsTool
} from './data-tools.js';
import { initChat } from './chat.js';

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

// ---------------------------------------------------------------------------
// Itinerary panel — mirrors add_marker/clear_markers calls locally. This is
// deliberately NOT backed by calling the list_markers tool: that tool is a
// real WebMCP tool for agents to query trip state, and re-invoking it here
// would itself show up as a (misleading) entry in the activity log below.
// ---------------------------------------------------------------------------
const tripStops: MapStop[] = [];

function renderItinerary(): void {
  const itineraryList = document.getElementById('itinerary-list');
  if (!itineraryList) return;

  if (tripStops.length === 0) {
    itineraryList.innerHTML =
      '<div class="empty-state">No stops yet. Ask the agent to plan a trip.</div>';
    return;
  }

  itineraryList.innerHTML = tripStops
    .map(
      (stop, i) => `
        <div class="stop-card">
          <div class="stop-index">${i + 1}</div>
          <div class="stop-body">
            <div class="stop-label">${stop.label ?? 'Unnamed stop'}</div>
            <div class="stop-coords">${stop.latitude.toFixed(4)}, ${stop.longitude.toFixed(4)}</div>
          </div>
        </div>
      `
    )
    .join('');
}

// ---------------------------------------------------------------------------
// Activity log — one entry per live tool call
// ---------------------------------------------------------------------------
function logActivity(name: string, response: ToolResponse): void {
  const log = document.getElementById('activity-log');
  if (!log) return;

  const emptyState = log.querySelector('.empty-state');
  if (emptyState) emptyState.remove();

  const summary = response.content[0]?.text ?? '';
  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.innerHTML = `
    <span class="log-tool">${name}</span>
    <span class="log-summary">${summary.length > 140 ? summary.slice(0, 140) + '…' : summary}</span>
  `;
  log.insertBefore(entry, log.firstChild);
}

// Shared by every tool-call source (extension/Claude Desktop via
// registerMapboxTools, the demo-only data tools below, and the embedded
// chat widget) so the itinerary/activity log reflect all of them alike.
function handleToolCall(
  name: string,
  params: Record<string, unknown>,
  response: ToolResponse
): void {
  logActivity(name, response);

  if (name === 'add_marker') {
    const stop = {
      longitude: params.longitude as number,
      latitude: params.latitude as number,
      label: params.label as string | undefined
    };
    const last = tripStops[tripStops.length - 1];
    const isDuplicateOfLast =
      last &&
      last.longitude === stop.longitude &&
      last.latitude === stop.latitude &&
      last.label === stop.label;

    // Agents occasionally repeat an identical add_marker call in one turn —
    // skip re-listing the same stop rather than showing a visible duplicate.
    if (!isDuplicateOfLast) {
      tripStops.push(stop);
      renderItinerary();
    }
  } else if (name === 'clear_markers') {
    tripStops.splice(0, tripStops.length);
    renderItinerary();
  }
}

// Register all Mapbox tools with navigator.modelContext
registerMapboxTools(map, { onToolCall: handleToolCall });

// Register the demo-only data tools (geocoding/search/directions) that call
// Mapbox's public REST APIs directly — see demo/data-tools.ts for why these
// live here and not in the shipped library.
if (token) {
  for (const tool of [
    createGeocodePlaceTool(token),
    createSearchCategoryTool(token),
    createGetDirectionsTool(token)
  ]) {
    const execute = tool.execute.bind(tool);
    navigator.modelContext!.registerTool({
      ...tool,
      async execute(params, agent) {
        const response = await execute(params, agent);
        handleToolCall(tool.name, params, response);
        return response;
      }
    });
  }
}

initChat({ onToolCall: handleToolCall });

// Render once tools are registered (synchronous, so next microtask is fine)
queueMicrotask(() => {
  renderItinerary();

  const tools = navigator.modelContextTesting?.listTools() ?? [];
  const statusText = document.getElementById('status-text');
  if (statusText) {
    statusText.textContent = `MCP-B active — ${tools.length} tool${tools.length !== 1 ? 's' : ''} registered`;
  }
});

// ---------------------------------------------------------------------------
// System prompt — copyable snippet for Claude Desktop / Projects
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = `You have access to a live Mapbox GL JS map at http://localhost:5173 via the chrome-devtools MCP server, and to the Mapbox MCP server for geospatial data (geocoding, search, directions).

To control the map, use the chrome-devtools navigate_page tool to open that URL, then call execute_script with:
  await navigator.modelContextTesting.executeTool('<tool>', JSON.stringify(<args>))

Available map tools:
• fly_to          – Animate camera. Args: { longitude, latitude, zoom? }
• add_marker      – Add a trip stop.  Args: { longitude, latitude, label? }
• clear_markers   – Remove all stops. Args: {}
• list_markers    – Read current stops. Args: {}
• fit_bounds      – Frame all stops on screen. Args: { padding? }
• get_viewport    – Read map state. Args: {}
• show_route      – Draw a route.  Args: { geojson, color?, width? }
• set_style       – Change style.  Args: { style: 'streets'|'satellite'|'outdoors'|'light'|'dark' }
• geocode_place    – Find a named place. Args: { query, proximity_longitude?, proximity_latitude? }
• search_category  – Find nearby places by category. Args: { category, proximity_longitude, proximity_latitude, limit? }
• get_directions    – Get a real route between stops. Args: { coordinates, profile? }

Workflow: use geocode_place/search_category/get_directions (or the mapbox MCP server, if connected) to find real places and routes, then visualize the results on the live map — add each stop with add_marker, draw any route with show_route, and finish with fit_bounds so the whole trip is framed.

Example: "Plan a half-day trip in Paris: the Eiffel Tower, a nearby cafe for breakfast, and the Louvre, with walking directions between each stop."`;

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
