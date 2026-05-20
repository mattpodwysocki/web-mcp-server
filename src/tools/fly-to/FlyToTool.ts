import type { Map } from 'mapbox-gl';
import type { ToolDescriptor, ToolResponse } from '../../types.js';

export function createFlyToTool(map: Map): ToolDescriptor {
  return {
    name: 'fly_to',
    description:
      'Animate the map camera to a specific location. Use this to navigate the map to a place of interest.',
    annotations: {
      title: 'Fly To Location',
      readOnlyHint: false,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        longitude: {
          type: 'number',
          description: 'Longitude of the target location',
          minimum: -180,
          maximum: 180
        },
        latitude: {
          type: 'number',
          description: 'Latitude of the target location',
          minimum: -90,
          maximum: 90
        },
        zoom: {
          type: 'number',
          description:
            'Zoom level (0–22). Defaults to current zoom if omitted.',
          minimum: 0,
          maximum: 22
        }
      },
      required: ['longitude', 'latitude']
    },
    execute(params): Promise<ToolResponse> {
      const lng = params.longitude as number;
      const lat = params.latitude as number;
      const zoom = params.zoom as number | undefined;

      return new Promise((resolve) => {
        map.flyTo({
          center: [lng, lat],
          zoom: zoom ?? map.getZoom(),
          essential: true
        });
        map.once('moveend', () => {
          resolve({
            content: [
              {
                type: 'text',
                text: `Flew to [${lng.toFixed(4)}, ${lat.toFixed(4)}]${zoom !== undefined ? ` at zoom ${zoom}` : ''}.`
              }
            ]
          });
        });
      });
    }
  };
}
