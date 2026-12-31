export const fmt = (n) => n.toLocaleString('it-IT');

// I bui del tavolo e, se aumentano, da quando.
export function blinds({ sb, bb, blindsEvery, blindsAt }) {
  const now = `${fmt(sb)}/${fmt(bb)}`;
  if (!blindsEvery) return now;
  if (!blindsAt) return `${now}, raddoppiano ogni ${blindsEvery} min`;
  return `${now}, salgono alle ${new Date(blindsAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;
}

export const tags = (table, p) => [
  p.id === table.dealer && 'Dealer',
  table.hand?.sbId === p.id && 'Piccolo buio',
  table.hand?.bbId === p.id && 'Grande buio',
  p.folded && 'Fold',
  p.inHand && !p.folded && !p.chips && 'All-in',
  p.cards > 0 && `${p.cards} ${p.cards === 1 ? 'cartella' : 'cartelle'}`,
  p.board && 'Tabellone',
  p.away && 'In pausa',
  p.id === table.host && 'Banco',
].filter(Boolean);

const VALUES = [1, 5, 25, 100, 500, 1000];
const COLORS = ['white', 'red', 'green', 'black', 'purple', 'yellow'];
// Con tante fiches iniziali si aggiungono zeri, altrimenti servirebbero centinaia di gialle.
const scale = ({ startChips }) => 10 ** Math.max(0, Math.ceil(Math.log10(startChips / 20000)));

// Valori delle fiches del tavolo, dal più piccolo: da 4 a 5, a partire dalla giocata minima.
// Mai meno di 4: con i bui alti chi ha poche fiches deve comunque vederle.
export function chipValues(table) {
  const all = VALUES.map((v) => v * scale(table));
  const least = table.sb ?? table.cardPrice ?? table.startChips / 200;
  const first = Math.min(2, Math.max(0, all.findLastIndex((v) => v <= least)));
  return all.slice(first, first + 5);
}

export const chipColor = (value, table) => COLORS[VALUES.indexOf(value / scale(table))];

// Quante fiches per ogni valore, come nel vassoio di un giocatore: anche i tagli piccoli.
// `keep` = quante lasciarne di ogni taglio, dal più piccolo; con keep vuoto usa meno fiches possibile.
// Il resto sotto il taglio minimo non ha una fiche: lo dice la cifra scritta accanto.
export function toChips(amount, values, keep = [10, 6, 3, 3]) {
  const counts = values.map(() => 0);
  let rest = amount;
  for (let i = values.length - 1; i >= 0; i--) {
    const below = values.slice(0, i);
    const reserve = below.reduce((tot, v, j) => tot + v * (keep[j] ?? 0), 0);
    const fits = Math.floor((rest - (keep.length ? below.reduce((tot, v) => tot + v, 0) : 0)) / values[i]);
    counts[i] = Math.max(0, Math.floor((rest - reserve) / values[i]), Math.min(1, fits));
    rest -= counts[i] * values[i];
  }
  return { counts, rest };
}

export const short = (n) => (n >= 10000 ? `${fmt(n / 1000)}k` : fmt(n));
