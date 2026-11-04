export function parseJson(raw, fallback) {
  if (raw == null || raw === '') return fallback;
  try {
    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function asArray(value) {
  return Array.isArray(value) ? value : [];
}

export function asObject(value, fallback = {}) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : fallback;
}

export async function fetchJson(url, options = {}) {
  const timeoutMs = options.timeoutMs || 10000;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: options.headers,
      body: options.body,
      signal: controller ? controller.signal : undefined,
    });
    if (res.status === 404) return options.empty != null ? options.empty : null;
    if (!res.ok) throw new Error(`http ${res.status}`);
    const text = await res.text();
    if (!text) return options.empty != null ? options.empty : {};
    if (options.asText) return text;
    return parseJson(text, options.empty != null ? options.empty : {});
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function runSafe(fn) {
  try {
    fn();
  } catch (error) {
    // não deixa um listener derrubar o app
  }
}

export async function runSafeAsync(fn, fallback) {
  try {
    return await fn();
  } catch (error) {
    return fallback;
  }
}
