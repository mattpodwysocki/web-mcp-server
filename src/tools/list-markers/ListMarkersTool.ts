import type { MapStop, ToolDescriptor, ToolResponse } from '../../types.js';

export function createListMarkersTool(stops: MapStop[]): ToolDescriptor {
  return {
    name: 'list_markers',
    description:
      'List all markers currently on the map, in the order they were added, with their coordinates and labels.',
    annotations: {
      title: 'List Markers',
      readOnlyHint: true,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    },
    execute(): ToolResponse {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(stops, null, 2)
          }
        ]
      };
    }
  };
}
