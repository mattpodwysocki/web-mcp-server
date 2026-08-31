import mapboxgl, { type Map, type Marker } from 'mapbox-gl';
import type { MapStop, ToolDescriptor, ToolResponse } from '../../types.js';

export function createAddMarkerTool(
  map: Map,
  markers: Marker[],
  stops: MapStop[]
): ToolDescriptor {
  return {
    name: 'add_marker',
    description:
      'Add a marker pin at a location on the map, with an optional popup label.',
    annotations: { title: 'Add Marker', readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        longitude: {
          type: 'number',
          description: 'Longitude',
          minimum: -180,
          maximum: 180
        },
        latitude: {
          type: 'number',
          description: 'Latitude',
          minimum: -90,
          maximum: 90
        },
        label: {
          type: 'string',
          description: 'Optional popup text to display on the marker'
        }
      },
      required: ['longitude', 'latitude']
    },
    execute(params): ToolResponse {
      const lng = params.longitude as number;
      const lat = params.latitude as number;
      const label = params.label as string | undefined;

      const marker = new mapboxgl.Marker().setLngLat([lng, lat]);
      if (label) {
        marker.setPopup(new mapboxgl.Popup({ offset: 25 }).setText(label));
      }
      marker.addTo(map);
      markers.push(marker);
      stops.push({ longitude: lng, latitude: lat, label });

      return {
        content: [
          {
            type: 'text',
            text: `Added marker at [${lng.toFixed(4)}, ${lat.toFixed(4)}]${label ? ` with label "${label}"` : ''}.`
          }
        ]
      };
    }
  };
}
