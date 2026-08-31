import mapboxgl, { type Map } from 'mapbox-gl';
import type { MapStop, ToolDescriptor, ToolResponse } from '../../types.js';

export function createFitBoundsTool(
  map: Map,
  stops: MapStop[]
): ToolDescriptor {
  return {
    name: 'fit_bounds',
    description:
      'Animate the camera to frame all markers currently on the map. Use this after adding multiple stops to show the whole trip at once.',
    annotations: {
      title: 'Fit Bounds',
      readOnlyHint: false,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        padding: {
          type: 'number',
          description: 'Padding in pixels around the fitted bounds.',
          minimum: 0,
          maximum: 400,
          default: 60
        }
      },
      required: []
    },
    execute(params): Promise<ToolResponse> {
      const padding = (params.padding as number | undefined) ?? 60;

      if (stops.length === 0) {
        return Promise.resolve({
          content: [{ type: 'text', text: 'No markers to fit to.' }]
        });
      }

      const bounds = stops.reduce(
        (b, stop) => b.extend([stop.longitude, stop.latitude]),
        new mapboxgl.LngLatBounds(
          [stops[0].longitude, stops[0].latitude],
          [stops[0].longitude, stops[0].latitude]
        )
      );

      return new Promise((resolve) => {
        map.fitBounds(bounds, { padding, duration: 1000 });
        map.once('moveend', () => {
          resolve({
            content: [
              {
                type: 'text',
                text: `Framed ${stops.length} marker${stops.length !== 1 ? 's' : ''} on the map.`
              }
            ]
          });
        });
      });
    }
  };
}
