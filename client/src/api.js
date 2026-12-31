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

export async function api(path, { body, token } = {}) {
  let res;
  try {
    res = await fetch(`/api/tables${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...(token && { 'x-token': token }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout?.(10000),
    });
  } catch {
    throw new Error('Connessione assente. Controlla la rete.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Errore del server'), { status: res.status });
  return data;
}
