import type { ToolDescriptor, ToolResponse } from '../src/types.js';

// ---------------------------------------------------------------------------
// Demo-only data tools. These call Mapbox's public REST APIs directly from
// the browser using the same public VITE_MAPBOX_TOKEN the map already uses.
// They deliberately live in demo/, not src/tools/ — CLAUDE.md's "no network
// calls from tools" rule scopes the shipped library, not this demo. They
// stand in for what docs/design.md calls the "server-side MCP" half of the
// two-MCP story, just implemented as browser fetches for a self-contained
// demo.
// ---------------------------------------------------------------------------

interface SearchBoxFeature {
  properties: {
    name: string;
    full_address?: string;
  };
  geometry: {
    coordinates: [number, number];
  };
}

interface SearchBoxResponse {
  features: SearchBoxFeature[];
}

function featureToResult(f: SearchBoxFeature) {
  return {
    longitude: f.geometry.coordinates[0],
    latitude: f.geometry.coordinates[1],
    name: f.properties.name,
    address: f.properties.full_address
  };
}

export function createGeocodePlaceTool(mapboxToken: string): ToolDescriptor {
  return {
    name: 'geocode_place',
    description:
      'Look up a named place (landmark, POI, address) and return its coordinates. Use this to find where a specific place is. ' +
      'Pass just the place name (e.g. "Louvre Museum") — do NOT append ", City" to the query, which tends to surface unrelated ' +
      'listings whose descriptions happen to mention the city. To disambiguate a common name, use proximity_longitude/proximity_latitude instead.',
    annotations: {
      title: 'Geocode Place',
      readOnlyHint: true,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Name or address of the place to look up, e.g. "Eiffel Tower".'
        },
        proximity_longitude: {
          type: 'number',
          description: 'Optional longitude to bias results toward.',
          minimum: -180,
          maximum: 180
        },
        proximity_latitude: {
          type: 'number',
          description: 'Optional latitude to bias results toward.',
          minimum: -90,
          maximum: 90
        }
      },
      required: ['query']
    },
    async execute(params): Promise<ToolResponse> {
      const query = params.query as string;
      const proxLng = params.proximity_longitude as number | undefined;
      const proxLat = params.proximity_latitude as number | undefined;

      const url = new URL('https://api.mapbox.com/search/searchbox/v1/forward');
      url.searchParams.set('q', query);
      url.searchParams.set('limit', '1');
      url.searchParams.set('access_token', mapboxToken);
      if (proxLng !== undefined && proxLat !== undefined) {
        url.searchParams.set('proximity', `${proxLng},${proxLat}`);
      }

      const res = await fetch(url);
      if (!res.ok) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: geocoding request failed (${res.status}).`
            }
          ]
        };
      }

      const data = (await res.json()) as SearchBoxResponse;
      if (data.features.length === 0) {
        return {
          content: [{ type: 'text', text: `No results found for "${query}".` }]
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(featureToResult(data.features[0]), null, 2)
          }
        ]
      };
    }
  };
}

export function createSearchCategoryTool(mapboxToken: string): ToolDescriptor {
  return {
    name: 'search_category',
    description:
      'Search for places near a location by category (e.g. "coffee", "restaurant", "museum"). Returns a list of nearby matches.',
    annotations: {
      title: 'Search Category',
      readOnlyHint: true,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description:
            'Category to search for, e.g. "coffee", "restaurant", "museum".'
        },
        proximity_longitude: {
          type: 'number',
          description: 'Longitude to search near.',
          minimum: -180,
          maximum: 180
        },
        proximity_latitude: {
          type: 'number',
          description: 'Latitude to search near.',
          minimum: -90,
          maximum: 90
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results. Defaults to 5.',
          minimum: 1,
          maximum: 25,
          default: 5
        }
      },
      required: ['category', 'proximity_longitude', 'proximity_latitude']
    },
    async execute(params): Promise<ToolResponse> {
      const category = params.category as string;
      const proxLng = params.proximity_longitude as number;
      const proxLat = params.proximity_latitude as number;
      const limit = (params.limit as number | undefined) ?? 5;

      const url = new URL(
        `https://api.mapbox.com/search/searchbox/v1/category/${encodeURIComponent(category)}`
      );
      url.searchParams.set('proximity', `${proxLng},${proxLat}`);
      url.searchParams.set('limit', String(limit));
      url.searchParams.set('access_token', mapboxToken);

      const res = await fetch(url);
      if (!res.ok) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: category search failed (${res.status}).`
            }
          ]
        };
      }

      const data = (await res.json()) as SearchBoxResponse;
      if (data.features.length === 0) {
        return {
          content: [
            { type: 'text', text: `No "${category}" results found nearby.` }
          ]
        };
      }

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(data.features.map(featureToResult), null, 2)
          }
        ]
      };
    }
  };
}

interface DirectionsResponse {
  routes: Array<{
    geometry: GeoJSON.LineString;
    distance: number;
    duration: number;
  }>;
}

export function createGetDirectionsTool(mapboxToken: string): ToolDescriptor {
  return {
    name: 'get_directions',
    description:
      'Get a route between an ordered list of coordinates. Returns GeoJSON geometry (pass it directly to show_route), plus distance and duration.',
    annotations: {
      title: 'Get Directions',
      readOnlyHint: true,
      idempotentHint: true
    },
    inputSchema: {
      type: 'object',
      properties: {
        coordinates: {
          type: 'string',
          description:
            'JSON-encoded array of stops in visit order, e.g. ' +
            '\'[{"longitude":2.29,"latitude":48.86},{"longitude":2.33,"latitude":48.86}]\'.'
        },
        profile: {
          type: 'string',
          description: 'Routing profile. Defaults to "walking".',
          enum: ['driving', 'walking', 'cycling'],
          default: 'walking'
        }
      },
      required: ['coordinates']
    },
    async execute(params): Promise<ToolResponse> {
      const coordinatesStr = params.coordinates as string;
      const profile = (params.profile as string | undefined) ?? 'walking';

      let stops: Array<{ longitude: number; latitude: number }>;
      try {
        stops = JSON.parse(coordinatesStr);
      } catch {
        return {
          content: [
            {
              type: 'text',
              text: 'Error: coordinates parameter is not valid JSON.'
            }
          ]
        };
      }

      if (!Array.isArray(stops) || stops.length < 2) {
        return {
          content: [
            {
              type: 'text',
              text: 'Error: coordinates must be an array of at least 2 stops.'
            }
          ]
        };
      }

      const coordPath = stops
        .map((s) => `${s.longitude},${s.latitude}`)
        .join(';');
      const url = new URL(
        `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordPath}`
      );
      url.searchParams.set('geometries', 'geojson');
      url.searchParams.set('overview', 'full');
      url.searchParams.set('access_token', mapboxToken);

      const res = await fetch(url);
      if (!res.ok) {
        return {
          content: [
            {
              type: 'text',
              text: `Error: directions request failed (${res.status}).`
            }
          ]
        };
      }

      const data = (await res.json()) as DirectionsResponse;
      if (data.routes.length === 0) {
        return {
          content: [
            { type: 'text', text: 'No route found between those stops.' }
          ]
        };
      }

      const route = data.routes[0];
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                geometry: route.geometry,
                distance: route.distance,
                duration: route.duration
              },
              null,
              2
            )
          }
        ]
      };
    }
  };
}
