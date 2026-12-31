import React, { useEffect, useState } from 'react';
import { api, session } from './api';

export default function Home({ code: invited, onEnter }) {
  const [view, setView] = useState('join');
  const [mode, setMode] = useState('poker');
  const [cardPrice, setCardPrice] = useState('10');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(null); // nome già presente: forse è chi ha cambiato telefono
  const [waiting, setWaiting] = useState(null);
  const last = session.last();
  const creating = view === 'create';
  const screen = view === 'screen';

  // Aspetta che qualcuno al tavolo confermi il rientro.
  useEffect(() => {
    if (!waiting) return;
    const id = setInterval(async () => {
      try {
        await api(`/${waiting.code}`, { token: waiting.token });
        session.set(waiting.code, waiting.token);
        onEnter(waiting.code);
      } catch (e) {
        if (e.status !== 403 && e.status !== 404) return; // ancora in attesa, o rete assente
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
        ? await api('', { body: { name: f.name, mode, startChips: Number(f.startChips), sb: Number(f.sb), bb: Number(f.bb), cardPrice: Number(f.cardPrice) } })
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
      <h1>Fiches</h1>
      <p className="lead">Le carte sul tavolo, le fiches sul telefono.</p>

      {last && !invited && (
        <button className="btn wide" onClick={() => onEnter(last)}>Torna al tavolo {last}</button>
      )}

      <form className="panel" onSubmit={submit}>
        <div className="tabs">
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
            <label>Gioco
              <select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="poker">Poker Texas Hold'em</option>
                <option value="tombola">Tombola</option>
                <option value="free">Libero (sette e mezzo, mercante in fiera...)</option>
              </select>
            </label>
            <label>Fiches iniziali
              <input name="startChips" type="number" inputMode="numeric" min={1} required defaultValue={1000} />
            </label>
            {mode === 'tombola' && (
              <label>Prezzo di una cartella
                <input name="cardPrice" type="number" inputMode="numeric" min={1} required value={cardPrice}
                  onChange={(e) => setCardPrice(e.target.value)} />
                <small className="hint">Il tabellone costa come 6 cartelle: {(Number(cardPrice) || 0) * 6} fiches.</small>
              </label>
            )}
            {mode === 'poker' && (
              <div className="row">
                <label>Piccolo buio
                  <input name="sb" type="number" inputMode="numeric" min={1} required defaultValue={5} />
                </label>
                <label>Grande buio
                  <input name="bb" type="number" inputMode="numeric" min={1} required defaultValue={10} />
                </label>
              </div>
            )}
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
