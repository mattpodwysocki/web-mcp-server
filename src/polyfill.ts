import type {
  ModelContextProvider,
  ToolDescriptor,
  RegisterOptions
} from './types.js';

function installPolyfill(): void {
  if (navigator.modelContext) return;

  window.__webmcp_tools = [];

  const provider: ModelContextProvider = {
    registerTool(tool: ToolDescriptor, options?: RegisterOptions): void {
      const tools = window.__webmcp_tools ?? [];
      tools.push(tool);
      window.__webmcp_tools = tools;

      options?.signal?.addEventListener('abort', () => {
        window.__webmcp_tools = (window.__webmcp_tools ?? []).filter(
          (t) => t !== tool
        );
      });

      console.debug(`[WebMCP polyfill] Registered tool: ${tool.name}`);
    }
  };

  Object.defineProperty(navigator, 'modelContext', {
    value: provider,
    writable: false,
    configurable: false
  });
}

export { installPolyfill };
