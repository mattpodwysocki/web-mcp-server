import type { Map } from 'mapbox-gl';
import type { ToolDescriptor, ToolResponse } from '../../types.js';

const STYLE_SHORTHANDS: Record<string, string> = {
  streets: 'mapbox://styles/mapbox/streets-v12',
  outdoors: 'mapbox://styles/mapbox/outdoors-v12',
  light: 'mapbox://styles/mapbox/light-v11',
  dark: 'mapbox://styles/mapbox/dark-v11',
  satellite: 'mapbox://styles/mapbox/satellite-v9',
  'satellite-streets': 'mapbox://styles/mapbox/satellite-streets-v12',
  'navigation-day': 'mapbox://styles/mapbox/navigation-day-v1',
  'navigation-night': 'mapbox://styles/mapbox/navigation-night-v1'
};

export function createSetStyleTool(map: Map): ToolDescriptor {
  return {
    name: 'set_style',
    description:
      'Change the map style. Accepts a style shorthand (streets, satellite, dark, light, outdoors, satellite-streets, navigation-day, navigation-night) or a full Mapbox style URL.',
    annotations: { title: 'Set Map Style', readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        style: {
          type: 'string',
          description:
            'Style shorthand or full Mapbox style URL (mapbox://styles/...). ' +
            'Shorthands: streets, outdoors, light, dark, satellite, satellite-streets, navigation-day, navigation-night.',
          enum: [
            'streets',
            'outdoors',
            'light',
            'dark',
            'satellite',
            'satellite-streets',
            'navigation-day',
            'navigation-night'
          ]
        }
      },
      required: ['style']
    },
    execute(params): Promise<ToolResponse> {
      const styleInput = params.style as string;
      const styleUrl = STYLE_SHORTHANDS[styleInput] ?? styleInput;

      return new Promise((resolve) => {
        map.setStyle(styleUrl);
        map.once('style.load', () => {
          resolve({
            content: [
              {
                type: 'text',
                text: `Map style set to "${styleInput}"${styleUrl !== styleInput ? ` (${styleUrl})` : ''}.`
              }
            ]
          });
        });
      });
    }
  };
}
