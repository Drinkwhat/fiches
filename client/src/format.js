export const fmt = (n) => n.toLocaleString('it-IT');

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
