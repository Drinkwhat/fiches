import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import useTable from './useTable';
import { fmt, tags } from './format';

const OVAL_MAX = 9; // oltre, i posti non ci stanno attorno all'ovale e si usa una griglia

export function InviteCode({ code, size = 200 }) {
  const url = `${window.location.origin}${window.location.pathname}?t=${code}`;
  const share = () => navigator.share({ title: 'Fiches', url }).catch(() => {});
  return (
    <div className="invite-body">
      <QRCodeSVG value={url} size={size} marginSize={2} title={`QR del tavolo ${code}`} />
      <p>Inquadra il QR oppure scrivi il codice <b>{code}</b>.</p>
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

// Il quadro generale: tutti i giocatori attorno al piatto.
export function Board({ table }) {
  const { players } = table;
  const place = (i) => {
    const angle = Math.PI / 2 + (2 * Math.PI * i) / players.length;
    return { '--x': `${50 + 43 * Math.cos(angle)}%`, '--y': `${50 + 42 * Math.sin(angle)}%` };
  };
  return (
    <section className="board" aria-label="Tavolo">
      <div className={players.length <= OVAL_MAX ? 'felt oval' : 'felt'}>
        <div className="center">
          <span>Piatto</span>
          <strong>{fmt(table.pot)}</strong>
          {table.pots?.length > 1 && (
            <small>{table.pots.map((p, i) => `${i ? `Secondario ${i}` : 'Principale'}: ${fmt(p.amount)}`).join(' · ')}</small>
          )}
          <p>{table.log[0]?.text}</p>
        </div>
        <ul>
          {players.map((p, i) => (
            <li key={p.id} style={place(i)} className={p.folded || p.away ? 'seat out' : 'seat'}>
              {p.id === table.dealer && <abbr title="Dealer">D</abbr>}
              <b>{p.name}</b>
              <strong>{fmt(p.chips)}</strong>
              {p.bet > 0 && <span className="bet">{table.mode === 'tombola' ? 'spese' : 'puntate'} {fmt(p.bet)}</span>}
              <small>{tags(table, p).filter((t) => t !== 'Dealer').join(' · ')}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const RULES = {
  poker: (t) => `Poker Texas Hold'em, bui ${fmt(t.sb)}/${fmt(t.bb)}`,
  tombola: (t) => `Tombola, cartella ${fmt(t.cardPrice)}, tabellone ${fmt(t.boardPrice)}`,
  free: () => 'Gioco libero',
};

// Schermo grande: guarda il tavolo senza occupare un posto.
export default function Screen({ code, onExit }) {
  const { table, offline, gone } = useTable(code);
  if (!table) {
    return (
      <main className="home">
        <p className="lead" role="status">{gone || offline || 'Apro il tavolo...'}</p>
        <button className="btn wide" onClick={onExit}>Torna all'inizio</button>
      </main>
    );
  }
  return (
    <main className="screen">
      <header className="bar">
        <h1>{RULES[table.mode](table)}</h1>
        <div>
          {document.fullscreenEnabled && (
            <button className="btn quiet" onClick={() => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>
              Schermo intero
            </button>
          )}
          <button className="btn quiet" onClick={onExit}>Esci</button>
        </div>
      </header>
      {(offline || gone) && <p className="error" role="alert">{offline || gone}</p>}
      <Board table={table} />
      <aside>
        <InviteCode code={code} size={180} />
        <section className="panel"><h2>Ultime mosse</h2><Log log={table.log} /></section>
      </aside>
    </main>
  );
}
