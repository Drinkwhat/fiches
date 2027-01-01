import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import useTable from './useTable';
import { blinds, fmt, potName, tags } from './format';
import { Piles } from './Fiches';
import Sheet from './Sheet';

const OVAL_MAX = 9; // beyond this, seats do not fit around the oval and a grid is used

export function InviteCode({ code, size = 200 }) {
  const url = `${window.location.origin}${window.location.pathname}?t=${code}`;
  const share = () => navigator.share({ title: 'Fiches', url }).catch(() => {});
  return (
    <div className="invite-body">
      <QRCodeSVG value={url} size={size} marginSize={2} title={`QR del tavolo ${code}`} />
      <p>Inquadra il QR oppure scrivi il codice</p>
      <strong className="code">{code}</strong>
      {navigator.share && <button className="btn wide" onClick={share}>Condividi il link</button>}
    </div>
  );
}

export function Log({ log }) {
  return (
    <ol className="log">
      {log.map((l, i) => (
        <li key={`${l.at}-${i}`}>
          <time>{new Date(l.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</time> {l.text}
        </li>
      ))}
    </ol>
  );
}

// The overview: all players around the pot.
export function Board({ table }) {
  const { players } = table;
  const oval = players.length <= OVAL_MAX;
  // Seats sit on the edge; bets a little closer to the center.
  const place = (i, x, y) => {
    const angle = Math.PI / 2 + (2 * Math.PI * i) / players.length;
    return { '--x': `${50 + x * Math.cos(angle)}%`, '--y': `${50 + y * Math.sin(angle)}%` };
  };
  return (
    <section className="board" aria-label="Tavolo">
      <div className={oval ? 'felt oval' : players.length > 18 ? 'felt many' : 'felt'}>
        <div className="center">
          <Piles amount={table.pot} table={table} />
          <span>{potName(table)}</span>
          <strong>{fmt(table.pot)}</strong>
          {table.pots?.length > 1 && (
            <small>{table.pots.map((p, i) => `${i ? `Secondario ${i}` : 'Principale'}: ${fmt(p.amount)}`).join(' · ')}</small>
          )}
          {table.me && table.mode === 'poker' && <small>Bui {blinds(table)}</small>}
          <p>{table.log[0]?.text}</p>
        </div>
        <ul>
          {players.map((p, i) => (
            <li key={p.id} className={p.folded || p.away ? 'out' : undefined}>
              <div className="seat" style={place(i, 42, 40)}>
                {oval && <Piles amount={p.chips} table={table} keep={[4, 3, 2, 2]} />}
                <div className="plate">
                  <b>{p.name}{p.id === table.dealer && <abbr title="Dealer">D</abbr>}</b>
                  <strong className={p.chips >= 1000000 ? 'long' : undefined}>{fmt(p.chips)}</strong>
                  <small>{tags(table, p).filter((t) => t !== 'Dealer').join(' · ')}</small>
                </div>
              </div>
              {p.bet > 0 && (
                <div className="bet" style={place(i, 25, 21)}>
                  {oval && <Piles amount={p.bet} table={table} />}
                  <span>{table.mode === 'tombola' ? 'spese' : 'puntate'} <b>{fmt(p.bet)}</b></span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const RULES = {
  poker: (t) => `Poker Texas Hold'em, bui ${blinds(t)}`,
  blackjack: () => 'Blackjack, paga 3 a 2',
  tombola: (t) => `Tombola, cartella ${fmt(t.cardPrice)}, tabellone ${fmt(t.boardPrice)}`,
  free: () => 'Gioco libero',
};

// Before the first move what matters is getting people in; after it, the table.
const hasStarted = (t) => !!t.dealer || t.pot > 0 || t.players.some((p) => p.bet > 0 || p.chips !== p.received);

// Big screen: watches the table without taking a seat.
export default function Screen({ code, onExit }) {
  const { table, offline, gone } = useTable(code);
  const [invite, setInvite] = useState(false);
  if (!table) {
    return (
      <main className="home">
        <p className="lead" role="status">{gone || offline || 'Apro il tavolo...'}</p>
        <button className="btn wide" onClick={onExit}>Torna all'inizio</button>
      </main>
    );
  }
  const started = hasStarted(table);
  return (
    <main className="screen">
      <header className="bar">
        <h1>{RULES[table.mode](table)}</h1>
        {started && <button className="btn" onClick={() => setInvite(true)}>Codice <b>{code}</b></button>}
        {document.fullscreenEnabled && (
          <button className="btn" onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
            Schermo intero
          </button>
        )}
        <button className="btn" onClick={onExit}>Esci</button>
      </header>
      {(offline || gone) && <p className="error" role="alert">{offline || gone}</p>}
      {started ? <Board table={table} /> : (
        <section className="lobby">
          <InviteCode code={code} size={360} />
          <div>
            <h2>Al tavolo ({table.players.length})</h2>
            <ul>{table.players.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
          </div>
        </section>
      )}
      {invite && <Sheet title="Invita" onClose={() => setInvite(false)}><InviteCode code={code} size={320} /></Sheet>}
    </main>
  );
}
