import type { Map } from 'mapbox-gl';
import type { ToolDescriptor, ToolResponse } from '../../types.js';

export function createGetViewportTool(map: Map): ToolDescriptor {
  return {
    name: 'get_viewport',
    description:
      'Return the current map viewport: center coordinates, zoom level, bearing, pitch, and bounding box.',
    annotations: {
      title: 'Get Viewport',
      readOnlyHint: true,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    },
    execute(): ToolResponse {
      const center = map.getCenter();
      const zoom = map.getZoom();
      const bearing = map.getBearing();
      const pitch = map.getPitch();
      const bounds = map.getBounds();

      const viewport = {
        center: { longitude: center.lng, latitude: center.lat },
        zoom: Math.round(zoom * 100) / 100,
        bearing: Math.round(bearing * 100) / 100,
        pitch: Math.round(pitch * 100) / 100,
        bounds: bounds
          ? {
              west: bounds.getWest(),
              south: bounds.getSouth(),
              east: bounds.getEast(),
              north: bounds.getNorth()
            }
          : null
      };

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(viewport, null, 2)
          }
        ]
      };
    }
  };
}
