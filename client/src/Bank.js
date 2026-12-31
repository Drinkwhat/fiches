import React, { useState } from 'react';
import { fmt } from './format';

export default function Bank({ table, act, busy }) {
  return (
    <section className="panel bank">
      <h2>Banco</h2>
      {table.mode !== 'poker' && <FreeAward table={table} act={act} busy={busy} />}
      {table.mode === 'poker' && !table.hand && (
        <button className="btn primary wide" disabled={busy} onClick={() => act('hand')}>Nuova mano</button>
      )}
      {/* La chiave azzera le scelte quando i piatti cambiano. */}
      {table.hand && <PokerAward key={JSON.stringify(table.pots)} table={table} act={act} busy={busy} />}
      <Give table={table} act={act} busy={busy} />
      {table.undo && (
        <button className="btn wide undo" disabled={busy} onClick={() => act('undo')}>
          Annulla: {table.undo}
        </button>
      )}
    </section>
  );
}

function Winners({ players, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="winners">
      {players.map((p) => (
        <label key={p.id}>
          <input type="checkbox" checked={value.includes(p.id)} onChange={() => toggle(p.id)} /> {p.name}
        </label>
      ))}
    </div>
  );
}

function PokerAward({ table, act, busy }) {
  const [winners, setWinners] = useState({});
  const { pots, players } = table;
  if (!pots) return <p className="hint">La mano si chiude quando tutti hanno visto o fatto fold.</p>;

  const name = (id) => players.find((p) => p.id === id).name;
  const ready = pots.every((pot, i) => pot.eligible.length === 1 || winners[i]?.length);
  return (
    <div className="award">
      <h3>Chi vince?</h3>
      {pots.map((pot, i) => (
        <fieldset key={i}>
          <legend>{i === 0 ? 'Piatto principale' : `Piatto secondario ${i}`}: {fmt(pot.amount)}</legend>
          {pot.eligible.length === 1
            ? <p className="hint">Va a {name(pot.eligible[0])}</p>
            : <Winners players={players.filter((p) => pot.eligible.includes(p.id))}
                value={winners[i] || []} onChange={(v) => setWinners({ ...winners, [i]: v })} />}
        </fieldset>
      ))}
      <p className="hint">In caso di parità scegli più nomi: il piatto si divide.</p>
      <button className="btn primary wide" disabled={busy || !ready}
        onClick={() => act('award', { winners: pots.map((_, i) => winners[i] || []) })}>
        Assegna e chiudi la mano
      </button>
    </div>
  );
}

function FreeAward({ table, act, busy }) {
  const [winners, setWinners] = useState([]);
  const [amount, setAmount] = useState('');
  if (!table.pot) return <p className="hint">Il piatto è vuoto.</p>;

  const submit = async (e) => {
    e.preventDefault();
    if (await act('award', { winners, amount: Number(amount) })) {
      setWinners([]);
      setAmount('');
    }
  };
  return (
    <form className="award" onSubmit={submit}>
      <h3>Assegna dal piatto</h3>
      <Winners players={table.players} value={winners} onChange={setWinners} />
      <div className="row">
        <input aria-label="Fiches da assegnare" placeholder="Fiches" type="number" inputMode="numeric" min={1} max={table.pot}
          required value={amount} onChange={(e) => setAmount(e.target.value)} />
        <button type="button" className="btn" onClick={() => setAmount(String(table.pot))}>Tutto</button>
      </div>
      <button className="btn primary wide" disabled={busy || !winners.length}>
        {winners.length > 1 ? 'Dividi tra i vincitori' : 'Assegna'}
      </button>
    </form>
  );
}

function Give({ table, act, busy }) {
  const [id, setId] = useState('');
  const [amount, setAmount] = useState(String(table.startChips));
  const submit = async (e) => {
    e.preventDefault();
    if (await act('give', { id, amount: Number(amount) })) setId('');
  };
  return (
    <details>
      <summary>Ricarica un giocatore</summary>
      <form onSubmit={submit}>
        <select aria-label="Giocatore" required value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Scegli il giocatore</option>
          {table.players.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmt(p.chips)})</option>)}
        </select>
        <div className="row">
          <input aria-label="Fiches da dare" type="number" inputMode="numeric" min={1} required value={amount}
            onChange={(e) => setAmount(e.target.value)} />
          <button className="btn" disabled={busy}>Ricarica</button>
        </div>
      </form>
    </details>
  );
}
