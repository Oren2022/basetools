/**
 * BaseTools V3 — Zero-Cost Cloudflare Pages Serverless AI Architect Proxy
 * Route: POST /api/generate
 *
 * Automatically supports ANY ONE of these 3 zero-cost / low-cost AI backends via Cloudflare env vars:
 *   1) env.AI_API_KEY (+ optional AI_BASE_URL, AI_MODEL) — DeepSeek / SiliconFlow / OpenAI / OpenRouter
 *   2) env.GEMINI_API_KEY — Google Gemini API (Free Tier)
 *   3) env.AI — Cloudflare Workers AI binding (Built-in free daily quota, zero external key needed!)
 *
 * Monetization-ready hooks:
 *   - FREE_DAILY_LIMIT (default 5 AI builds / IP / day)
 *   - env.VIP_CODES (comma-separated VIP pass codes for unlimited Pro generations)
 */

const ALLOWED_BLOCKS = [
  'stone_bricks', 'mossy_stone_bricks', 'cobblestone', 'stone', 'deepslate_tiles', 'bricks', 'nether_bricks', 'sandstone',
  'oak_planks', 'oak_log', 'spruce_planks', 'spruce_log', 'dark_oak_planks', 'birch_planks', 'cherry_planks',
  'quartz_block', 'white_concrete', 'gray_concrete', 'black_concrete', 'cyan_concrete', 'blue_concrete',
  'orange_concrete', 'yellow_concrete', 'red_terracotta', 'iron_block', 'gold_block', 'diamond_block',
  'emerald_block', 'copper_block', 'sea_lantern', 'glowstone', 'magma_block', 'glass', 'iron_bars',
  'red_wool', 'white_wool', 'grass_block', 'snow_block', 'water', 'leaves', 'cherry_leaves', 'bookshelf',
  'obsidian', 'beacon', 'torch', 'lantern', 'raft_plank', 'raft_armor', 'raft_net', 'raft_engine', 'raft_anchor', 'air'
];

const SYSTEM_PROMPT = `You are BaseTools 3D Voxel Architect for Minecraft, Raft, Valheim, and Enshrouded.
Return ONLY one valid JSON object (no prose, no markdown fences) describing a rich, recognizable, multi-layered 3D voxel building matching the user's prompt.
Schema:
{"id":"ai_custom","title_zh":"中文建筑名","title_en":"English Title","summary_zh":"一句话中文特点","summary_en":"One-line English summary","hasBeaconBeam":false,"ops":[...]}
Coordinate bounds: integers x in [-9..9], z in [-9..9], y in [0..18] where y=0 is ground or water.
Allowed ops (use 22 to 65 ops for rich architectural detail):
- {"op":"fill","from":[x1,y1,z1],"to":[x2,y2,z2],"block":"..."}
- {"op":"walls","from":[x1,y1,z1],"to":[x2,y2,z2],"block":"..."}
- {"op":"cylinder","cx":0,"cz":0,"y1":1,"y2":8,"r":4,"hollow":true,"block":"..."}
- {"op":"dome","cx":0,"cy":6,"cz":0,"r":4,"hollow":true,"block":"..."}
- {"op":"gable_roof","x1":-5,"z1":-4,"x2":5,"z2":4,"y":6,"axis":"x","block":"..."}
- {"op":"pyramid","x1":-4,"z1":-4,"x2":4,"z2":4,"y":1,"height":4,"hollow":false,"block":"..."}
- {"op":"arch","cx":0,"cz":5,"y":1,"width":3,"height":4,"axis":"z","block":"air"}
- {"op":"tree","x":-6,"y":1,"z":5,"height":4,"log":"oak_log","leaves":"leaves"}
- {"op":"set","pos":[x,y,z],"block":"torch"}
Allowed block IDs: ${ALLOWED_BLOCKS.join(', ')}.
Always include ground/foundation, walls, roof/silhouette, glass windows, carved entrance ("air"), and lighting (torch/lantern/sea_lantern).`;

// Lightweight per-isolate daily quota fallback (attach KV binding QUOTA_KV for global persistence)
const memoryQuota = new Map();

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function extractJson(raw) {
  const s = String(raw || '').trim();
  const fenced = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : s;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('Model returned non-JSON output');
  return JSON.parse(body.slice(start, end + 1));
}

function isVipValid(code, env) {
  if (!code || !env.VIP_CODES) return false;
  const allowed = String(env.VIP_CODES).split(',').map((s) => s.trim()).filter(Boolean);
  return allowed.includes(code.trim());
}

async function checkAndConsumeQuota(ip, env) {
  const limit = Math.max(1, parseInt(env.FREE_DAILY_LIMIT || '5', 10) || 5);
  const day = new Date().toISOString().slice(0, 10);
  const key = `q:${day}:${ip}`;

  if (env.QUOTA_KV) {
    const cur = parseInt((await env.QUOTA_KV.get(key)) || '0', 10);
    if (cur >= limit) return { allowed: false, remaining: 0 };
    await env.QUOTA_KV.put(key, String(cur + 1), { expirationTtl: 86400 });
    return { allowed: true, remaining: Math.max(0, limit - cur - 1) };
  }

  const cur = memoryQuota.get(key) || 0;
  if (cur >= limit) return { allowed: false, remaining: 0 };
  memoryQuota.set(key, cur + 1);
  return { allowed: true, remaining: Math.max(0, limit - cur - 1) };
}

async function callOpenAICompat(prompt, env) {
  const baseUrl = (env.AI_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const model = env.AI_MODEL || 'deepseek-chat';
  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${env.AI_API_KEY}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `Design a detailed 3D voxel building for: ${prompt}` }
      ]
    })
  });
  if (!resp.ok) throw new Error(`Upstream AI HTTP ${resp.status}`);
  const data = await resp.json();
  return extractJson(data?.choices?.[0]?.message?.content);
}

async function callGemini(prompt, env) {
  const model = env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: `Design a detailed 3D voxel building for: ${prompt}` }] }],
      generationConfig: { temperature: 0.45, responseMimeType: 'application/json' }
    })
  });
  if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
  const data = await resp.json();
  return extractJson(data?.candidates?.[0]?.content?.parts?.[0]?.text);
}

async function callCloudflareAI(prompt, env) {
  const model = env.CF_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct';
  const result = await env.AI.run(model, {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: `Design a detailed 3D voxel building for: ${prompt}` }
    ],
    max_tokens: 1800,
    temperature: 0.4
  });
  return extractJson(result?.response || JSON.stringify(result));
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const prompt = String(body?.prompt || '').trim().slice(0, 260);
  if (!prompt) return jsonResponse({ error: 'Prompt is required' }, 400);

  const vipCode = request.headers.get('X-VIP-Code') || '';
  const vip = isVipValid(vipCode, env);
  let remaining = null;

  if (!vip) {
    const ip = request.headers.get('CF-Connecting-IP') || 'anon';
    const quota = await checkAndConsumeQuota(ip, env);
    if (!quota.allowed) {
      return jsonResponse({ error: 'Daily free AI limit reached', remaining: 0 }, 429);
    }
    remaining = quota.remaining;
  }

  try {
    let plan;
    if (env.AI_API_KEY) {
      plan = await callOpenAICompat(prompt, env);
    } else if (env.GEMINI_API_KEY) {
      plan = await callGemini(prompt, env);
    } else if (env.AI) {
      plan = await callCloudflareAI(prompt, env);
    } else {
      return jsonResponse({ error: 'No AI provider configured in Cloudflare environment variables' }, 503);
    }

    if (!plan || !Array.isArray(plan.ops) || plan.ops.length === 0) {
      throw new Error('AI returned empty ops');
    }

    return jsonResponse({ plan, remaining, vip });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'AI generation failed' }, 502);
  }
}
