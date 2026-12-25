#!/usr/bin/env node
/**
 * movoa-ugc-ad-mcp — Zero-dependency stdio MCP server for Movoa AI video workflows.
 * Provides deterministic UGC/storyboard planning, model pacing selection,
 * hosted MCP discovery (https://movoa.ai/api/mcp), and REST generation/polling.
 */
import readline from 'node:readline';

export const MOVOA_BASE_URL = (process.env.MOVOA_BASE_URL || 'https://movoa.ai').replace(/\/$/, '');

export const MODELS = {
  'minimax-h3': {
    name: 'MiniMax H3',
    durations: [4, 5, 6, 7, 8, 9, 10, 12, 15],
    resolutions: ['480p', '768p'],
    nativeAudio: true,
    unlimitedRelaxedOnPaid: true,
    bestFor: 'Multi-take UGC hooks, talking characters, series drafts, and rapid iteration with sound',
  },
  'grok-imagine-video-1-5': {
    name: 'Grok Imagine Video 1.5',
    durations: [10, 15],
    resolutions: ['720p'],
    nativeAudio: true,
    unlimitedRelaxedOnPaid: true,
    bestFor: '15-second 720p narrative beats and creator-style clips with synchronized audio',
  },
  'veo-3-1-fast': {
    name: 'Veo 3.1 Fast',
    durations: [8],
    resolutions: ['720p'],
    nativeAudio: true,
    unlimitedRelaxedOnPaid: false,
    bestFor: '8-second high-coherence commercial and product hero shots with native sound',
  },
  'seedance-2-5': {
    name: 'Seedance 2.5',
    durations: [5, 10, 15, 20, 25, 30],
    resolutions: ['480p', '720p'],
    nativeAudio: true,
    unlimitedRelaxedOnPaid: false,
    bestFor: 'Single-take continuous shots up to 30 seconds with synchronized sound',
  },
};

export function planUgcStoryboard({
  product,
  audience = 'everyday buyers',
  hookAngle = 'problem-solution',
  aspectRatio = '9:16',
  targetSeconds = 15,
  model = 'minimax-h3',
}) {
  if (!product || typeof product !== 'string') {
    throw new Error('product is required and must be a non-empty string');
  }
  const spec = MODELS[model] || MODELS['minimax-h3'];
  const clamped = Math.max(8, Math.min(30, Number(targetSeconds) || 15));
  const shots = [
    {
      shot: 1,
      role: 'Hook',
      seconds: Math.max(3, Math.round(clamped * 0.25)),
      camera: 'Handheld close-up, natural daylight, slight push-in',
      visual: `Creator holds ${product} directly toward camera (${hookAngle}) for ${audience}.`,
      audioCue: 'Spoken first-person hook, crisp room tone, zero background clutter.',
    },
    {
      shot: 2,
      role: 'Demo',
      seconds: Math.max(4, Math.round(clamped * 0.45)),
      camera: 'Medium tabletop shot with steady framing and clean motion',
      visual: `${product} shown in real everyday use with clear before/after result.`,
      audioCue: 'Natural foley sound of the product in action plus concise voice explanation.',
    },
    {
      shot: 3,
      role: 'Payoff & CTA',
      seconds: Math.max(3, clamped - Math.max(3, Math.round(clamped * 0.25)) - Math.max(4, Math.round(clamped * 0.45))),
      camera: 'Eye-level medium close-up, warm authentic reaction',
      visual: `Creator shows finished outcome with ${product} clearly visible in ${aspectRatio} frame.`,
      audioCue: 'Direct closing line with natural inflection and clean audio tail.',
    },
  ];
  return {
    product,
    audience,
    aspectRatio,
    totalSeconds: shots.reduce((s, x) => s + x.seconds, 0),
    recommendedModel: spec.name,
    nativeAudio: spec.nativeAudio,
    unlimitedRelaxedOnPaid: spec.unlimitedRelaxedOnPaid,
    shots,
    movoaPrompt: shots
      .map((s) => `[Shot ${s.shot} ${s.seconds}s - ${s.role}] ${s.camera}. ${s.visual} Audio: ${s.audioCue}`)
      .join(' '),
  };
}

export function selectMovoaModel({ durationSec = 10, needsMultiTakeIteration = true, needsSingleTakeLong = false }) {
  const d = Number(durationSec) || 10;
  if (needsSingleTakeLong || d > 15) {
    return { model: 'seedance-2-5', ...MODELS['seedance-2-5'], reason: 'Supports continuous single takes up to 30s with audio.' };
  }
  if (needsMultiTakeIteration && d >= 10) {
    return { model: 'grok-imagine-video-1-5', ...MODELS['grok-imagine-video-1-5'], reason: '15s 720p native-audio model covered by paid unlimited relaxed lane on Creator+.' };
  }
  if (!needsMultiTakeIteration && d <= 8) {
    return { model: 'veo-3-1-fast', ...MODELS['veo-3-1-fast'], reason: '8s native-audio model tailored for final hero shots.' };
  }
  return { model: 'minimax-h3', ...MODELS['minimax-h3'], reason: 'Fastest multi-take iteration with native sound and paid relaxed unlimited queue.' };
}

export async function discoverHostedMcpTools(baseUrl = MOVOA_BASE_URL) {
  const res = await fetch(`${baseUrl}/api/mcp`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Movoa MCP HTTP ${res.status}: ${text.slice(0, 200)}`);
  try {
    return JSON.parse(text);
  } catch {
    const dataLine = text.split('\n').find((l) => l.startsWith('data:'));
    if (dataLine) return JSON.parse(dataLine.slice(5).trim());
    return { raw: text.slice(0, 500) };
  }
}

export async function generateVideo({ prompt, model = 'minimax-h3', aspectRatio = '9:16', duration = 6, resolution, imageUrl, apiKey = process.env.MOVOA_API_KEY, baseUrl = MOVOA_BASE_URL }) {
  if (!apiKey) throw new Error('MOVOA_API_KEY is required (create a key at https://movoa.ai/settings/apikeys)');
  const options = {
    sound: true,
    aspect_ratio: aspectRatio,
    duration,
    ...(resolution ? { resolution } : {}),
    ...(imageUrl ? { image_input: [imageUrl] } : {}),
  };
  const payload = {
    provider: 'auto',
    mediaType: 'video',
    scene: imageUrl ? 'image-to-video' : 'text-to-video',
    model,
    prompt,
    options,
  };
  const res = await fetch(`${baseUrl}/api/ai/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  let json;
  try { json = JSON.parse(body); } catch { json = { raw: body.slice(0, 300) }; }
  if (!res.ok || (typeof json.code === 'number' && json.code !== 0)) {
    const err = new Error(`Movoa API error (HTTP ${res.status}): ${json.message || json.error || body.slice(0, 160)}`);
    err.status = res.status;
    err.code = json.code;
    err.body = json;
    throw err;
  }
  return json.data ?? json;
}

export async function checkTaskStatus({ taskId, apiKey = process.env.MOVOA_API_KEY, baseUrl = MOVOA_BASE_URL }) {
  if (!apiKey) throw new Error('MOVOA_API_KEY is required');
  if (!taskId) throw new Error('taskId is required');
  const res = await fetch(`${baseUrl}/api/ai/query`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ taskId }),
  });
  const body = await res.text();
  let json;
  try { json = JSON.parse(body); } catch { json = { raw: body.slice(0, 300) }; }
  if (!res.ok || (typeof json.code === 'number' && json.code !== 0)) {
    const err = new Error(`Movoa query error (HTTP ${res.status}): ${json.message || json.error || body.slice(0, 160)}`);
    err.status = res.status;
    err.code = json.code;
    err.body = json;
    throw err;
  }
  return json.data ?? json;
}

export const TOOLS = [
  {
    name: 'plan_ugc_storyboard',
    description: 'Create a 3-shot UGC or short-form ad storyboard with native audio cues and a ready-to-run Movoa prompt (works offline, no API key required).',
    inputSchema: {
      type: 'object',
      properties: {
        product: { type: 'string', description: 'Product or topic featured in the UGC clip' },
        audience: { type: 'string', description: 'Target viewer persona' },
        hookAngle: { type: 'string', description: 'Opening hook angle (e.g. problem-solution, unboxing, before-after)' },
        aspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1'], default: '9:16' },
        targetSeconds: { type: 'number', minimum: 8, maximum: 30, default: 15 },
        model: { type: 'string', enum: Object.keys(MODELS), default: 'minimax-h3' },
      },
      required: ['product'],
    },
  },
  {
    name: 'select_movoa_video_model',
    description: 'Choose the right Movoa video model (MiniMax H3, Grok Imagine Video 1.5, Veo 3.1 Fast, Seedance 2.5) by duration and multi-take workflow (offline).',
    inputSchema: {
      type: 'object',
      properties: {
        durationSec: { type: 'number', default: 10 },
        needsMultiTakeIteration: { type: 'boolean', default: true },
        needsSingleTakeLong: { type: 'boolean', default: false },
      },
    },
  },
  {
    name: 'discover_movoa_mcp_tools',
    description: 'Query Movoa hosted Streamable HTTP MCP endpoint (https://movoa.ai/api/mcp) for live tool schemas without an API key.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'generate_movoa_video',
    description: 'Submit a text-to-video or image-to-video generation request with native sound to Movoa using MOVOA_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        model: { type: 'string', enum: Object.keys(MODELS), default: 'minimax-h3' },
        aspectRatio: { type: 'string', enum: ['9:16', '16:9', '1:1'], default: '9:16' },
        duration: { type: 'number', default: 6 },
        imageUrl: { type: 'string' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'check_movoa_task',
    description: 'Poll the status and output video URL of a Movoa generation taskId.',
    inputSchema: {
      type: 'object',
      properties: { taskId: { type: 'string' } },
      required: ['taskId'],
    },
  },
];

export async function handleRpc(msg) {
  const { id, method, params = {} } = msg;
  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'movoa-ugc-ad-mcp', version: '1.0.0' },
      },
    };
  }
  if (method === 'notifications/initialized') return null;
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }
  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params;
    try {
      let data;
      if (name === 'plan_ugc_storyboard') data = planUgcStoryboard(args);
      else if (name === 'select_movoa_video_model') data = selectMovoaModel(args);
      else if (name === 'discover_movoa_mcp_tools') data = await discoverHostedMcpTools();
      else if (name === 'generate_movoa_video') data = await generateVideo(args);
      else if (name === 'check_movoa_task') data = await checkTaskStatus(args);
      else throw new Error(`Unknown tool: ${name}`);
      return {
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] },
      };
    } catch (e) {
      return {
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: e.message }] },
      };
    }
  }
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on('line', async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const msg = JSON.parse(trimmed);
      const reply = await handleRpc(msg);
      if (reply) process.stdout.write(JSON.stringify(reply) + '\n');
    } catch (err) {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: err.message } }) + '\n');
    }
  });
}
