import React, { useEffect, useRef } from 'react';
import { chipColor, chipValues, short, toChips } from './format';

// Fiche vista di tre quarti: faccia ellittica e bordo con le tacche.
const RX = 28;
const RY = 17;
const EDGE = 7;
const CX = RX + 2;
const at = (deg, r, y) => {
  const a = (deg * Math.PI) / 180;
  return `${(CX + RX * r * Math.cos(a)).toFixed(1)},${(y + RY * r * Math.sin(a)).toFixed(1)}`;
};
const SPOTS = [0, 60, 120, 180, 240, 300];

function Disc({ y, color, turn, top, label }) {
  return (
    <g className={`disc ${color}`}>
      <path className="edge" d={`M2,${y} L2,${y + EDGE} A${RX},${RY} 0 0 0 ${2 * RX + 2},${y + EDGE} L${2 * RX + 2},${y} A${RX},${RY} 0 0 1 2,${y} Z`} />
      {SPOTS.map((s) => s + turn).filter((s) => s > 12 && s < 168).map((s) => (
        <path key={s} className="spot" d={`M${at(s - 10, 1, y)} L${at(s, 1, y)} L${at(s + 10, 1, y)} L${at(s + 10, 1, y + EDGE)} L${at(s, 1, y + EDGE)} L${at(s - 10, 1, y + EDGE)} Z`} />
      ))}
      {top && (
        <>
          <ellipse className="face" cx={CX} cy={y} rx={RX} ry={RY} />
          {SPOTS.map((s) => s + turn).map((s) => (
            <path key={s} className="spot" d={`M${at(s - 10, 1, y)} L${at(s, 1, y)} L${at(s + 10, 1, y)} L${at(s + 10, .76, y)} L${at(s - 10, .76, y)} Z`} />
          ))}
          <ellipse className="inlay" cx={CX} cy={y} rx={RX * .68} ry={RY * .68} />
          {label && (
            <text transform={`translate(${CX} ${y}) scale(1 .8)`} textAnchor="middle" dy=".35em" fontSize={label.length > 3 ? 13 : 18}>{label}</text>
          )}
        </>
      )}
    </g>
  );
}

// Una pila. `discs` sono i colori dal basso; oltre `max` non cresce più, la cifra resta scritta altrove.
export function Pile({ discs, label, max = 10 }) {
  const shown = discs.slice(-max);
  const height = 2 * RY + EDGE * shown.length + 4;
  return (
    <svg className="pile" viewBox={`0 0 ${2 * RX + 4} ${height}`} style={{ '--h': height }} aria-hidden="true">
      {shown.map((color, i) => (
        <Disc key={i} color={color} y={height - 2 - RY - EDGE * (i + 1)} turn={(i * 23) % 60} top={i === shown.length - 1} label={label} />
      ))}
    </svg>
  );
}

// Un importo in pile, una per valore: con meno fiches possibile, o con `keep` come nel vassoio.
export function Piles({ amount, table, keep = [] }) {
  const values = chipValues(table);
  const { counts } = toChips(amount, values, keep);
  return (
    <span className="piles">
      {values.map((v, i) => counts[i] > 0 && <Pile key={v} discs={Array(counts[i]).fill(chipColor(v, table))} max={6} />).reverse()}
    </span>
  );
}

// Un importo in una pila sola, i tagli grandi sotto.
export function MixedPile({ amount, table }) {
  const values = chipValues(table);
  const { counts } = toChips(amount, values, []);
  const discs = values.flatMap((v, i) => Array(Math.min(counts[i], 10)).fill(chipColor(v, table)).map((c) => [v, c]))
    .sort((a, b) => b[0] - a[0]).map(([, c]) => c);
  return <Pile discs={discs} max={5} />;
}

// Le pile del giocatore. Con `onTap` ogni pila è un tasto che aggiunge il suo valore.
export function Tray({ amount, table, room, onTap }) {
  const values = chipValues(table);
  const { counts } = toChips(amount, values);
  return (
    <div className="tray" role={onTap && 'group'} aria-label={onTap && 'Tocca le fiches per puntare'}>
      {values.map((v, i) => {
        const pile = <Pile discs={Array(counts[i]).fill(chipColor(v, table))} label={short(v)} />;
        if (!onTap) return counts[i] > 0 && <span key={v}>{pile}</span>;
        return counts[i] > 0 && (
          <button key={v} type="button" aria-label={`Aggiungi ${v}`} disabled={v > room} onClick={() => onTap(v)}>{pile}</button>
        );
      })}
    </div>
  );
}

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

// Le uniche animazioni: fiches verso il piatto quando si punta, verso chi vince.
// Un livello a parte che non riceve tocchi, così non blocca mai una mossa.
export function Flight({ table, me, pot, mine }) {
  const layer = useRef(null);
  const last = useRef(null);

  useEffect(() => {
    const prev = last.current;
    last.current = { pot: table.pot, bet: me.bet, chips: me.chips };
    if (!prev || !pot.current || !mine.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!pot.current.offsetParent) return; // da computer il piatto è nel quadro generale
    if (table.log[0]?.text.startsWith('Annullato')) return;

    const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const potAt = center(pot.current);
    const others = [potAt[0], -60]; // gli altri giocatori stanno oltre il bordo alto del telefono
    let from;
    let to;
    if (table.pot > prev.pot) [from, to] = [me.bet > prev.bet ? center(mine.current) : others, potAt];
    else if (table.pot < prev.pot) [from, to] = [potAt, me.chips > prev.chips ? center(mine.current) : others];
    else return;

    const pos = ([x, y]) => `translate(${x - 20}px, ${y - 16}px)`;
    [...layer.current.children].forEach((el, i) => el.animate(
      [{ transform: pos(from), visibility: 'visible', opacity: 1 }, { opacity: 1, offset: .8 }, { transform: pos(to), visibility: 'visible', opacity: 0 }],
      { duration: 380, delay: i * 50, easing: EASE },
    ));
    // Conta solo la versione: il polling restituisce un oggetto nuovo anche se non è cambiato niente.
  }, [table.version]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flight" ref={layer} aria-hidden="true">
      {['red', 'green', 'black'].map((c) => <span key={c}><Pile discs={[c]} /></span>)}
    </div>
  );
}
