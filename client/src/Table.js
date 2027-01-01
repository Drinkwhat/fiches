import React, { useRef, useState } from 'react';
import { api, session } from './api';
import { blinds, fmt, potName, tags } from './format';
import useTable from './useTable';
import { Board, InviteCode, Log } from './Board';
import Bank, { BlackjackPay, PokerAward } from './Bank';
import { Flight, MixedPile, Piles, Tray } from './Fiches';
import Sheet from './Sheet';

// Phone: only the player's own situation, all on one screen; everything else opens in a sheet.
// On a computer the overview is added (via CSS).
export default function Table({ code, token, onExit }) {
  const { table, show, refresh, offline, gone } = useTable(code, token);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(null);
  const pot = useRef(null);
  const mine = useRef(null);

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

  const sheets = {
    players: ['Giocatori', <><Players table={table} act={act} busy={busy} isHost={isHost} /><h3>Ultime mosse</h3><Log log={table.log} /></>],
    bank: ['Banco', <Bank table={table} act={act} busy={busy} />],
    // The key resets the choices when the bets change.
    pay: ['Com\'è andata?', <BlackjackPay key={JSON.stringify(table.players.map((p) => p.hands))} table={table} act={act} busy={busy} onDone={() => setSheet(null)} />],
    invite: ['Invita', <InviteCode code={code} />],
  };
  const open = (id) => { setError(''); setSheet(id); };
  const alert = error && <p className="error" role="alert">{error}</p>;

  return (
    <main className="table">
      <h1 className="sr-only">Tavolo {code}</h1>
      <header className="bar">
        <button className="btn" onClick={onExit}>Esci</button>
        <button className="btn" onClick={() => open('players')}>Giocatori</button>
        {isHost && <button className="btn" onClick={() => open('bank')}>Banco</button>}
        <button className="btn" onClick={() => open('invite')}>Invita</button>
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

        <section className="pot" aria-label={potName(table)}>
          <span ref={pot} className="pot-chips"><Piles amount={table.pot} table={table} /></span>
          <span>{potName(table)}</span>
          <strong>{fmt(table.pot)}</strong>
          {table.mode === 'poker' && <small>Bui {blinds(table)}</small>}
        </section>

        <section className="mine" aria-label="Le tue fiches">
          <div className="mine-head">
            <span>{me.name}<small>{tags(table, me).join(' · ')}</small></span>
            <strong ref={mine} className={me.chips >= 100000 ? 'long' : undefined}>{fmt(me.chips)}</strong>
          </div>
          <dl className="facts">
            <div><dt>{table.mode === 'tombola' ? 'Spese ora' : 'Puntate ora'}</dt><dd>{fmt(me.bet)}</dd></div>
            <div><dt>Ricevute</dt><dd>{fmt(me.received)}</dd></div>
            <div><dt>Bilancio</dt><dd>{balance > 0 && '+'}{fmt(balance)}</dd></div>
          </dl>
          {!sheet && alert}
          <BetControls table={table} me={me} act={act} busy={busy} isHost={isHost} open={open} />
        </section>
        <Flight table={table} me={me} pot={pot} mine={mine} />
      </div>

      {sheet && <Sheet key={sheet} title={sheets[sheet][0]} onClose={() => setSheet(null)}>{alert}{sheets[sheet][1]}</Sheet>}
    </main>
  );
}

const outOfChips = 'Hai finito le fiches: chiedi una ricarica al banco.';

function BetControls(props) {
  if (props.table.mode === 'poker') return <PokerControls {...props} />;
  if (props.table.mode === 'blackjack') return <BlackjackControls {...props} />;
  if (props.table.mode === 'tombola') return <TombolaControls {...props} />;
  return <FreeControls {...props} />;
}

// No more bets are possible: one player is left, or at most one still has chips.
// Even bets alone are not enough: that happens every round, and the server does not know whether we are on the river.
const isShowdown = ({ pots, players }) => {
  const alive = players.filter((p) => p.inHand && !p.folded);
  return !!pots && (alive.length === 1 || alive.filter((p) => p.chips > 0).length <= 1);
};

// Why betting is not possible right now, if it is not.
const pokerWait = (table, me) => {
  if (!table.hand) return 'In attesa che il banco inizi la mano.';
  if (!me.inHand) return 'Entri dalla prossima mano.';
  if (isShowdown(table)) return 'Il banco sta assegnando il piatto.';
  if (me.folded) return 'Hai lasciato questa mano.';
  return me.chips ? '' : 'Sei all-in.';
};

function PokerControls({ table, me, act, busy, isHost, open }) {
  const [raise, setRaise] = useState(null); // null = nothing chosen: the minimum is suggested
  const [closing, setClosing] = useState(null); // the pots the banker is awarding
  const pots = JSON.stringify(table.pots);
  const showdown = isShowdown(table);

  if (isHost && table.pots && (showdown || closing === pots)) {
    const award = async (...args) => { if (await act(...args)) setClosing(null); };
    // The key resets the choices when the pots change.
    return <PokerAward key={pots} table={table} act={award} busy={busy} onBack={showdown ? undefined : () => setClosing(null)} />;
  }
  const close = isHost && table.pots && <button className="btn wide" onClick={() => setClosing(pots)}>Chiudi la mano</button>;

  const wait = pokerWait(table, me);
  if (wait) {
    return (
      <>
        <Tray amount={me.chips} table={table} />
        <div className="dock">
          {isHost && !table.hand ? (
            table.players.length > 1
              ? <button className="btn primary wide" disabled={busy} onClick={() => act('hand')}>Nuova mano</button>
              : <button className="btn primary wide" onClick={() => open('invite')}>Invita i giocatori</button>
          ) : <p className="wait" role="status">{wait}</p>}
          {close}
        </div>
      </>
    );
  }

  const call = table.toCall;
  const max = me.chips - call; // on top of what is needed to call
  const min = Math.min(table.bb, max);
  const clamp = (n) => Math.max(min, Math.min(max, Math.round(n)));
  const value = raise === null ? min : Number(raise);
  const valid = Number.isInteger(value) && value >= 1 && value <= max;
  // As at a real table: a pot-sized raise is calculated after calling.
  const pot = table.pot + call;
  const presets = [['Min', min], ['½ piatto', pot / 2], ['Piatto', pot], ['Max', max]];

  const bet = async (n) => {
    if (n === me.chips && !window.confirm(`All-in: metti tutte le tue ${fmt(n)} fiches?`)) return;
    if (await act('bet', { amount: n })) setRaise(null);
  };
  const fold = () => {
    if (call > 0 || window.confirm('Non devi mettere niente per restare in gioco. Vuoi lasciare la mano lo stesso?')) act('fold');
  };

  return (
    <>
      {/* The first chip starts from zero, the others add up. */}
      <Tray amount={me.chips} table={table} room={max - Number(raise)} onTap={max > 0 ? (n) => setRaise(String(Number(raise) + n)) : undefined} />
      <div className="dock">
        {close}
        {max > 0 && (
          <>
            <Amount label={call > 0 ? 'Rilancio' : 'Puntata'} note={valid ? `in tutto ${fmt(call + value)}` : `massimo ${fmt(max)}`}
              table={table} pile={valid ? value : 0} max={max} value={raise ?? min} touched={raise !== null} onChange={setRaise} onReset={() => setRaise(null)} />
            <div className="presets">
              {presets.map(([label, n]) => (
                <button key={label} type="button" aria-pressed={value === clamp(n)} onClick={() => setRaise(String(clamp(n)))}>{label}</button>
              ))}
            </div>
          </>
        )}
        <div className="actions">
          <button className="btn fold" disabled={busy} onClick={fold}>Fold</button>
          {call > 0
            ? <button className="btn primary" disabled={busy} onClick={() => bet(call)}>Vedo <b>{fmt(call)}</b></button>
            : <span className="check">Check <small>niente da mettere</small></span>}
          {max > 0 && (
            <button className="btn raise-btn" disabled={busy || !valid} onClick={() => bet(call + value)}>
              {value === max ? 'All-in' : call > 0 ? 'Rilancio' : 'Punto'} <b>{value === max ? fmt(me.chips) : `${call > 0 ? '+' : ''}${fmt(value || 0)}`}</b>
            </button>
          )}
        </div>
      </div>
    </>
  );
}

// The amount row: the growing stack, the editable figure and the reset button.
function Amount({ label, note, table, pile, max, value, touched, onChange, onReset }) {
  return (
    <div className="raise">
      <span key={pile} className="raise-pile">{pile > 0 && <MixedPile amount={pile} table={table} />}</span>
      <p role="status">{label}<small>{note}</small></p>
      <input className={Number(value) >= 10000 ? 'long' : undefined} aria-label={label} type="number" inputMode="numeric" min={1} max={max}
        placeholder="0" value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" className="btn" disabled={!touched} onClick={onReset}>Azzera</button>
    </div>
  );
}

// Tombola and free play: the banker awards whenever they like, from their own sheet.
const AwardButton = ({ table, isHost, open }) => isHost && table.pot > 0 && (
  <button className="btn wide" onClick={() => open('bank')}>Assegna il piatto</button>
);

function BlackjackControls(props) {
  const { table, me, act, busy, isHost, open } = props;
  if (!isHost && !me.hands.length) return <FreeControls {...props} />;
  return (
    <>
      <Tray amount={me.chips} table={table} />
      <div className="dock">
        {isHost ? (
          table.players.length < 2
            ? <button className="btn primary wide" onClick={() => open('invite')}>Invita i giocatori</button>
            : table.pot > 0
              ? <button className="btn primary wide" onClick={() => open('pay')}>Paga le mani</button>
              : <p className="wait" role="status">In attesa delle puntate.</p>
        ) : me.hands.map((h, i) => (
          <div key={i} className="hand" role="group" aria-label={`Mano ${i + 1}`}>
            <p>{me.hands.length > 1 ? `Mano ${i + 1}` : 'La tua mano'} <b>{fmt(h.bet)}</b></p>
            {h.doubled ? <span className="hint">Raddoppiata</span> : (
              <>
                <button className="btn small" disabled={busy || h.bet > me.chips} onClick={() => act('double', { hand: i })}>Raddoppia</button>
                {me.hands.length < 4 && <button className="btn small" disabled={busy || h.bet > me.chips} onClick={() => act('split', { hand: i })}>Dividi</button>}
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function TombolaControls({ table, me, act, busy, isHost, open }) {
  const [cards, setCards] = useState(1);
  const { cardPrice, boardPrice } = table;
  const owner = table.players.find((p) => p.board);
  const cost = cards * cardPrice;

  return (
    <>
      <Tray amount={me.chips} table={table} />
      <div className="dock">
        <AwardButton table={table} isHost={isHost} open={open} />
        {me.chips < cardPrice ? <p className="wait">{me.chips ? 'Non hai abbastanza fiches per una cartella.' : outOfChips}</p> : (
          <>
            <div className="stepper">
              <button className="btn" aria-label="Una cartella in meno" disabled={cards <= 1} onClick={() => setCards(cards - 1)}>−</button>
              <p><output aria-label="Cartelle da comprare">{cards}</output><small>{cards === 1 ? 'cartella' : 'cartelle'}, {fmt(cardPrice)} l'una</small></p>
              <button className="btn" aria-label="Una cartella in più" disabled={cost + cardPrice > me.chips} onClick={() => setCards(cards + 1)}>+</button>
            </div>
            <button className="btn primary wide" disabled={busy || cost > me.chips}
              onClick={async () => { if (await act('buy', { cards })) setCards(1); }}>
              Compra {cards} {cards === 1 ? 'cartella' : 'cartelle'} per {fmt(cost)}
            </button>
          </>
        )}
        {owner
          ? owner !== me && <p className="hint center-text">Il tabellone è di {owner.name}.</p>
          : <button className="btn wide" disabled={busy || boardPrice > me.chips} onClick={() => act('buy', { board: true })}>
              Compra il tabellone per {fmt(boardPrice)}
            </button>}
      </div>
    </>
  );
}

function FreeControls({ table, me, act, busy, isHost, open }) {
  const [amount, setAmount] = useState('');
  const value = Number(amount) || 0;
  const valid = Number.isInteger(value) && value >= 1 && value <= me.chips;
  const bet = async (n) => { if (await act('bet', { amount: n })) setAmount(''); };
  const allIn = () => {
    if (window.confirm(`All-in: metti tutte le tue ${fmt(me.chips)} fiches?`)) bet(me.chips);
  };

  return (
    <>
      <Tray amount={me.chips} table={table} room={me.chips - value} onTap={(n) => setAmount(String(value + n))} />
      <div className="dock">
        <AwardButton table={table} isHost={isHost} open={open} />
        {!me.chips ? <p className="wait">{outOfChips}</p> : (
          <>
            <Amount label="Puntata" note={value > me.chips ? `massimo ${fmt(me.chips)}` : 'tocca le fiches'}
              table={table} pile={valid ? value : 0} max={me.chips} value={amount} touched={amount !== ''} onChange={setAmount} onReset={() => setAmount('')} />
            <div className="actions">
              <button className="btn" disabled={busy} onClick={allIn}>All-in <b>{fmt(me.chips)}</b></button>
              <button className="btn raise-btn" disabled={busy || !valid} onClick={() => bet(value)}>Punto <b>{fmt(value)}</b></button>
            </div>
          </>
        )}
      </div>
    </>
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
