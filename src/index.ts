import type { Map, Marker } from 'mapbox-gl';
import {
  createFlyToTool,
  createAddMarkerTool,
  createClearMarkersTool,
  createGetViewportTool,
  createShowRouteTool,
  createSetStyleTool,
  createListMarkersTool,
  createFitBoundsTool
} from './tools/index.js';
import type {
  MapStop,
  RegisterOptions,
  ToolDescriptor,
  ToolResponse
} from './types.js';

export type { ToolDescriptor, RegisterOptions, MapStop } from './types.js';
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
    | 'list_markers'
    | 'fit_bounds'
  >;
  /**
   * Called after every tool call resolves, with the tool name, its input
   * params, and its response. Useful for driving UI (e.g. an activity log
   * or itinerary panel) off live tool calls.
   */
  onToolCall?: (
    name: string,
    params: Record<string, unknown>,
    response: ToolResponse
  ) => void;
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
  const { signal, tools: enabledTools, onToolCall } = options;
  const registerOptions: RegisterOptions = signal ? { signal } : {};

  // Shared marker/stop list for add_marker / clear_markers / list_markers / fit_bounds
  const markers: Marker[] = [];
  const stops: MapStop[] = [];

  const allTools: ToolDescriptor[] = [
    createFlyToTool(map),
    createAddMarkerTool(map, markers, stops),
    createClearMarkersTool(markers, stops),
    createGetViewportTool(map),
    createShowRouteTool(map),
    createSetStyleTool(map),
    createListMarkersTool(stops),
    createFitBoundsTool(map, stops)
  ];

  type ToolName = NonNullable<RegisterMapboxToolsOptions['tools']>[number];
  const toolsToRegister = enabledTools
    ? allTools.filter((t) => enabledTools.includes(t.name as ToolName))
    : allTools;

  for (const tool of toolsToRegister) {
    const execute = tool.execute.bind(tool);
    const wrappedTool: ToolDescriptor = onToolCall
      ? {
          ...tool,
          execute(params, agent) {
            const result = execute(params, agent);
            if (result instanceof Promise) {
              return result.then((response) => {
                onToolCall(tool.name, params, response);
                return response;
              });
            }
            onToolCall(tool.name, params, result);
            return result;
          }
        }
      : tool;

    navigator.modelContext!.registerTool(wrappedTool, registerOptions);
  }
}
