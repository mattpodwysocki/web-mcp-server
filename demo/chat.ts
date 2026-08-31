import Anthropic from '@anthropic-ai/sdk';
import type { ToolResponse } from '../src/types.js';

const STORAGE_KEY = 'webmcp-demo:anthropic-key';
const WORKSPACE_STORAGE_KEY = 'webmcp-demo:anthropic-workspace-id';
const MODEL = 'claude-opus-5';
const MAX_ITERATIONS = 8;

const SYSTEM_PROMPT = `You are a trip-planning assistant with direct control over a live Mapbox map. Plan the user's trip by finding real places and drawing them on the map — never invent coordinates.

Workflow: if you're starting a new trip plan (not just adjusting the existing one), call clear_markers first. Then use geocode_place or search_category to find real places, add each stop with add_marker (call it once per stop — never call it twice for the same stop), use get_directions to get a real route between stops (pass its "geometry" straight into show_route), and finish with fit_bounds so the whole trip is framed on screen. Keep replies short — the map is the answer, not a wall of text.

Important: when calling geocode_place, pass just the place name (e.g. "Louvre Museum"), never "Landmark, City" — that combination tends to surface unrelated listings instead of the landmark itself. Use proximity_longitude/proximity_latitude to disambiguate a common name instead of adding the city to the query text.`;

export interface InitChatOptions {
  onToolCall: (
    name: string,
    params: Record<string, unknown>,
    response: ToolResponse
  ) => void;
}

function getStoredKey(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

function setStoredKey(key: string): void {
  localStorage.setItem(STORAGE_KEY, key);
}

function clearStoredKey(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(WORKSPACE_STORAGE_KEY);
}

function getStoredWorkspaceId(): string | null {
  return localStorage.getItem(WORKSPACE_STORAGE_KEY);
}

function setStoredWorkspaceId(workspaceId: string): void {
  if (workspaceId) {
    localStorage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
  } else {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
  }
}

// Tolerates common paste mistakes — e.g. copying a whole `export
// ANTHROPIC_API_KEY=sk-ant-...` line or a quoted .env value — by pulling out
// just the key token rather than requiring an exact paste.
function extractApiKey(rawInput: string): string | null {
  const match = rawInput.match(/sk-ant-[A-Za-z0-9_-]+/);
  return match ? match[0] : rawInput.trim() || null;
}

function appendMessage(
  role: 'user' | 'assistant' | 'error',
  text: string
): void {
  const list = document.getElementById('chat-messages');
  if (!list) return;

  const emptyState = list.querySelector('.empty-state');
  if (emptyState) emptyState.remove();

  const bubble = document.createElement('div');
  bubble.className = `chat-bubble chat-bubble-${role}`;
  bubble.textContent = text;
  list.appendChild(bubble);
  list.scrollTop = list.scrollHeight;
}

function setPending(pending: boolean): void {
  const input = document.getElementById(
    'chat-input'
  ) as HTMLInputElement | null;
  const sendBtn = document.getElementById(
    'chat-send'
  ) as HTMLButtonElement | null;
  if (input) input.disabled = pending;
  if (sendBtn) sendBtn.disabled = pending;
  if (sendBtn) sendBtn.textContent = pending ? 'Thinking…' : 'Send';
}

function getToolsForModel(): Anthropic.Tool[] {
  const tools = navigator.modelContextTesting?.listTools() ?? [];
  return tools.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.inputSchema
      ? JSON.parse(tool.inputSchema)
      : { type: 'object', properties: {} }
  }));
}

async function runToolCalls(
  toolUseBlocks: Anthropic.ToolUseBlock[],
  onToolCall: InitChatOptions['onToolCall']
): Promise<Anthropic.ToolResultBlockParam[]> {
  const results: Anthropic.ToolResultBlockParam[] = [];

  for (const block of toolUseBlocks) {
    const params = block.input as Record<string, unknown>;
    try {
      const raw = await navigator.modelContextTesting!.executeTool(
        block.name,
        JSON.stringify(params)
      );
      const response = raw
        ? (JSON.parse(raw) as ToolResponse)
        : { content: [{ type: 'text' as const, text: '' }] };

      onToolCall(block.name, params, response);

      results.push({
        type: 'tool_result',
        tool_use_id: block.id,
        content: response.content
          .filter((c) => c.type === 'text' && c.text)
          .map((c) => c.text as string)
          .join('\n')
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({
        type: 'tool_result',
        tool_use_id: block.id,
        content: `Error: ${message}`,
        is_error: true
      });
    }
  }

  return results;
}

async function sendMessage(
  client: Anthropic,
  userText: string,
  onToolCall: InitChatOptions['onToolCall']
) {
  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userText }
  ];

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      tools: getToolsForModel(),
      messages
    });

    const toolUseBlocks = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === 'tool_use'
    );

    if (response.stop_reason !== 'tool_use' || toolUseBlocks.length === 0) {
      const text = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('\n');
      appendMessage('assistant', text || '(no response)');
      return;
    }

    messages.push({ role: 'assistant', content: response.content });
    const toolResults = await runToolCalls(toolUseBlocks, onToolCall);
    messages.push({ role: 'user', content: toolResults });
  }

  appendMessage(
    'error',
    'Stopped after too many steps — try a smaller request.'
  );
}

export function initChat({ onToolCall }: InitChatOptions): void {
  const form = document.getElementById('chat-form') as HTMLFormElement | null;
  const input = document.getElementById(
    'chat-input'
  ) as HTMLInputElement | null;
  const keyForm = document.getElementById('key-form') as HTMLFormElement | null;
  const keyInput = document.getElementById(
    'key-input'
  ) as HTMLInputElement | null;
  const workspaceInput = document.getElementById(
    'workspace-input'
  ) as HTMLInputElement | null;
  const changeKeyLink = document.getElementById('change-key');
  if (
    !form ||
    !input ||
    !keyForm ||
    !keyInput ||
    !workspaceInput ||
    !changeKeyLink
  )
    return;

  function showKeyForm(show: boolean): void {
    keyForm!.style.display = show ? 'flex' : 'none';
    form!.style.display = show ? 'none' : 'flex';
  }

  showKeyForm(!getStoredKey());

  keyForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const key = extractApiKey(keyInput.value);
    if (!key) return;
    setStoredKey(key);
    setStoredWorkspaceId(workspaceInput.value.trim());
    keyInput.value = '';
    workspaceInput.value = '';
    showKeyForm(false);
  });

  changeKeyLink.addEventListener('click', (e) => {
    e.preventDefault();
    clearStoredKey();
    showKeyForm(true);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    const apiKey = getStoredKey();
    if (!apiKey) {
      showKeyForm(true);
      return;
    }

    input.value = '';
    appendMessage('user', text);
    setPending(true);

    try {
      const workspaceId = getStoredWorkspaceId();
      const client = new Anthropic({
        apiKey,
        dangerouslyAllowBrowser: true,
        defaultHeaders: workspaceId
          ? { 'anthropic-workspace-id': workspaceId }
          : undefined
      });
      await sendMessage(client, text, onToolCall);
    } catch (err) {
      if (
        err instanceof Anthropic.AuthenticationError &&
        err.message.includes('CORS')
      ) {
        appendMessage(
          'error',
          "Your Anthropic organization's settings block direct browser API access (this is an org-level policy, not a problem with your key). " +
            'Try a personal Anthropic account key instead, or use the "Use with Claude Desktop instead" option below.'
        );
      } else if (err instanceof Anthropic.AuthenticationError) {
        appendMessage('error', 'Invalid API key. Please re-enter it.');
        clearStoredKey();
        showKeyForm(true);
      } else if (err instanceof Anthropic.RateLimitError) {
        appendMessage('error', 'Rate limited — try again in a moment.');
      } else if (err instanceof Anthropic.APIError) {
        appendMessage('error', `API error: ${err.message}`);
      } else {
        appendMessage(
          'error',
          err instanceof Error ? err.message : String(err)
        );
      }
    } finally {
      setPending(false);
    }
  });
}
