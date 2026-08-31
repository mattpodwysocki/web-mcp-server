export interface JSONSchemaProperty {
  type: string;
  description: string;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
}

export interface JSONSchema {
  type: 'object';
  properties: Record<string, JSONSchemaProperty>;
  required?: string[];
}

export interface AgentInterface {
  requestUserInteraction(callback: () => Promise<unknown>): Promise<unknown>;
}

export interface ToolContent {
  type: 'text' | 'image';
  text?: string;
  data?: string;
  mimeType?: string;
}

export interface ToolResponse {
  content: ToolContent[];
}

export type ExecuteFunction = (
  params: Record<string, unknown>,
  agent: AgentInterface
) => ToolResponse | Promise<ToolResponse>;

export interface ToolDescriptor {
  name: string;
  description: string;
  inputSchema: JSONSchema;
  execute: ExecuteFunction;
  annotations?: {
    title?: string;
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
  };
}

export interface RegisterOptions {
  signal?: AbortSignal;
}

export interface MapStop {
  longitude: number;
  latitude: number;
  label?: string;
}

export interface ModelContextProvider {
  registerTool(tool: ToolDescriptor, options?: RegisterOptions): void;
}

declare global {
  interface Navigator {
    modelContext: ModelContextProvider;
  }
  interface Window {
    __webmcp_tools?: ToolDescriptor[];
  }
}
