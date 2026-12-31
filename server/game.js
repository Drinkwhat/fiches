// Regole delle fiches: funzioni pure sullo stato di un tavolo, senza rete né database.
const { randomUUID } = require('node:crypto');

const MAX = 1_000_000_000;
const MAX_PLAYERS = 30;
const MAX_LOG = 50;
const MAX_UNDO = 10;
const CLAIM_MS = 2 * 60 * 1000; // quanto resta valida una richiesta di rientro
const BOARD_CARDS = 6; // il tabellone costa come 6 cartelle

function fail(message, status = 400) {
  throw Object.assign(new Error(message), { status });
}

function int(value, min, label) {
  if (!Number.isInteger(value) || value < min || value > MAX) fail(`${label}: importo non valido`);
  return value;
}

const sum = (list, fn) => list.reduce((tot, x) => tot + fn(x), 0);
const find = (t, id) => t.players.find((p) => p.id === id) || fail('Giocatore non trovato', 404);
const alive = (t) => t.players.filter((p) => p.inHand && !p.folded);
const names = (list) => list.map((p) => p.name).join(', ');

function log(t, text) {
  t.log = [{ at: Date.now(), text }, ...t.log].slice(0, MAX_LOG);
}

function createTable(code, { name, mode, startChips, sb, bb, blindsEvery, cardPrice }) {
  if (!['poker', 'tombola', 'free'].includes(mode)) fail('Modalità non valida');
  const t = {
    code, mode, version: 1, pot: 0, hand: null, dealer: null, players: [], log: [], undo: [],
    startChips: int(startChips, 1, 'Fiches iniziali'),
  };
  if (mode === 'poker') {
    t.sb = int(sb, 1, 'Piccolo buio');
    t.bb = int(bb, t.sb, 'Grande buio');
    t.blindsEvery = int(blindsEvery ?? 0, 0, 'Aumento dei bui'); // minuti, 0 = mai
    t.blindsAt = null; // il tempo parte dalla prima mano
  }
  if (mode === 'tombola') t.cardPrice = int(cardPrice, 1, 'Prezzo della cartella');
  t.host = join(t, name).id;
  return t;
}

function join(t, rawName) {
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name || name.length > 20) fail('Scrivi un nome (massimo 20 caratteri)');
  if (t.players.length >= MAX_PLAYERS) fail('Il tavolo è pieno');
  if (t.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail('Nome già usato a questo tavolo', 409);
  const p = {
    id: randomUUID().slice(0, 8), token: randomUUID(), name,
    chips: t.startChips, received: t.startChips, bet: 0, inHand: false, folded: false, away: false,
    cards: 0, board: false,
  };
  t.players.push(p);
  log(t, `${name} entra con ${t.startChips} fiches`);
  return p;
}

const claiming = (p) => !!p.claim && Date.now() - p.claim.at < CLAIM_MS;

// Rientro da un altro telefono: il nuovo token vale solo dopo la conferma di qualcuno al tavolo.
function claim(t, rawName) {
  const name = String(rawName ?? '').trim().toLowerCase();
  const p = t.players.find((x) => x.name.toLowerCase() === name) || fail('Nessun giocatore con questo nome', 404);
  if (claiming(p)) fail("C'è già una richiesta per questo posto: riprova tra due minuti", 409);
  p.claim = { token: randomUUID(), at: Date.now() };
  log(t, `${p.name} chiede di rientrare da un altro telefono`);
  return p.claim.token;
}

// Decide il banco; per il posto del banco, chiunque sia seduto. Chi ha ancora il posto può sempre rispondere.
const canDecide = (t, me, p) => claiming(p) && (me === p || me.id === t.host || p.id === t.host);

// Quanto manca a un giocatore per vedere. I bet sono totali di mano: a fine giro
// sono tutti pari, quindi non serve sapere se siamo al flop, turn o river.
function toCall(t, p) {
  if (!t.hand || !p.inHand || p.folded) return 0;
  const target = Math.max(t.hand.bb, ...t.players.map((x) => x.bet));
  return Math.min(p.chips, target - p.bet);
}

// La mano si può chiudere se resta un solo giocatore o se hanno visto tutti.
function canSettle(t) {
  const list = alive(t);
  return !!t.hand && (list.length === 1 || list.every((p) => toCall(t, p) === 0));
}

// Piatto principale e secondari. Un piatto con un solo avente diritto torna a lui.
function sidePots(t) {
  const list = alive(t);
  const total = sum(t.players, (p) => p.bet);
  if (list.length === 1) return [{ amount: total, eligible: [list[0].id] }];
  const levels = [...new Set(list.map((p) => p.bet))].filter(Boolean).sort((a, b) => a - b);
  let prev = 0;
  return levels.map((level, i) => {
    // Quello che un giocatore in fold ha messo oltre l'ultimo livello resta nell'ultimo piatto.
    const cap = i === levels.length - 1 ? Infinity : level;
    const amount = sum(t.players, (p) => Math.min(p.bet, cap) - Math.min(p.bet, prev));
    prev = level;
    return { amount, eligible: list.filter((p) => p.bet >= level).map((p) => p.id) };
  });
}

// Divide in parti uguali; le fiches dispari vanno ai primi della lista.
function split(amount, winners) {
  const share = Math.floor(amount / winners.length);
  let odd = amount % winners.length;
  for (const p of winners) p.chips += share + (odd-- > 0 ? 1 : 0);
}

// Giocatori in ordine di posto, partendo da chi siede dopo il dealer.
function afterDealer(t) {
  const i = t.players.findIndex((p) => p.id === t.dealer);
  return [...t.players.slice(i + 1), ...t.players.slice(0, i + 1)];
}

function put(p, amount) {
  p.chips -= amount;
  p.bet += amount;
}

// I bui salgono solo tra una mano e l'altra, e di un livello alla volta anche dopo una lunga pausa.
function raiseBlinds(t) {
  if (!t.blindsEvery) return '';
  const now = Date.now();
  const due = t.blindsAt !== null && now >= t.blindsAt;
  if (due || t.blindsAt === null) t.blindsAt = now + t.blindsEvery * 60_000;
  if (!due || t.bb * 2 > MAX) return '';
  t.sb *= 2;
  t.bb *= 2;
  return `Bui saliti a ${t.sb}/${t.bb}. `;
}

const SNAP = ['chips', 'received', 'bet', 'inHand', 'folded', 'cards', 'board'];
function snapshot(t) {
  return {
    pot: t.pot, hand: t.hand, dealer: t.dealer, sb: t.sb, bb: t.bb, blindsAt: t.blindsAt,
    players: Object.fromEntries(t.players.map((p) => [p.id, Object.fromEntries(SNAP.map((k) => [k, p[k]]))])),
  };
}

const actions = {
  bet(t, me, { amount }) {
    int(amount, 1, 'Puntata');
    if (amount > me.chips) fail('Non hai abbastanza fiches');
    if (t.mode === 'poker') {
      if (!t.hand || !me.inHand || me.folded) fail('Non sei in questa mano');
      const call = toCall(t, me);
      if (amount < call) fail(`La puntata è salita: per vedere servono ${call} fiches`, 409);
      const verb = amount === me.chips ? 'va all-in con' : amount === call ? 'vede con' : call ? 'rilancia mettendo' : 'punta';
      put(me, amount);
      return `${me.name} ${verb} ${amount}`;
    }
    if (t.mode === 'tombola') fail('Nella tombola si comprano le cartelle');
    put(me, amount);
    t.pot += amount;
    return `${me.name} punta ${amount}`;
  },

  buy(t, me, { cards, board }) {
    if (t.mode !== 'tombola') fail('Disponibile solo nella tombola');
    const owner = t.players.find((p) => p.board);
    if (board && owner) fail(`Il tabellone è già di ${owner.name}`);
    const cost = (board ? BOARD_CARDS : int(cards, 1, 'Cartelle')) * t.cardPrice;
    if (cost > me.chips) fail('Non hai abbastanza fiches');
    if (board) me.board = true;
    else me.cards += cards;
    put(me, cost);
    t.pot += cost;
    return `${me.name} compra ${board ? 'il tabellone' : cards === 1 ? '1 cartella' : `${cards} cartelle`} per ${cost}`;
  },

  fold(t, me, { id = me.id }) {
    if (id !== me.id && me.id !== t.host) fail('Può farlo solo il banco', 403);
    const p = find(t, id);
    if (!t.hand || !p.inHand || p.folded) fail(`${p.name} non è in questa mano`);
    if (alive(t).length === 1) fail("È rimasto un solo giocatore: il piatto è suo");
    p.folded = true;
    return `${p.name} fa fold`;
  },

  hand(t) {
    if (t.mode !== 'poker') fail('Disponibile solo nel poker');
    if (t.hand) fail('Chiudi prima la mano in corso');
    const seats = afterDealer(t).filter((p) => p.chips > 0 && !p.away);
    if (seats.length < 2) fail('Servono almeno due giocatori con fiches');
    const raised = raiseBlinds(t);
    for (const p of t.players) Object.assign(p, { bet: 0, folded: false, inHand: seats.includes(p) });
    t.dealer = seats[0].id;
    // In due il dealer mette il piccolo buio.
    const [sb, bb] = seats.length === 2 ? seats : [seats[1], seats[2]];
    put(sb, Math.min(sb.chips, t.sb));
    put(bb, Math.min(bb.chips, t.bb));
    t.hand = { bb: t.bb, sbId: sb.id, bbId: bb.id };
    return `${raised}Nuova mano: dealer ${seats[0].name}, bui ${sb.name} e ${bb.name}`;
  },

  award(t, me, { winners, amount }) {
    if (!Array.isArray(winners)) fail('Scegli chi vince');
    if (t.mode !== 'poker') {
      int(amount, 1, 'Vincita');
      if (amount > t.pot) fail(`Nel piatto ci sono solo ${t.pot} fiches`);
      const list = t.players.filter((p) => winners.includes(p.id));
      if (!list.length) fail('Scegli chi vince');
      split(amount, list);
      t.pot -= amount;
      // Piatto vuoto = partita finita: si ricomprano le cartelle.
      if (t.pot === 0) for (const p of t.players) Object.assign(p, { bet: 0, cards: 0, board: false });
      return `${names(list)}: ${amount} fiches dal piatto`;
    }
    if (!t.hand) fail('Nessuna mano in corso');
    if (!canSettle(t)) fail('Qualcuno deve ancora vedere o fare fold');
    const seats = afterDealer(t);
    const payouts = sidePots(t).map((pot, i) => {
      const chosen = pot.eligible.length === 1 ? pot.eligible : winners[i];
      if (!Array.isArray(chosen) || !chosen.length || chosen.some((id) => !pot.eligible.includes(id))) {
        fail(`Scegli chi vince il piatto ${i + 1}`);
      }
      return { amount: pot.amount, list: seats.filter((p) => chosen.includes(p.id)) };
    });
    // Si paga solo dopo aver controllato tutti i piatti.
    for (const { amount: won, list } of payouts) split(won, list);
    for (const p of t.players) Object.assign(p, { bet: 0, inHand: false, folded: false });
    t.hand = null;
    return `Mano chiusa. ${payouts.map((x) => `${names(x.list)}: ${x.amount}`).join(' · ')}`;
  },

  give(t, me, { id, amount }) {
    const p = find(t, id);
    int(amount, 1, 'Ricarica');
    if (t.hand && p.inHand && !p.folded) fail(`${p.name} è in gioco: ricarica a fine mano`);
    p.chips += amount;
    p.received += amount;
    return `${p.name} riceve ${amount} fiches dal banco`;
  },
};

const HOST_ONLY = ['hand', 'award', 'give', 'undo'];

function act(t, token, input) {
  const me = auth(t, token);
  const { type } = input;
  if (HOST_ONLY.includes(type) && me.id !== t.host) fail('Può farlo solo il banco', 403);
  // Chi assegna o annulla deve aver visto l'ultima situazione del tavolo.
  if ((type === 'award' || type === 'undo') && input.version !== t.version) {
    fail('Il tavolo è appena cambiato: ricontrolla e riprova', 409);
  }

  if (type === 'undo') {
    const last = t.undo.pop();
    if (!last) fail('Niente da annullare');
    const { players, ...table } = last.state;
    Object.assign(t, table);
    for (const p of t.players) Object.assign(p, players[p.id]);
    log(t, `Annullato: ${last.text}`);
    return me;
  }
  if (type === 'away') {
    const p = find(t, input.id ?? me.id);
    if (p !== me && me.id !== t.host) fail('Può farlo solo il banco', 403);
    p.away = !p.away;
    log(t, `${p.name} ${p.away ? 'è in pausa' : 'di nuovo in gioco'}`);
    return me;
  }

  if (type === 'claim') {
    const p = find(t, input.id);
    if (!canDecide(t, me, p)) fail('Richiesta scaduta o non di tua competenza', 403);
    if (input.accept === true) p.token = p.claim.token;
    log(t, `${me.name} ${input.accept === true ? 'accetta' : 'rifiuta'} il rientro di ${p.name}`);
    delete p.claim;
    return me;
  }

  if (!Object.hasOwn(actions, type)) fail('Azione sconosciuta');
  const state = snapshot(t);
  const text = actions[type](t, me, input);
  t.undo = [...t.undo, { text, state }].slice(-MAX_UNDO);
  log(t, text);
  return me;
}

function auth(t, token) {
  if (token && t.players.some((p) => claiming(p) && p.claim.token === token)) fail('In attesa di conferma', 409);
  return t.players.find((p) => p.token === token) || fail('Non fai parte di questo tavolo', 403);
}

// Quello che vede un giocatore, o lo schermo grande se manca `me`: i token non escono mai da qui.
function view(t, me) {
  return {
    code: t.code, mode: t.mode, version: t.version, startChips: t.startChips, sb: t.sb, bb: t.bb,
    blindsEvery: t.blindsEvery, blindsAt: t.blindsAt, cardPrice: t.cardPrice, boardPrice: t.cardPrice && t.cardPrice * BOARD_CARDS,
    host: t.host, me: me?.id ?? null, dealer: t.dealer, hand: t.hand, log: t.log,
    pot: t.mode === 'poker' ? sum(t.players, (p) => p.bet) : t.pot,
    toCall: me ? toCall(t, me) : 0,
    pots: canSettle(t) ? sidePots(t) : null,
    undo: t.undo.at(-1)?.text ?? null,
    claims: me ? t.players.filter((p) => canDecide(t, me, p)).map((p) => p.id) : [],
    players: t.players.map(({ token, claim, ...p }) => p),
  };
}

module.exports = { createTable, join, claim, act, auth, view };
