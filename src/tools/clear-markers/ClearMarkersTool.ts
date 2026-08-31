import type { Marker } from 'mapbox-gl';
import type { MapStop, ToolDescriptor, ToolResponse } from '../../types.js';

export function createClearMarkersTool(
  markers: Marker[],
  stops: MapStop[]
): ToolDescriptor {
  return {
    name: 'clear_markers',
    description:
      'Remove all markers that were added to the map via the add_marker tool.',
    annotations: {
      title: 'Clear Markers',
      readOnlyHint: false,
      destructiveHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    },
    execute(): ToolResponse {
      const count = markers.length;
      markers.forEach((m) => m.remove());
      markers.splice(0, markers.length);
      stops.splice(0, stops.length);

      return {
        content: [
          {
            type: 'text',
            text:
              count > 0
                ? `Removed ${count} marker${count !== 1 ? 's' : ''}.`
                : 'No markers to remove.'
          }
        ]
      };
    }
  };
}
