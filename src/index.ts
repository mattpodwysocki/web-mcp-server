import type { Map, Marker } from 'mapbox-gl';
import { installPolyfill } from './polyfill.js';
import {
  createFlyToTool,
  createAddMarkerTool,
  createClearMarkersTool,
  createGetViewportTool,
  createShowRouteTool,
  createSetStyleTool
} from './tools/index.js';
import type { RegisterOptions, ToolDescriptor } from './types.js';

export type {
  ToolDescriptor,
  RegisterOptions,
  ModelContextProvider
} from './types.js';
export { installPolyfill } from './polyfill.js';
export * from './tools/index.js';

export interface RegisterMapboxToolsOptions {
  /**
   * AbortSignal to unregister all tools when aborted.
   */
  signal?: AbortSignal;
  /**
   * Which tools to register. Defaults to all tools.
   */
  tools?: Array<
    | 'fly_to'
    | 'add_marker'
    | 'clear_markers'
    | 'get_viewport'
    | 'show_route'
    | 'set_style'
  >;
}

/**
 * Register all Mapbox GL JS map interaction tools with `navigator.modelContext`.
 *
 * Automatically installs the polyfill if `navigator.modelContext` is not already set
 * (i.e. when the browser extension is not present).
 *
 * @param map - A fully initialised `mapboxgl.Map` instance.
 * @param options - Optional configuration.
 */
export function registerMapboxTools(
  map: Map,
  options: RegisterMapboxToolsOptions = {}
): void {
  // Ensure navigator.modelContext exists
  installPolyfill();

  const { signal, tools: enabledTools } = options;
  const registerOptions: RegisterOptions = signal ? { signal } : {};

  // Shared marker list for add_marker / clear_markers
  const markers: Marker[] = [];

  const allTools: ToolDescriptor[] = [
    createFlyToTool(map),
    createAddMarkerTool(map, markers),
    createClearMarkersTool(markers),
    createGetViewportTool(map),
    createShowRouteTool(map),
    createSetStyleTool(map)
  ];

  type ToolName = NonNullable<RegisterMapboxToolsOptions['tools']>[number];
  const toolsToRegister = enabledTools
    ? allTools.filter((t) => enabledTools.includes(t.name as ToolName))
    : allTools;

  for (const tool of toolsToRegister) {
    navigator.modelContext!.registerTool(tool, registerOptions);
  }
}
