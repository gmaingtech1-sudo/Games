/* NICKO's brain: talks to Claude through the Anthropic SDK (js/vendor).
 *
 * The phone calls the Claude API directly with the user's own API key, which
 * never leaves the device except in requests to Anthropic.
 *
 * One conversation is kept append-only, thinking blocks included, so the
 * model keeps its earlier reasoning (preserved thinking) and the prompt cache
 * stays warm:
 *  - the top-level system prompt and the tool list are fixed per conversation;
 *  - what changes every turn (the time, the user's lists) goes in a
 *    mid-conversation {role: "system"} message right after each user message;
 *  - when the history gets long, it is replaced whole by a fresh conversation
 *    that opens with a recap, replaying no old thinking (simple compaction).
 * A turn that fails part-way is rolled back to where it started, so the
 * history only ever holds complete exchanges.
 */
window.Brain = (() => {
  'use strict';
  const MODEL = 'claude-opus-5-5';
  const BETAS = [
    'server-side-fallback-2026-07-01',     // fallbacks: "default" - a declined request is retried server-side
    'thinking-binding-controls-2026-08-01' // block_binding below - a stale thinking block is dropped, not a 400
  ];
  const KEY = 'nicko.key.v1';
  const CONV = 'nicko.conv.v1';
  const MAX_STEPS = 16;            // model calls per turn, tool rounds included
  const COMPACT_TOKENS = 120000;   // start afresh past this many prompt tokens
  const COMPACT_CHARS = 1500000;   // ...or when the saved history gets this big

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch {} }
  };

  let apiKey = LS.get(KEY, '');
  let client = null;
  let conv = load();

  function load() {
    const c = LS.get(CONV, null);
    return c && Array.isArray(c.msgs) ? c : fresh('');
  }
  function fresh(recap) {
    return { msgs: [], lastLists: '', recap: recap || '', tz: timeZone(), tokens: 0 };
  }
  function save() {
    if (!LS.set(CONV, conv)) {
      // Storage full: keep going in memory, and start afresh next turn.
      conv.tokens = COMPACT_TOKENS;
    }
  }
  function timeZone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; }
  }

  function makeClient(k) {
    // dangerouslyAllowBrowser: the key belongs to the person holding the
    // phone and is only ever sent to api.anthropic.com.
    return new window.Anthropic({ apiKey: k, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 10 * 60 * 1000 });
  }
  function getClient() {
    if (!apiKey) return null;
    if (!client) client = makeClient(apiKey);
    return client;
  }

  /* ---------- key ---------- */
  const hasKey = () => !!apiKey;
  // Checks a key without spending tokens: looking up the model is free.
  async function checkKey(k) {
    k = String(k || '').trim();
    if (!/^sk-ant-/.test(k)) return { ok: false, why: 'format' };
    try {
      await makeClient(k).models.retrieve(MODEL);
      return { ok: true, key: k };
    } catch (e) {
      return { ok: false, why: kindOf(e), status: e && e.status };
    }
  }
  function setKey(k) {
    apiKey = String(k || '').trim();
    client = null;
    if (apiKey) LS.set(KEY, apiKey); else LS.del(KEY);
  }

  /* ---------- errors ---------- */
  // Most specific SDK classes first: APIConnectionError and the abort error
  // are both APIError subclasses.
  function kindOf(e) {
    const A = window.Anthropic;
    if (!e) return 'unknown';
    if (e.name === 'AbortError' || (A && e instanceof A.APIUserAbortError)) return 'cancelled';
    if (A && e instanceof A.AuthenticationError) return 'auth';
    if (A && e instanceof A.PermissionDeniedError) return 'permission';
    if (A && e instanceof A.RateLimitError) return 'rate';
    if (A && e instanceof A.APIConnectionError) return 'offline';
    if (A && e instanceof A.NotFoundError) return 'model';
    if (A && e instanceof A.BadRequestError) {
      const msg = String((e.error && e.error.error && e.error.error.message) || e.message || '');
      if (/credit balance|billing/i.test(msg)) return 'credit';
      if (/too long|too large|maximum context/i.test(msg)) return 'toolong';
      return 'bad';
    }
    if (A && e instanceof A.APIError) {
      if (e.status === 529 || /overloaded/i.test(String(e.message))) return 'busy';
      if (e.status >= 500 || e.status == null) return 'server';
      return 'bad';
    }
    return 'unknown';
  }
  // Worth trying the same step again: the stream broke after it started (a
  // dropped connection, an overloaded error mid-stream, a tool input that
  // didn't parse). Errors before the stream starts were already retried by
  // the SDK itself (maxRetries).
  function retryable(e) {
    const A = window.Anthropic;
    if (!A || !e) return false;
    if (e instanceof A.APIUserAbortError || e.name === 'AbortError') return false;
    if (!(e instanceof A.APIError)) return true;
    return e.status == null;
  }
  const wait = (ms, signal) => new Promise((res, rej) => {
    const t = setTimeout(res, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(t); rej(new window.Anthropic.APIUserAbortError()); }, { once: true });
  });

  /* ---------- fallback turns ---------- */
  // After a server-side fallback partway through a reply, the history must
  // not echo the declined model's thinking or tool calls from before the
  // last `fallback` block. Text, paired server-tool blocks and the fallback
  // block itself stay where they are.
  function lastFallback(content) {
    for (let i = content.length - 1; i >= 0; i--) if (content[i] && content[i].type === 'fallback') return i;
    return -1;
  }
  function echoable(content) {
    const cut = lastFallback(content);
    if (cut < 0) return content;
    const answered = new Set(content.filter(b => b.type !== 'tool_result' && /_tool_result$/.test(b.type)).map(b => b.tool_use_id));
    return content.filter((b, i) => {
      if (i >= cut) return true;
      if (b.type === 'text' || b.type === 'fallback') return true;
      if (b.type === 'server_tool_use') return answered.has(b.id);
      if (/_tool_result$/.test(b.type) && b.type !== 'tool_result') return true;
      return false; // thinking, redacted_thinking, tool_use and anything unknown
    });
  }
  // Only tool calls after the boundary belong to the model that finished.
  function toolCalls(content) {
    const cut = lastFallback(content);
    return content.filter((b, i) => i > cut && b.type === 'tool_use');
  }

  /* ---------- tool input checks ---------- */
  // eager_input_streaming lets a tool's input arrive as it is written; the
  // input is then checked here against the tool's own schema before running.
  function invalid(input, schema) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) return 'input must be an object';
    const props = schema.properties || {};
    for (const r of schema.required || []) if (input[r] === undefined || input[r] === null || input[r] === '') return `missing "${r}"`;
    for (const [k, v] of Object.entries(input)) {
      const p = props[k];
      if (!p || v === undefined || v === null) continue;
      const t = p.type;
      const ok = t === 'string' ? typeof v === 'string'
        : t === 'number' ? typeof v === 'number' && isFinite(v)
        : t === 'integer' ? Number.isInteger(v)
        : t === 'boolean' ? typeof v === 'boolean'
        : t === 'array' ? Array.isArray(v)
        : true;
      if (!ok) return `"${k}" must be a ${t}`;
      if (p.enum && !p.enum.includes(v)) return `"${k}" must be one of ${p.enum.join(', ')}`;
    }
    return '';
  }

  /* ---------- a turn ---------- */
  /**
   * opts: text, context (the per-turn system note), lists (part of the
   * context that only needs sending when it changes), system, tools (client
   * tool definitions with an execute(input) function), effort, signal,
   * onText(delta), onStep() (a new model call is starting), onRetry().
   * Resolves { stop: 'done' | 'refusal' | 'max_tokens' | 'steps' }, or
   * throws { kind } after rolling the turn back.
   */
  async function turn(o) {
    const c = getClient();
    if (!c) throw { kind: 'nokey' };
    if (conv.tokens >= COMPACT_TOKENS || JSON.stringify(conv.msgs).length > COMPACT_CHARS) {
      conv = fresh(o.recap ? o.recap() : '');
    }
    const start = conv.msgs.length, lastLists = conv.lastLists, recap = conv.recap;
    const listsChanged = o.lists !== conv.lastLists;
    const note = o.context + '\n\n' + (listsChanged ? o.lists : 'Lists: unchanged since the last context update.');
    const first = conv.recap
      ? `(Recap of our earlier conversation, for context:\n${conv.recap})\n\n${o.text}`
      : o.text;
    conv.msgs.push({ role: 'user', content: first });
    conv.msgs.push({ role: 'system', content: note });
    conv.lastLists = o.lists;
    conv.recap = '';

    const rollback = () => { conv.msgs.length = start; conv.lastLists = lastLists; conv.recap = recap; save(); };
    const defs = o.tools.map(t => ({ name: t.name, description: t.description, input_schema: t.input_schema, eager_input_streaming: true }));
    const web = { type: 'web_search_20260318', name: 'web_search', max_uses: 5 };
    if (conv.tz) web.user_location = { type: 'approximate', timezone: conv.tz };
    const byName = new Map(o.tools.map(t => [t.name, t]));

    try {
      for (let step = 0; step < MAX_STEPS; step++) {
        if (o.onStep) o.onStep(step);
        const msg = await call(c, {
          model: MODEL,
          max_tokens: 32000,
          betas: BETAS,
          system: o.system,
          tools: [...defs, web],
          messages: conv.msgs,
          thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } },
          output_config: { effort: o.effort === 'medium' ? 'medium' : 'low' },
          fallbacks: 'default',
          cache_control: { type: 'ephemeral' }
        }, o);
        const u = msg.usage || {};
        conv.tokens = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.output_tokens || 0);

        if (msg.stop_reason === 'refusal') { rollback(); return { stop: 'refusal' }; }
        const calls = toolCalls(msg.content);
        if (msg.stop_reason === 'max_tokens' && calls.length) { rollback(); throw { kind: 'cut' }; }
        conv.msgs.push({ role: 'assistant', content: echoable(msg.content) });
        if (msg.stop_reason === 'pause_turn') { save(); continue; }  // a long server-side search: let it carry on
        if (msg.stop_reason !== 'tool_use' || !calls.length) {
          save();
          return { stop: msg.stop_reason === 'max_tokens' ? 'max_tokens' : 'done' };
        }
        // Every result goes back in one user message.
        const results = [];
        for (const b of calls) results.push(await runTool(byName.get(b.name), b, o.signal));
        conv.msgs.push({ role: 'user', content: results });
        save();
      }
      rollback();
      return { stop: 'steps' };
    } catch (e) {
      if (conv.msgs.length > start) rollback();
      if (e && e.kind) throw e;
      throw { kind: kindOf(e), error: e };
    }
  }

  async function call(c, params, o) {
    for (let attempt = 0; ; attempt++) {
      try {
        const stream = c.beta.messages.stream(params, { signal: o.signal });
        if (o.onText) stream.on('text', d => o.onText(d));
        return await stream.finalMessage();
      } catch (e) {
        if (attempt >= 2 || !retryable(e)) throw e;
        if (o.onRetry) o.onRetry();
        await wait(1000 * (attempt + 1) * 2 - 1000, o.signal);
      }
    }
  }

  async function runTool(tool, block, signal) {
    const res = (content, isError) => {
      const r = { type: 'tool_result', tool_use_id: block.id, content: typeof content === 'string' ? content : JSON.stringify(content) };
      if (isError) r.is_error = true;
      return r;
    };
    if (!tool) return res(`There is no tool called ${block.name}.`, true);
    const bad = invalid(block.input, tool.input_schema);
    if (bad) return res(`Invalid input: ${bad}. Call the tool again with corrected input.`, true);
    if (signal && signal.aborted) throw new window.Anthropic.APIUserAbortError();
    try {
      const out = await tool.execute(block.input, { signal });
      return res(out === undefined ? 'done' : out);
    } catch (e) {
      if (e && (e.name === 'AbortError' || (window.Anthropic && e instanceof window.Anthropic.APIUserAbortError))) throw e;
      return res(String((e && e.message) || e || 'failed').slice(0, 500), true);
    }
  }

  function reset() { conv = fresh(''); save(); }
  // Start a new conversation that opens with a recap (e.g. after a long gap).
  function restartWith(recap) { conv = fresh(recap); save(); }

  return { MODEL, hasKey, checkKey, setKey, turn, reset, restartWith, kindOf };
})();
