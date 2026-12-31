// Handler Lambda (Function URL): API sotto /api, tutto il resto è il client compilato.
const fs = require('node:fs');
const path = require('node:path');
const { randomInt } = require('node:crypto');
const game = require('./game');
const { memoryStore, dynamoStore } = require('./store');

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // senza I, L, O, 0, 1
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.map': 'application/json', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
};

// File letti una volta all'avvio: si servono solo questi, quindi nessun percorso arbitrario.
const PUBLIC = path.join(__dirname, 'public');
const files = new Map(
  !fs.existsSync(PUBLIC) ? [] : fs.readdirSync(PUBLIC, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && TYPES[path.extname(f.name)])
    .map((f) => {
      const full = path.join(f.parentPath, f.name);
      return ['/' + path.relative(PUBLIC, full), { type: TYPES[path.extname(f.name)], body: fs.readFileSync(full, 'utf8') }];
    })
);

const reply = (statusCode, body, headers = {}) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

function serveFile(url) {
  const name = files.has(url) ? url : '/index.html';
  const file = files.get(name);
  if (!file) return reply(404, { error: 'Client non compilato: esegui npm run build' });
  return reply(200, file.body, {
    'content-type': file.type,
    'cache-control': name.startsWith('/static/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
}

const httpError = (status, message) => Object.assign(new Error(message), { status });

function createHandler(store) {
  // Legge, applica la mossa e salva; se nel frattempo il tavolo è cambiato, ricomincia.
  async function update(code, fn) {
    for (let i = 0; i < 20; i++) {
      const table = await store.get(code);
      if (!table) throw httpError(404, 'Tavolo non trovato');
      const expected = table.version;
      const me = fn(table);
      table.version++;
      if (await store.save(table, expected)) return { table, me };
      await new Promise((r) => setTimeout(r, Math.random() * 25 * (i + 1)));
    }
    throw httpError(503, 'Tavolo occupato, riprova');
  }

  async function api(method, parts, body, token) {
    const [root, rawCode, action] = parts;
    if (root !== 'tables') throw httpError(404, 'Non trovato');

    if (method === 'POST' && !rawCode) {
      for (let i = 0; i < 5; i++) {
        const code = Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
        const table = game.createTable(code, body);
        const me = table.players[0];
        if (await store.save(table, null)) return { token: me.token, table: game.view(table, me) };
      }
      throw httpError(503, 'Riprova');
    }

    const code = (rawCode || '').toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) throw httpError(404, 'Tavolo non trovato');

    if (method === 'GET' && !action) {
      const table = await store.get(code);
      if (!table) throw httpError(404, 'Tavolo non trovato');
      return { table: game.view(table, game.auth(table, token)) };
    }
    // Schermo grande: basta il codice, che permetterebbe comunque di entrare.
    if (method === 'GET' && action === 'screen') {
      const table = await store.get(code);
      if (!table) throw httpError(404, 'Tavolo non trovato');
      return { table: game.view(table) };
    }
    if (method === 'POST' && action === 'join') {
      const { table, me } = await update(code, (t) => game.join(t, body.name));
      return { token: me.token, table: game.view(table, me) };
    }
    if (method === 'POST' && action === 'claim') {
      const { me } = await update(code, (t) => game.claim(t, body.name));
      return { token: me };
    }
    if (method === 'POST' && action === 'act') {
      const { table, me } = await update(code, (t) => game.act(t, token, body));
      return { table: game.view(table, me) };
    }
    throw httpError(404, 'Non trovato');
  }

  return async function handler(event) {
    const url = event.rawPath || '/';
    if (!url.startsWith('/api/')) return serveFile(url);
    try {
      const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : event.body;
      let body;
      try { body = JSON.parse(raw || '{}'); } catch { throw httpError(400, 'Richiesta non valida'); }
      if (!body || typeof body !== 'object') throw httpError(400, 'Richiesta non valida');
      const parts = url.slice(5).split('/').filter(Boolean);
      return reply(200, await api(event.requestContext.http.method, parts, body, event.headers?.['x-token']));
    } catch (e) {
      if (!e.status) console.error(e);
      return reply(e.status || 500, { error: e.status ? e.message : 'Errore del server' });
    }
  };
}

const { TABLE_NAME } = process.env;
exports.createHandler = createHandler;
exports.handler = createHandler(TABLE_NAME ? dynamoStore(TABLE_NAME) : memoryStore());
