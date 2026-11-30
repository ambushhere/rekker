import type Anthropic from '@anthropic-ai/sdk'

// The browser runs the tool loop; the server only holds the API key and calls Claude.
export type Msg = Anthropic.MessageParam
export type ToolUse = Anthropic.ToolUseBlock

export async function ask(messages: Msg[]): Promise<{ content: Anthropic.ContentBlock[]; stop_reason: string | null }> {
  const r = await fetch('/api/ask', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages }),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? `server ${r.status}`)
  return j
}
