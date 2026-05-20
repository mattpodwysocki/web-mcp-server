import type { Map } from 'mapbox-gl';
import type { ToolDescriptor, ToolResponse } from '../../types.js';

const ROUTE_SOURCE_ID = 'webmcp-route-source';
const ROUTE_LAYER_ID = 'webmcp-route-layer';

export function createShowRouteTool(map: Map): ToolDescriptor {
  return {
    name: 'show_route',
    description:
      'Draw a route on the map from a GeoJSON LineString. Replaces any previously drawn route.',
    annotations: { title: 'Show Route', readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        geojson: {
          type: 'string',
          description:
            'A GeoJSON LineString feature or FeatureCollection as a JSON string. ' +
            'Example: {"type":"Feature","geometry":{"type":"LineString","coordinates":[[-122.4,37.8],[-122.5,37.9]]}}'
        },
        color: {
          type: 'string',
          description:
            'Line color as a CSS color string (e.g. "#3b82f6"). Defaults to "#3b82f6".',
          default: '#3b82f6'
        },
        width: {
          type: 'number',
          description: 'Line width in pixels. Defaults to 4.',
          minimum: 1,
          maximum: 20,
          default: 4
        }
      },
      required: ['geojson']
    },
    execute(params): ToolResponse {
      const geojsonStr = params.geojson as string;
      const color = (params.color as string | undefined) ?? '#3b82f6';
      const width = (params.width as number | undefined) ?? 4;

      let geojson: GeoJSON.Feature | GeoJSON.FeatureCollection;
      try {
        geojson = JSON.parse(geojsonStr) as
          | GeoJSON.Feature
          | GeoJSON.FeatureCollection;
      } catch {
        return {
          content: [
            {
              type: 'text',
              text: 'Error: geojson parameter is not valid JSON.'
            }
          ]
        };
      }

      // Remove existing route if present
      if (map.getLayer(ROUTE_LAYER_ID)) map.removeLayer(ROUTE_LAYER_ID);
      if (map.getSource(ROUTE_SOURCE_ID)) map.removeSource(ROUTE_SOURCE_ID);

      map.addSource(ROUTE_SOURCE_ID, { type: 'geojson', data: geojson });
      map.addLayer({
        id: ROUTE_LAYER_ID,
        type: 'line',
        source: ROUTE_SOURCE_ID,
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': color, 'line-width': width }
      });

      return {
        content: [{ type: 'text', text: 'Route drawn on the map.' }]
      };
    }
  };
}
