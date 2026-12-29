/**
 * Providers whose hooks send Claude-Code-shaped payloads (hook_event_name,
 * session_id, cwd, tool_name, ...). They reuse the Claude Code normalizer with
 * their own provider id. The same sanitizing hook script posts them.
 *   codex       - OpenAI Codex CLI hooks (~/.codex/hooks.json)
 *   antigravity - activity synthesized by the local relay from Antigravity's
 *                 conversation files (Antigravity has no hook API)
 */
import type { ProviderAdapter } from './types.ts';
import { normalizeClaudeCode } from './claude-code/normalize.ts';

export const codexAdapter: ProviderAdapter = {
  id: 'codex',
  displayName: 'OpenAI Codex CLI',
  implemented: true,
  normalize: (body, receivedAt) => normalizeClaudeCode(body, receivedAt, 'codex'),
};

export const antigravityAdapter: ProviderAdapter = {
  id: 'antigravity',
  displayName: 'Google Antigravity',
  implemented: true,
  normalize: (body, receivedAt) => normalizeClaudeCode(body, receivedAt, 'antigravity'),
};
