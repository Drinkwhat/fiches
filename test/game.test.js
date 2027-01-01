const test = require('node:test');
const assert = require('node:assert/strict');
const game = require('../server/game');
const { createHandler } = require('../server/index');
const { memoryStore } = require('../server/store');

function setup(mode, chips) {
  const t = game.createTable('TEST22', { name: 'P0', mode, startChips: 1000, sb: 5, bb: 10, cardPrice: 10 });
  for (let i = 1; i < chips.length; i++) game.join(t, `P${i}`);
  t.players.forEach((p, i) => { p.chips = p.received = chips[i]; });
  const act = (i, type, input = {}) => {
    game.act(t, t.players[i].token, { type, version: t.version, ...input });
    t.version++;
  };
  return { t, act, id: (i) => t.players[i].id, chips: () => t.players.map((p) => p.chips), v: (i) => game.view(t, t.players[i]) };
}

test('blinds: the dealer rotates, heads-up the dealer is small blind, away and chipless players are skipped', () => {
  const { t, act, id, chips } = setup('poker', [1000, 1000, 1000]);
  act(0, 'hand');
  assert.equal(t.dealer, id(0));
  assert.deepEqual(chips(), [1000, 995, 990]);
  act(0, 'fold'); act(1, 'fold');
  act(0, 'award', { winners: [] });
  assert.deepEqual(chips(), [1000, 995, 1005]);
  act(2, 'away');
  act(0, 'hand');
  assert.equal(t.dealer, id(1));
  assert.deepEqual([t.hand.sbId, t.hand.bbId], [id(1), id(0)]);
});

test('blinds: they double on a timer, on the next hand, only once; undo reverts them', (c) => {
  c.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const min = 60_000;
  const { t, act } = setup('poker', [1000, 1000, 1000]);
  const blinds = () => [t.sb, t.bb];
  const close = () => { while (t.players.filter((p) => p.inHand && !p.folded).length > 1) act(t.players.findIndex((p) => p.inHand && !p.folded), 'fold'); act(0, 'award', { winners: [] }); };
  act(0, 'hand'); close();
  c.mock.timers.tick(500 * min);
  act(0, 'hand'); close();
  assert.deepEqual(blinds(), [5, 10]); // without the option they never go up

  t.blindsEvery = 15;
  c.mock.timers.tick(60 * min);
  act(0, 'hand');
  assert.deepEqual(blinds(), [5, 10]); // the clock starts with the first hand
  const at = t.blindsAt;
  c.mock.timers.tick(100 * min);
  assert.deepEqual(blinds(), [5, 10]); // never during a hand
  close();
  act(0, 'hand');
  assert.deepEqual([...blinds(), t.hand.bb], [10, 20, 20]);
  assert.match(t.log[0].text, /Bui saliti a 10\/20/);
  act(0, 'undo');
  assert.deepEqual([...blinds(), t.blindsAt], [5, 10, at]);
  act(0, 'hand'); close();
  act(0, 'hand');
  assert.deepEqual(blinds(), [10, 20]);
});

test('calling, raising and a bet that went up in the meantime', () => {
  const { act, v } = setup('poker', [1000, 1000, 1000]);
  act(0, 'hand');
  assert.equal(v(0).toCall, 10);
  assert.equal(v(1).toCall, 5);
  act(0, 'bet', { amount: 40 });
  assert.throws(() => act(1, 'bet', { amount: 5 }), { status: 409 });
  act(1, 'bet', { amount: 35 });
  assert.equal(v(2).toCall, 30);
  assert.equal(v(0).pots, null);
  assert.throws(() => act(0, 'award', { winners: [[]] }), /vedere o fare fold/);
});

test('all-in: side pots and uncalled bet returned', () => {
  const { t, act, id, chips } = setup('poker', [100, 300, 1000]);
  act(0, 'hand');
  act(0, 'bet', { amount: 100 });
  act(2, 'bet', { amount: 990 });
  act(1, 'bet', { amount: 295 });
  assert.deepEqual(game.view(t, t.players[0]).pots, [
    { amount: 300, eligible: [id(0), id(1), id(2)] },
    { amount: 400, eligible: [id(1), id(2)] },
    { amount: 700, eligible: [id(2)] },
  ]);
  assert.throws(() => act(0, 'award', { winners: [[id(0)], [id(0)]] }), /piatto 2/);
  assert.deepEqual(chips(), [0, 0, 0]);
});

test('all-in: each pot goes to its winner', () => {
  const { t, act, id, chips } = setup('poker', [100, 300, 1000]);
  act(0, 'hand');
  act(0, 'bet', { amount: 100 }); act(2, 'bet', { amount: 990 }); act(1, 'bet', { amount: 295 });
  act(0, 'award', { winners: [[id(0)], [id(1)]] });
  assert.deepEqual(chips(), [300, 400, 700]);
  assert.equal(t.hand, null);
});

test('split pot: the odd chip goes to the first player after the dealer', () => {
  const { act, id, chips } = setup('poker', [1000, 1000, 1000]);
  act(0, 'hand');
  act(0, 'bet', { amount: 10 });
  act(0, 'bet', { amount: 5 }); act(1, 'fold'); act(2, 'bet', { amount: 5 });
  act(0, 'award', { winners: [[id(0), id(2)]] });
  assert.deepEqual(chips(), [1002, 995, 1003]);
});

test('if everyone folds, even a player who put nothing in wins', () => {
  const { act, chips } = setup('poker', [1000, 1000, 1000]);
  act(0, 'hand'); act(1, 'fold'); act(2, 'fold');
  assert.throws(() => act(0, 'fold'), /un solo giocatore/);
  act(0, 'award', { winners: [] });
  assert.deepEqual(chips(), [1015, 995, 990]);
});

test('free play: partial awards, splits, top-ups', () => {
  const { t, act, id, chips } = setup('free', [100, 100, 0]);
  act(0, 'bet', { amount: 30 }); act(1, 'bet', { amount: 21 });
  assert.throws(() => act(2, 'bet', { amount: 1 }), /abbastanza/);
  act(0, 'award', { winners: [id(2)], amount: 10 });
  act(0, 'award', { winners: [id(0), id(1)], amount: 41 });
  assert.deepEqual(chips(), [91, 99, 10]);
  assert.equal(t.players[0].bet, 0);
  act(0, 'give', { id: id(2), amount: 50 });
  assert.equal(t.players[2].received, 50);
});

test('tombola: cards, caller\'s board at the price of 6, prizes and new game', () => {
  const { t, act, id, chips } = setup('tombola', [100, 100, 100]);
  act(0, 'buy', { board: true });
  act(1, 'buy', { cards: 3 });
  assert.deepEqual(chips(), [40, 70, 100]);
  assert.equal(t.pot, 90);
  assert.throws(() => act(2, 'buy', { board: true }), /già di P0/);
  assert.throws(() => act(1, 'buy', { cards: 8 }), /abbastanza/);
  assert.throws(() => act(1, 'bet', { amount: 5 }), /cartelle/);
  for (const cards of [0, -1, 1.5, '2', undefined]) assert.throws(() => act(2, 'buy', { cards }));
  act(0, 'undo');
  assert.deepEqual([t.pot, t.players[1].cards], [60, 0]);
  act(0, 'award', { winners: [id(1)], amount: 10 });
  assert.equal(t.players[0].board, true);
  act(0, 'award', { winners: [id(2)], amount: 50 });
  assert.equal(t.players[0].board, false);
  assert.deepEqual(chips(), [40, 110, 150]);
  assert.throws(() => game.createTable('TEST22', { name: 'A', mode: 'tombola', startChips: 10 }), /cartella/);
});

test('blackjack: each outcome is paid from the banker\'s chips', () => {
  const { t, act, id, chips, v } = setup('blackjack', [1000, 100, 100, 100, 100]);
  for (const i of [1, 2, 3, 4]) act(i, 'bet', { amount: 15 });
  assert.equal(v(0).pot, 60);
  assert.throws(() => act(0, 'bet', { amount: 5 }), /banco non punta/);
  assert.throws(() => act(1, 'bet', { amount: 5 }), /già puntato/);
  assert.throws(() => act(0, 'award', { winners: [id(1)], amount: 5 }), /ogni mano/);
  const results = { [id(1)]: ['lose'], [id(2)]: ['push'], [id(3)]: ['win'], [id(4)]: ['blackjack'] };
  assert.throws(() => act(1, 'settle', { results }), { status: 403 });
  assert.throws(() => act(0, 'settle', { results, version: -1 }), { status: 409 });
  for (const bad of [undefined, [], ['win', 'win'], ['toString'], [['win']], 'win']) {
    assert.throws(() => act(0, 'settle', { results: { ...results, [id(4)]: bad } }), /P4/);
  }
  assert.throws(() => act(0, 'settle'), /P1/);
  assert.deepEqual(chips(), [1000, 85, 85, 85, 85]); // a refused payout moves nothing
  act(0, 'settle', { results });
  assert.deepEqual(chips(), [978, 85, 100, 115, 122]); // 3 to 2 on 15 is 22, rounded down
  assert.deepEqual([v(0).pot, t.players[4].hands], [0, []]);
  assert.throws(() => act(0, 'settle', { results }), /Nessuno/);
});

test('blackjack: double, split, undo and a banker who runs out', () => {
  const { t, act, id, chips } = setup('blackjack', [10, 200]);
  const hands = () => t.players[1].hands.map((h) => h.bet);
  act(1, 'bet', { amount: 40 });
  act(1, 'split', { hand: 0 });
  act(1, 'double', { hand: 1 });
  assert.deepEqual([hands(), t.players[1].bet, chips()[1]], [[40, 80], 120, 80]);
  assert.throws(() => act(1, 'double', { hand: 1 }), /già raddoppiato/);
  for (const hand of [-1, 2, 0.5, '0', undefined]) assert.throws(() => act(1, 'split', { hand }), /non trovata/);
  assert.throws(() => act(0, 'settle', { results: { [id(1)]: ['blackjack', 'win'] } }), /blackjack/);
  act(0, 'undo');
  assert.deepEqual([hands(), chips()[1]], [[40, 40], 120]);
  act(1, 'double', { hand: 1 });
  act(0, 'settle', { results: { [id(1)]: ['lose', 'win'] } });
  assert.deepEqual([chips(), t.players[0].received], [[0, 240], 40]); // 30 missing: topped up
  act(0, 'undo');
  assert.deepEqual([chips(), hands(), t.players[0].received], [[10, 80], [40, 80], 10]);
  act(1, 'split', { hand: 0 }); act(1, 'split', { hand: 0 });
  assert.throws(() => act(1, 'split', { hand: 0 }), /abbastanza/);
  act(0, 'give', { id: id(1), amount: 100 });
  assert.throws(() => act(1, 'split', { hand: 0 }), /massimo/);
  act(0, 'settle', { results: { [id(1)]: ['push', 'lose', 'win', 'lose'] } });
  const tot = (k) => t.players.reduce((n, p) => n + p[k], 0);
  assert.equal(tot('chips') + tot('bet'), tot('received'));
});

test('undo reverts the move and does not remove players who joined later', () => {
  const { t, act, chips } = setup('free', [100, 100]);
  act(1, 'bet', { amount: 40 });
  game.join(t, 'Nuovo');
  act(0, 'undo');
  assert.deepEqual(chips(), [100, 100, 1000]);
  assert.equal(t.pot, 0);
  assert.throws(() => act(0, 'undo', { version: -1 }), { status: 409 });
});

test('rejoin: valid only once confirmed, a player confirms for the banker', () => {
  const { t, act, id, v } = setup('free', [100, 100, 100]);
  const old = t.players[0].token;
  const token = game.claim(t, ' p0 ');
  assert.throws(() => game.auth(t, token), { status: 409 });
  assert.throws(() => game.claim(t, 'P0'), { status: 409 });
  assert.deepEqual(v(1).claims, [id(0)]);
  assert.ok(!JSON.stringify([v(1), game.view(t)]).includes(token));
  act(1, 'claim', { id: id(0), accept: true });
  assert.equal(game.auth(t, token).id, id(0));
  assert.throws(() => game.auth(t, old), { status: 403 });

  const other = game.claim(t, 'P1');
  assert.deepEqual([v(0).claims, v(2).claims], [[id(1)], []]);
  assert.throws(() => act(2, 'claim', { id: id(1), accept: true }), { status: 403 });
  act(0, 'claim', { id: id(1), accept: false });
  assert.throws(() => game.auth(t, other), { status: 403 });

  game.claim(t, 'P1');
  t.players[1].claim.at -= 3 * 60 * 1000;
  assert.throws(() => act(0, 'claim', { id: id(1), accept: true }), { status: 403 });
  assert.throws(() => game.claim(t, 'Nessuno'), { status: 404 });
  assert.throws(() => game.auth(t, undefined), { status: 403 });
});

test('permissions and invalid amounts', () => {
  const { t, act, id } = setup('free', [100, 100]);
  for (const type of ['give', 'award', 'undo', 'hand']) assert.throws(() => act(1, type, { id: id(1), amount: 5 }), { status: 403 });
  assert.throws(() => act(1, 'away', { id: id(0) }), { status: 403 });
  assert.throws(() => game.act(t, undefined, { type: 'bet', amount: 1 }), { status: 403 });
  for (const amount of [0.5, 0, -5, '5', null, NaN, 1e12]) assert.throws(() => act(0, 'bet', { amount }));
  for (const type of ['constructor', '__proto__', undefined]) assert.throws(() => act(0, type), /sconosciuta/);
  assert.ok(!JSON.stringify(game.view(t, t.players[1])).includes(t.players[0].token));
});

test('random games: no chip created or lost', () => {
  let seed = 7;
  const rnd = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let hands = 0;
  for (let g = 0; g < 200; g++) {
    const n = 2 + rnd(5);
    const { t, act } = setup('poker', Array.from({ length: n }, () => 1 + rnd(300)));
    for (let s = 0; s < 150; s++) {
      const i = rnd(n), p = t.players[i], view = game.view(t, p);
      try {
        const r = rnd(12);
        if (!t.hand) act(0, r < 2 ? 'undo' : r < 4 ? 'give' : 'hand', { id: p.id, amount: 1 + rnd(100) });
        else if (view.pots && r < 3) { act(0, 'award', { winners: view.pots.map((x) => x.eligible.slice(0, 1 + rnd(x.eligible.length))) }); hands++; }
        else if (r < 4) act(i, 'fold');
        else if (r < 5) act(0, 'undo');
        else act(i, 'bet', { amount: r < 9 ? view.toCall : r < 10 ? p.chips : view.toCall + rnd(50) });
      } catch (e) { if (!e.status) throw e; }
      const total = (k) => t.players.reduce((a, x) => a + x[k], 0);
      assert.equal(total('chips') + total('bet'), total('received'));
      assert.ok(t.players.every((x) => x.chips >= 0 && Number.isInteger(x.chips)));
    }
  }
  assert.ok(hands > 500, `only ${hands} hands closed`);
});

// Also reused against an emulated DynamoDB, if DYNAMO_ENDPOINT and TEST_TABLE are set.
async function httpFlow(store) {
  const handler = createHandler(store);
  const call = async (method, path, body, token) => {
    const r = await handler({ rawPath: '/api' + path, headers: { 'x-token': token }, body: JSON.stringify(body), requestContext: { http: { method } } });
    return { status: r.statusCode, ...JSON.parse(r.body) };
  };
  const host = await call('POST', '/tables', { name: 'Banco', mode: 'free', startChips: 100 });
  const url = `/tables/${host.table.code}`;
  const joined = await Promise.all(Array.from({ length: 10 }, (_, i) => call('POST', `${url}/join`, { name: `G${i}` })));
  const bets = await Promise.all(joined.map((j) => call('POST', `${url}/act`, { type: 'bet', amount: 10 }, j.token)));
  assert.deepEqual([...joined, ...bets].map((r) => r.status), Array(20).fill(200));
  const { table } = await call('GET', url.toLowerCase(), undefined, host.token);
  assert.equal(table.pot, 100);
  assert.equal(table.players.length, 11);
  assert.equal((await call('GET', url)).status, 403);
  const screen = await call('GET', `${url}/screen`);
  assert.deepEqual([screen.status, screen.table.pot, screen.table.me], [200, 100, null]);
  assert.ok(!JSON.stringify(screen).includes('token'));
  assert.equal((await call('POST', `${url}/act`, { type: 'bet', amount: 1 })).status, 403);
  assert.equal((await call('GET', '/tables/ZZZZZZ')).status, 404);
  assert.equal((await call('POST', `${url}/join`, { name: 'g1' })).status, 409);
}

test('API: ten simultaneous bets all reach the pot', () => httpFlow(memoryStore()));

if (process.env.DYNAMO_ENDPOINT) {
  test('API on DynamoDB', () => httpFlow(require('../server/store').dynamoStore(process.env.TEST_TABLE, {
    endpoint: process.env.DYNAMO_ENDPOINT, region: 'eu-south-1', credentials: { accessKeyId: 'x', secretAccessKey: 'x' },
  })));
}
