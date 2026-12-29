import { afterEach, describe, expect, it } from 'vitest';
import { normalizeClaudeCode } from '../server/adapters/claude-code/index.ts';
import { OfficeEngine } from '../shared/engine.ts';
import { patchFile, sanitizePayload, summarizeCommand } from '../integrations/claude-code/hook.mjs';

const env = (payload: Record<string, unknown>) => ({ v: 1, source: 'hook', ts: 1000, payload });

describe('opt-in work details', () => {
  afterEach(() => {
    delete process.env.ORCA_APP_VERSION;
    delete process.env.ORCA_AGENT_SESSION_ID;
  });

  it('summarizes shell commands without arguments', () => {
    expect(summarizeCommand('cd /x && FOO=1 git push origin main')).toBe('git push');
    expect(summarizeCommand(['bash', '-lc', 'npm run build'])).toBe('npm run');
    expect(summarizeCommand('rg secret-term src')).toBe('rg');
    expect(summarizeCommand('curl -H "Authorization: x" https://a')).toBe('curl');
    expect(summarizeCommand(42)).toBeUndefined();
  });

  it('reads the first file of an apply_patch body', () => {
    expect(patchFile({ input: '*** Begin Patch\n*** Update File: src/a/Router.tsx\n@@' })).toBe('Router.tsx');
    expect(patchFile({})).toBeUndefined();
  });

  it('only sends prompt titles and commands when enabled', () => {
    const prompt = { hook_event_name: 'UserPromptSubmit', session_id: 's1', prompt: 'Fix the login bug' };
    expect(sanitizePayload(prompt)?.prompt_title).toBeUndefined();
    expect(sanitizePayload(prompt, { shareTaskTitles: true })?.prompt_title).toBe('Fix the login bug');
    const bash = { hook_event_name: 'PreToolUse', session_id: 's1', tool_name: 'Bash', tool_input: { command: 'npm test' } };
    expect(sanitizePayload(bash)?.tool_detail).toBeUndefined();
    expect(sanitizePayload(bash, { shareCommands: true })?.tool_detail).toEqual({ command: 'npm test' });
  });

  it('marks Orca sessions', () => {
    process.env.ORCA_APP_VERSION = '1.0.0';
    expect(sanitizePayload({ hook_event_name: 'Stop', session_id: 's1' })?.launcher).toBe('orca');
  });

  it('shows the task, tool detail and Orca role in the engine', () => {
    const engine = new OfficeEngine({}, () => 1000);
    const feed = (p: Record<string, unknown>) => {
      for (const e of normalizeClaudeCode(env({ session_id: 's1', launcher: 'orca', ...p }), 1000)) engine.ingest(e);
    };
    feed({ hook_event_name: 'UserPromptSubmit', prompt_title: 'Fix the login bug' });
    feed({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_detail: { command: 'npm test' } });
    const agent = engine.snapshot().agents[0];
    expect(agent.role).toBe('Claude Code · Orca');
    expect(agent.currentTask).toBe('Fix the login bug');
    expect(agent.currentTool).toBe('Bash · npm test');
  });
});
