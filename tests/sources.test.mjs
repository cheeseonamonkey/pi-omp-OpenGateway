import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOpenRouter, normalizeModelsDev, validateRoster } from '../src/core/index.ts';
import { A, B, row, roster } from './support.mjs';

test('OpenGateway roster accepts OpenAI-style list and preserves creator/model IDs', () => {
  const rows = validateRoster(roster(row(A), row(B)));
  assert.deepEqual(rows.map(r => r.id), [A, B]);
});
test('OpenGateway roster rejects malformed identities and envelopes', () => {
  assert.throws(() => validateRoster({ object: 'list', data: [{}] }));
  assert.throws(() => validateRoster({ object: 'list', data: [{ id: 1 }] }));
  assert.throws(() => validateRoster({ object: 'list', data: null }));
  assert.throws(() => validateRoster({ error: { message: 'boom' }, data: [] }));
});
test('conflicting duplicate identity in roster is rejected', () => {
  assert.throws(() => validateRoster({ object: 'list', data: [row(A), row(A, { owned_by: 'other' })] }));
});

test('OpenRouter normalization maps fields and drops invalid IDs', () => {
  const raw = { data: [
    { id: A, name: 'GPT-4o mini', description: 'd', context_length: 128000,
      top_provider: { max_completion_tokens: 16384 },
      architecture: { input_modalities: ['text', 'image'] },
      supported_parameters: ['tools', 'reasoning', 'temperature'],
      benchmarks: [{ name: 'x', value: 1 }] },
    { id: 'bad id', name: 'x' },
  ] };
  const rows = normalizeOpenRouter(raw);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, A);
  assert.equal(rows[0].contextWindow, 128000);
  assert.equal(rows[0].maxOutput, 16384);
  assert.equal(rows[0].vision, true);
  assert.equal(rows[0].tools, true);
  assert.equal(rows[0].reasoning, true);
});

test('Models.dev normalization namespaces provider-prefixed IDs', () => {
  const raw = { openai: { models: { 'gpt-4o-mini': {
    name: 'GPT-4o mini', limit: { context: 128000, output: 16384 },
    tool_call: true, reasoning: false, modalities: { input: ['text', 'image'] },
  } } } };
  const rows = normalizeModelsDev(raw);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, 'openai/gpt-4o-mini');
  assert.equal(rows[0].contextWindow, 128000);
  assert.equal(rows[0].vision, true);
});
