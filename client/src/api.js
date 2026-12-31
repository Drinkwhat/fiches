const key = (code) => `fiches:${code}`;

export const session = {
  get: (code) => localStorage.getItem(key(code)),
  set(code, token) {
    localStorage.setItem(key(code), token);
    localStorage.setItem('fiches:ultimo', code);
  },
  last: () => localStorage.getItem('fiches:ultimo'),
  forget(code) {
    localStorage.removeItem(key(code));
    if (this.last() === code) localStorage.removeItem('fiches:ultimo');
  },
};

// CloudFront signs requests to the Lambda and needs a hash of the body for POSTs.
// Over plain http (local network testing) crypto.subtle does not exist, and is not needed.
async function sha256(text) {
  const hash = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function api(path, { body, token } = {}) {
  const text = body && JSON.stringify(body);
  const headers = { 'content-type': 'application/json', ...(token && { 'x-token': token }) };
  if (text && window.crypto?.subtle) headers['x-amz-content-sha256'] = await sha256(text);

  let res;
  let data;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(`/api/tables${path}`, { method: text ? 'POST' : 'GET', headers, body: text, signal: AbortSignal.timeout?.(10000) });
    } catch {
      throw new Error('Connessione assente. Controlla la rete.');
    }
    data = await res.json().catch(() => ({}));
    // Stopped by AWS before reaching the app (the app's own errors always have `error`):
    // the move was not carried out, so it can be retried.
    const refused = !data.error && (res.status === 429 || res.status === 403);
    if (!refused || attempt === 5) break;
    await new Promise((r) => setTimeout(r, 150 * (attempt + 1) + Math.random() * 300));
  }
  if (!res.ok) {
    if (!data.error) throw new Error('App troppo occupata, riprova tra poco.');
    throw Object.assign(new Error(data.error), { status: res.status });
  }
  return data;
}
