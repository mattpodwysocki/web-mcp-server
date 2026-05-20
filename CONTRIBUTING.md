# Contributing to Mapbox WebMCP Server

Thank you for your interest in contributing! Please read this guide before submitting a pull request.

## Getting Started

```bash
git clone https://github.com/mapbox/web-mcp-server.git
cd web-mcp-server
npm install
npm run type-check
npm run lint
```

For the demo you'll need a Mapbox access token:

```bash
echo "VITE_MAPBOX_TOKEN=pk.your_token_here" > .env
npm run dev
```

## Pull Requests

- Keep PRs small and focused on a single change
- **Always update `CHANGELOG.md`** — add your entry under the `Unreleased` section with the PR number
- All CI checks must pass before merging (lint, format, type-check)
- At least one maintainer approval is required

## Standards & Guidelines

| Document | Contents |
|----------|----------|
| [CLAUDE.md](./CLAUDE.md) | Patterns and workflows for contributors using Claude Code |
| [AGENTS.md](./AGENTS.md) | Guide for other AI coding assistants (Cursor, Continue, Aider, etc.) |

## Quick Reference

### Adding a New Tool

1. Create `src/tools/my-tool/MyTool.ts` — export a `createMyTool(map, ...args)` factory function returning a `ToolDescriptor`
2. Add to `src/tools/index.ts` barrel
3. Register in `src/index.ts` `registerMapboxTools()` function
4. Add a card to `demo/main.ts` sidebar

### Tool factory pattern

```typescript
import type mapboxgl from 'mapbox-gl';
import type { ToolDescriptor } from '../../types.js';

export function createMyTool(map: mapboxgl.Map): ToolDescriptor {
  return {
    name: 'my_tool',
    description: 'What the tool does, written for an AI agent.',
    annotations: { title: 'My Tool', readOnlyHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        longitude: { type: 'number', description: 'Longitude', minimum: -180, maximum: 180 },
        latitude: { type: 'number', description: 'Latitude', minimum: -90, maximum: 90 }
      },
      required: ['longitude', 'latitude']
    },
    execute(params): ToolResponse {
      // interact with `map`
      return { content: [{ type: 'text', text: 'Done.' }] };
    }
  };
}
```

### Before Committing

```bash
npm run type-check   # Must pass
npm run lint         # Must pass (auto-fixed by pre-commit hook)
npm run format       # Must pass (auto-fixed by pre-commit hook)
```

### Changelog Format

```markdown
## Unreleased

### Features Added

- **my_tool**: Description of what changed and why (#PR_NUMBER)
```

## Security

- Never commit Mapbox tokens — use `.env` (already in `.gitignore`)
- Run `npm audit` if you add or update dependencies
- Validate all user-supplied inputs before passing them to Mapbox GL JS APIs
