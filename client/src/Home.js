import React, { useEffect, useState } from 'react';
import { api, session } from './api';
import { Pile } from './Fiches';

const GAMES = [
  ['poker', 'Poker', "Texas Hold'em, con bui e piatti secondari."],
  ['blackjack', 'Blackjack', 'Chi crea il tavolo fa il banco: non punta, paga e incassa.'],
  ['tombola', 'Tombola', 'Si comprano cartelle e tabellone.'],
  ['free', 'Libero', 'Sette e mezzo, mercante in fiera e altri.'],
];

export default function Home({ code: invited, onEnter }) {
  const [view, setView] = useState('join');
  const [mode, setMode] = useState('poker');
  const [cardPrice, setCardPrice] = useState('10');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(null); // name already at the table: maybe someone who changed phones
  const [waiting, setWaiting] = useState(null);
  const last = session.last();
  const creating = view === 'create';
  const screen = view === 'screen';

  // Waits for someone at the table to confirm the rejoin.
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(async () => {
      try {
        await api(`/${waiting.code}`, { token: waiting.token });
        session.set(waiting.code, waiting.token);
        onEnter(waiting.code);
      } catch (e) {
        if (e.status !== 403 && e.status !== 404) return; // still waiting, or no network
        setWaiting(null);
        setError('Richiesta rifiutata o scaduta.');
      }
    }, 2000);
    return () => clearInterval(id);
  }, [waiting, onEnter]);

  const askBack = async () => {
    setBusy(true);
    setError('');
    try {
      const { token } = await api(`/${taken.code}/claim`, { body: { name: taken.name } });
      setWaiting({ code: taken.code, token });
      setTaken(null);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  const submit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (screen) {
      onEnter(f.code.trim().toUpperCase(), true);
      return;
    }
    setBusy(true);
    setError('');
    setTaken(null);
    try {
      const { token, table } = creating
        ? await api('', { body: { name: f.name, mode, startChips: Number(f.startChips), sb: Number(f.sb), bb: Number(f.bb), blindsEvery: Number(f.blindsEvery || 0), cardPrice: Number(f.cardPrice) } })
        : await api(`/${encodeURIComponent(f.code.trim())}/join`, { body: { name: f.name } });
      session.set(table.code, token);
      onEnter(table.code);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) setTaken({ code: f.code.trim().toUpperCase(), name: f.name });
      setBusy(false);
    }
  };

  if (waiting) {
    return (
      <main className="home">
        <h1>Quasi dentro</h1>
        <p className="lead" role="status">Chiedi al banco di accettare la richiesta sul suo telefono. Se il banco sei tu, può farlo chiunque sia al tavolo.</p>
        <button className="btn wide" onClick={() => setWaiting(null)}>Torna indietro</button>
      </main>
    );
  }

  return (
    <main className="home">
      <div className="logo" aria-hidden="true">
        <Pile discs={['green', 'green', 'green', 'green', 'green']} />
        <Pile discs={['red', 'red', 'red', 'red', 'red', 'red', 'red', 'red']} />
        <Pile discs={['black', 'black', 'black']} />
      </div>
      <h1>Fiches</h1>
      <p className="lead">Le carte sul tavolo, le fiches sul telefono.</p>

      {last && !invited && (
        <button className="btn wide" onClick={() => onEnter(last)}>Torna al tavolo {last}</button>
      )}

      <form className="panel" onSubmit={submit}>
        <div className="presets">
          {[['join', 'Entra'], ['create', 'Crea'], ['screen', 'Schermo']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => { setView(id); setError(''); setTaken(null); }}>{label}</button>
          ))}
        </div>

        {screen ? (
          <p className="hint">Mostra tutto il tavolo su un computer o una TV, senza giocare da qui.</p>
        ) : (
          <label>Il tuo nome
            <input name="name" required maxLength={20} autoComplete="given-name" />
          </label>
        )}

        {!creating && (
          <label>Codice del tavolo
            <input name="code" className="code-input" defaultValue={invited} required minLength={6} maxLength={6}
              autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </label>
        )}

        {creating && (
          <>
            <div className="field">
              <span id="gioco">Gioco</span>
              <div className="presets" role="group" aria-labelledby="gioco">
                {GAMES.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>{label}</button>
                ))}
              </div>
              <small className="hint">{GAMES.find(([id]) => id === mode)[2]}</small>
            </div>
            <div className="row numbers">
              <label>Fiches iniziali
                <input name="startChips" type="number" inputMode="numeric" min={1} required defaultValue={1000} />
              </label>
              {mode === 'tombola' && (
                <label>Una cartella
                  <input name="cardPrice" type="number" inputMode="numeric" min={1} required value={cardPrice}
                    onChange={(e) => setCardPrice(e.target.value)} />
                </label>
              )}
              {mode === 'poker' && (
                <>
                  <label>Piccolo buio
                    <input name="sb" type="number" inputMode="numeric" min={1} required defaultValue={5} />
                  </label>
                  <label>Grande buio
                    <input name="bb" type="number" inputMode="numeric" min={1} required defaultValue={10} />
                  </label>
                </>
              )}
            </div>
            {mode === 'poker' && (
              <label className="inline">I bui raddoppiano
                <select name="blindsEvery" defaultValue="0">
                  <option value="0">Mai</option>
                  {[10, 15, 20, 30, 45, 60].map((n) => <option key={n} value={n}>Ogni {n} minuti</option>)}
                </select>
              </label>
            )}
            {mode === 'tombola' && <small className="hint">Il tabellone costa come 6 cartelle: {(Number(cardPrice) || 0) * 6} fiches.</small>}
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        {taken && (
          <button type="button" className="btn wide" disabled={busy} onClick={askBack}>Sono io: chiedi di rientrare</button>
        )}
        <button className="btn primary wide" disabled={busy}>{creating ? 'Crea il tavolo' : screen ? 'Mostra il tavolo' : 'Entra al tavolo'}</button>
      </form>
    </main>
  );
}
