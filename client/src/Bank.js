import React, { useState } from 'react';
import { fmt } from './format';

// Banker's sheet: things needed now and then. "Nuova mano" and "Chi vince?" are among the table controls.
export default function Bank({ table, act, busy }) {
  return (
    <>
      {table.mode !== 'poker' && <FreeAward table={table} act={act} busy={busy} />}
      <Give table={table} act={act} busy={busy} />
      {table.undo && (
        <button className="btn wide" disabled={busy} onClick={() => act('undo')}>Annulla: {table.undo}</button>
      )}
    </>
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

// `onBack` is missing when no more bets are possible: all that is left is to say who wins.
export function PokerAward({ table, act, busy, onBack }) {
  const [winners, setWinners] = useState({});
  const { pots, players } = table;
  const name = (id) => players.find((p) => p.id === id).name;
  const ready = pots.every((pot, i) => pot.eligible.length === 1 || winners[i]?.length);
  const contested = pots.some((pot) => pot.eligible.length > 1);
  return (
    <div className="dock">
      <div className="award">
        <h2>{contested ? 'Chi vince?' : 'Fine della mano'}</h2>
        {pots.map((pot, i) => (
          <fieldset key={i}>
            <legend>{i === 0 ? 'Piatto principale' : `Piatto secondario ${i}`}: {fmt(pot.amount)}</legend>
            {pot.eligible.length === 1
              ? <p>Va a <b>{name(pot.eligible[0])}</b></p>
              : <Winners players={players.filter((p) => pot.eligible.includes(p.id))}
                  value={winners[i] || []} onChange={(v) => setWinners({ ...winners, [i]: v })} />}
          </fieldset>
        ))}
        {contested && <p className="hint">Parità? Scegli più nomi: si divide.</p>}
      </div>
      <div className="actions">
        {onBack && <button className="btn" onClick={onBack}>Torna alle puntate</button>}
        <button className="btn primary" disabled={busy || !ready}
          onClick={() => act('award', { winners: pots.map((_, i) => winners[i] || []) })}>
          Assegna e chiudi
        </button>
      </div>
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
    <form onSubmit={submit}>
      <h3>Assegna dal piatto ({fmt(table.pot)})</h3>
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
    <form onSubmit={submit}>
      <h3>Ricarica un giocatore</h3>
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
  );
}
