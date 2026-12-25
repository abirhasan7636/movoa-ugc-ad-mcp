import test from 'node:test';
import assert from 'node:assert/strict';
import {
  planUgcStoryboard,
  selectMovoaModel,
  discoverHostedMcpTools,
  generateVideo,
  checkTaskStatus,
  handleRpc,
} from '../src/index.mjs';

test('planUgcStoryboard builds 3 timed shots with audio cues', () => {
  const res = planUgcStoryboard({ product: 'Ceramic pour-over kettle', targetSeconds: 15, aspectRatio: '9:16' });
  assert.equal(res.shots.length, 3);
  assert.equal(res.totalSeconds, 15);
  assert.equal(res.nativeAudio, true);
  assert.match(res.movoaPrompt, /Ceramic pour-over kettle/);
});

test('selectMovoaModel picks Seedance 2.5 for single takes over 15s', () => {
  const res = selectMovoaModel({ durationSec: 25, needsSingleTakeLong: true });
  assert.equal(res.model, 'seedance-2-5');
});

test('handleRpc initialize and tools/list follow MCP JSON-RPC 2.0', async () => {
  const init = await handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(init.result.serverInfo.name, 'movoa-ugc-ad-mcp');
  const list = await handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 5);
});

test('live hosted MCP discovery returns generate_video tool', async () => {
  const live = await discoverHostedMcpTools();
  const tools = live?.result?.tools || [];
  assert.ok(tools.some((t) => t.name === 'generate_video'), 'expected generate_video in hosted MCP tools/list');
});

test('live query endpoint rejects invalid API key cleanly (401)', async () => {
  await assert.rejects(
    () => checkTaskStatus({ taskId: 'invalid-smoke-check', apiKey: 'sk-invalid-smoke-check' }),
    (err) => err.status === 401 || err.code === -1
  );
});

test('live generate endpoint rejects invalid API key cleanly', async () => {
  await assert.rejects(
    () => generateVideo({ prompt: 'test clip', apiKey: 'sk-invalid-smoke-check' }),
    (err) => err.status === 401 || err.code === -1
  );
});
