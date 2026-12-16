// Small fetch helper for providers called over plain HTTPS.
export class HttpError extends Error {
  constructor(status, message, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function httpJson(url, { method = "GET", headers = {}, body, timeoutMs = 120_000, form, raw } = {}) {
  const init = { method, headers: { ...headers }, signal: AbortSignal.timeout(timeoutMs) };
  if (raw) {
    init.body = raw.body;
    init.headers["content-type"] = raw.contentType;
  } else if (form) {
    init.body = new URLSearchParams(form).toString();
    init.headers["content-type"] = "application/x-www-form-urlencoded";
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers["content-type"] = "application/json";
  }
  const res = await fetch(url, init);
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!res.ok) {
    const msg = data?.error?.message || data?.error_description || data?.detail?.message ||
      (typeof data?.detail === "string" ? data.detail : null) || (typeof data?.error === "string" ? data.error : null) ||
      `HTTP ${res.status}`;
    throw new HttpError(res.status, msg, data);
  }
  return data;
}

export async function httpBinary(url, { method = "GET", headers = {}, body, timeoutMs = 300_000 } = {}) {
  const init = { method, headers: { ...headers }, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers["content-type"] = "application/json";
  }
  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text();
    let msg = `HTTP ${res.status}`;
    try {
      const j = JSON.parse(text);
      msg = j?.detail?.message || (typeof j?.detail === "string" ? j.detail : null) || j?.error?.message || msg;
    } catch { /* keep default */ }
    throw new HttpError(res.status, msg, text);
  }
  return { buffer: Buffer.from(await res.arrayBuffer()), contentType: res.headers.get("content-type") };
}
