import React, { useState } from 'react';
import { api, session } from './api';
import { fmt, tags } from './format';
import useTable from './useTable';
import { Board, InviteCode, Log } from './Board';
import Bank from './Bank';

// Telefono: solo la propria situazione. Da computer si aggiunge il quadro generale (via CSS).
export default function Table({ code, token, onExit }) {
  const { table, show, refresh, offline, gone } = useTable(code, token);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const act = async (type, input) => {
    setBusy(true);
    setError('');
    try {
      show((await api(`/${code}/act`, { token, body: { version: table.version, ...input, type } })).table);
      return true;
    } catch (e) {
      setError(e.message);
      refresh();
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (gone) {
    return (
      <main className="home">
        <h1>Tavolo {code}</h1>
        <p className="lead">{gone}</p>
        <button className="btn primary wide" onClick={() => { session.forget(code); onExit(); }}>Torna all'inizio</button>
      </main>
    );
  }
  if (!table) return <main className="home"><p className="lead" role="status">{offline || 'Apro il tavolo...'}</p></main>;

  const me = table.players.find((p) => p.id === table.me);
  const isHost = table.host === table.me;

  const balance = me.chips + me.bet - me.received;

  return (
    <main className="table">
      <header className="bar">
        <button className="btn quiet" onClick={onExit}>Esci</button>
        <details className="invite">
          <summary className="btn quiet">Invita: <b>{code}</b></summary>
          <InviteCode code={code} />
        </details>
      </header>

      <Board table={table} />

      <div className="personal">
        {offline && <p className="error" role="alert">{offline}</p>}

        {table.claims.map((id) => {
          const { name } = table.players.find((p) => p.id === id);
          return (
            <section key={id} className="panel claim" role="alert">
              <p><b>{name}</b> chiede di rientrare da un altro telefono. Accetta solo se è davvero {id === me.id ? 'una tua richiesta' : 'la persona al tavolo'}: il telefono di prima perde il posto.</p>
              <div className="row">
                <button className="btn" disabled={busy} onClick={() => act('claim', { id, accept: false })}>Rifiuta</button>
                <button className="btn primary" disabled={busy} onClick={() => act('claim', { id, accept: true })}>Accetta</button>
              </div>
            </section>
          );
        })}

        <section className="pot" aria-label="Piatto">
          <span>Piatto</span>
          <strong>{fmt(table.pot)}</strong>
        </section>

        <section className="mine panel">
          <div className="mine-head">
            <span>{me.name}<small>{tags(table, me).join(' · ')}</small></span>
            <strong>{fmt(me.chips)}</strong>
          </div>
          <dl className="facts">
            <div><dt>{table.mode === 'tombola' ? 'Spese ora' : 'Puntate ora'}</dt><dd>{fmt(me.bet)}</dd></div>
            <div><dt>Ricevute</dt><dd>{fmt(me.received)}</dd></div>
            <div><dt>Bilancio</dt><dd>{balance > 0 && '+'}{fmt(balance)}</dd></div>
          </dl>
          {error && <p className="error" role="alert">{error}</p>}
          <BetControls table={table} me={me} act={act} busy={busy} />
        </section>

        {isHost && <Bank table={table} act={act} busy={busy} />}

        <details className="panel">
          <summary>Giocatori ({table.players.length})</summary>
          <Players table={table} act={act} busy={busy} isHost={isHost} />
        </details>
        <details className="panel">
          <summary>Ultime mosse</summary>
          <Log log={table.log} />
        </details>
      </div>
    </main>
  );
}

const outOfChips = 'Hai finito le fiches: chiedi una ricarica al banco.';

function BetControls(props) {
  if (props.table.mode === 'poker') return <PokerControls {...props} />;
  if (props.table.mode === 'tombola') return <TombolaControls {...props} />;
  return <FreeControls {...props} />;
}

function PokerControls({ table, me, act, busy }) {
  const [raise, setRaise] = useState('');

  if (!table.hand) return <p className="hint">In attesa che il banco inizi la mano.</p>;
  if (!me.inHand) return <p className="hint">Entri dalla prossima mano.</p>;
  if (me.folded) return <p className="hint">Hai lasciato questa mano.</p>;
  if (!me.chips) return <p className="hint">Sei all-in.</p>;

  const call = table.toCall;
  const max = me.chips - call; // oltre a quello che serve per vedere
  const min = Math.min(table.bb, max);
  const clamp = (n) => Math.max(min, Math.min(max, Math.round(n)));
  const value = raise === '' ? min : Number(raise);
  const valid = Number.isInteger(value) && value >= 1 && value <= max;
  // Come al tavolo: il rilancio "piatto" si calcola dopo aver visto.
  const pot = table.pot + call;
  const presets = [['Min', min], ['½ piatto', pot / 2], ['Piatto', pot], ['Max', max]];

  const bet = async (n) => {
    if (n === me.chips && !window.confirm(`All-in: metti tutte le tue ${fmt(n)} fiches?`)) return;
    if (await act('bet', { amount: n })) setRaise('');
  };
  const fold = () => {
    if (call > 0 || window.confirm('Non devi mettere niente per restare in gioco. Vuoi lasciare la mano lo stesso?')) act('fold');
  };

  return (
    <div className="controls">
      {max > 0 && (
        <>
          <div className="chips">
            {presets.map(([label, n]) => (
              <button key={label} type="button" className="chip" aria-pressed={value === clamp(n)} onClick={() => setRaise(String(clamp(n)))}>
                {label}
              </button>
            ))}
          </div>
          <div className="stepper">
            <button className="btn" aria-label="Diminuisci il rilancio" onClick={() => setRaise(String(clamp(value - table.bb)))}>−</button>
            <input aria-label={call ? 'Rilancio di' : 'Puntata'} type="number" inputMode="numeric" min={1} max={max}
              value={raise === '' ? min : raise} onChange={(e) => setRaise(e.target.value)} />
            <button className="btn" aria-label="Aumenta il rilancio" onClick={() => setRaise(String(clamp(value + table.bb)))}>+</button>
          </div>
          <input type="range" aria-label="Regola il rilancio" min={min} max={max} value={clamp(value || min)}
            onChange={(e) => setRaise(e.target.value)} />
        </>
      )}
      <div className="actions">
        <button className="btn fold" disabled={busy} onClick={fold}>Fold</button>
        {call > 0
          ? <button className="btn primary" disabled={busy} onClick={() => bet(call)}>Vedo <b>{fmt(call)}</b></button>
          : <span className="check">Check <small>niente da mettere</small></span>}
        {max > 0 && (
          <button className="btn raise" disabled={busy || !valid} onClick={() => bet(call + value)}>
            {value === max ? 'All-in' : call > 0 ? 'Rilancio' : 'Punto'} <b>{value === max ? fmt(me.chips) : `${call > 0 ? '+' : ''}${fmt(value || 0)}`}</b>
          </button>
        )}
      </div>
      {call > 0 && max > 0 && valid && (
        <p className="hint">Rilanciando metti in tutto {fmt(call + value)}: {fmt(call)} per vedere e {fmt(value)} in più.</p>
      )}
    </div>
  );
}

function TombolaControls({ table, me, act, busy }) {
  const [cards, setCards] = useState(1);
  const { cardPrice, boardPrice } = table;
  const owner = table.players.find((p) => p.board);
  const cost = cards * cardPrice;

  return (
    <div className="controls">
      <p className="hint">Hai {me.cards} {me.cards === 1 ? 'cartella' : 'cartelle'}{me.board && ' e il tabellone'}. Una cartella costa {fmt(cardPrice)}.</p>
      {me.chips < cardPrice ? <p className="hint">{me.chips ? 'Non hai abbastanza fiches per una cartella.' : outOfChips}</p> : (
        <>
          <div className="stepper">
            <button className="btn" aria-label="Una cartella in meno" disabled={cards <= 1} onClick={() => setCards(cards - 1)}>−</button>
            <output aria-label="Cartelle da comprare">{cards}</output>
            <button className="btn" aria-label="Una cartella in più" disabled={cost + cardPrice > me.chips} onClick={() => setCards(cards + 1)}>+</button>
          </div>
          <button className="btn primary wide" disabled={busy || cost > me.chips}
            onClick={async () => { if (await act('buy', { cards })) setCards(1); }}>
            Compra {cards} {cards === 1 ? 'cartella' : 'cartelle'} per {fmt(cost)}
          </button>
        </>
      )}
      {owner
        ? owner !== me && <p className="hint">Il tabellone è di {owner.name}.</p>
        : <button className="btn wide" disabled={busy || boardPrice > me.chips} onClick={() => act('buy', { board: true })}>
            Compra il tabellone per {fmt(boardPrice)}
          </button>}
    </div>
  );
}

function FreeControls({ table, me, act, busy }) {
  const [amount, setAmount] = useState('');
  if (!me.chips) return <p className="hint">{outOfChips}</p>;

  const value = Number(amount) || 0;
  const unit = Math.max(1, Math.round(table.startChips / 100));
  const steps = [unit, unit * 5, unit * 10].filter((n) => n <= me.chips);
  const bet = async (n) => { if (await act('bet', { amount: n })) setAmount(''); };
  const allIn = () => {
    if (window.confirm(`All-in: metti tutte le tue ${fmt(me.chips)} fiches?`)) bet(me.chips);
  };

  return (
    <div className="controls">
      <form onSubmit={(e) => { e.preventDefault(); bet(value); }}>
        <div className="chips">
          {steps.map((n) => (
            <button key={n} type="button" className="chip" onClick={() => setAmount(String(Math.min(me.chips, value + n)))}>+{fmt(n)}</button>
          ))}
        </div>
        <div className="row">
          <input aria-label="Puntata" placeholder="0" type="number" inputMode="numeric" min={1} max={me.chips} required
            value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button className="btn primary" disabled={busy || value < 1}>Punto {fmt(value)}</button>
        </div>
      </form>
      <button className="btn raise wide" disabled={busy} onClick={allIn}>All-in {fmt(me.chips)}</button>
    </div>
  );
}

function Players({ table, act, busy, isHost }) {
  return (
    <ul className="players">
      {table.players.map((p) => (
        <li key={p.id} className={p.folded || p.away ? 'dim' : undefined}>
          <div>
            <b>{p.name}{p.id === table.me && ' (tu)'}</b>
            <small>{tags(table, p).join(' · ')}</small>
            <small>Ricevute in totale: {fmt(p.received)}</small>
          </div>
          <div className="amounts">
            <strong>{fmt(p.chips)}</strong>
            {p.bet > 0 && <small>{table.mode === 'tombola' ? 'spese' : 'puntate'} {fmt(p.bet)}</small>}
          </div>
          {(isHost || p.id === table.me) && (
            <div className="player-actions">
              <button className="btn small" disabled={busy} onClick={() => act('away', { id: p.id })}>
                {p.away ? 'Rientra' : 'Pausa'}
              </button>
              {isHost && p.id !== table.me && p.inHand && !p.folded && (
                <button className="btn small" disabled={busy} onClick={() => act('fold', { id: p.id })}>Fai fold</button>
              )}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
