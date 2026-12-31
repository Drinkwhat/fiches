---
version: 1
slug: "client-src-table-js"
primary_target: "client/src/Table.js"
related_targets: []
---

## Scope
Telefono del giocatore di poker (Operate). Prima schermata del nuovo look; banco, schermo TV, ingresso, tombola e libero seguono dopo l'approvazione. Regole e server invariati.

## Direction contract

THESIS: le tue fiches sono il comando. Le pile che possiedi si toccano per rilanciare; rifiuta la schermata di riquadri bianchi con cursore.

OWN-WORLD: fondo antracite neutro a mezza luce, fiches di ceramica viste di tre quarti con tacche sul bordo, un colore per valore (1 bianca, 5 rossa, 25 verde, 100 nera, 500 viola, 1000 gialla). Cifre in Clarendon, come la stampa a caldo sulle fiches. Avorio per Vedo, blu per Rilancio: il blu non è un valore.

STORY: vedo quanto ho, quanto c'è nel piatto e quanto manca per vedere; tocco le fiches e rilancio.

FIRST VIEWPORT: in alto Esci e codice; piatto con le sue pile; nome e totale in cifre grandi; fila delle mie pile a tutta larghezza; in basso barra con importo, scorciatoie e Fold, Vedo, Rilancio, visibili a 390x664 senza scorrere.

FORM: app di gioco standard; la firma è la pila del rilancio che cresce a ogni tocco. Movimento solo quando si punta e quando si vince.
seed: none (pinned)
Parole che la fissano: «Le fiches vere»: fiches di ceramica con i bordi a tacche e un colore per ogni valore, in pile, su sfondo scuro e neutro. «Tocchi le fiches»: ogni tocco aggiunge il suo valore al rilancio. «Solo nei momenti chiave».

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
Stile da approvare su questa schermata prima di estenderlo.
