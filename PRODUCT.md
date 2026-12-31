# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Gruppi di amici che giocano a poker dal vivo, di sera, attorno a un tavolo in casa. Quando due esigenze si scontrano, vince questa serata. L'app serve anche a famiglie che giocano a tombola e ad altri giochi.

Ogni persona usa il proprio telefono. Chi crea il tavolo fa il banco e di solito gioca anche. Un computer o una TV può mostrare tutto il tavolo.

## Product Purpose
Conta le fiches al posto di quelle fisiche: le carte, o le cartelle, restano vere sul tavolo. Funziona se nessuno deve fare conti a mano e se guardare il telefono non interrompe la serata.

## Positioning
Sostituisce solo le fiches, non il gioco: niente carte virtuali e niente turni imposti.

## Operating Context
- Si gioca di persona. I turni li gestiscono i giocatori, non l'app.
- Si entra con codice o QR, senza account.
- Lo stato si aggiorna ogni 2 secondi.
- Il server non sa se la mano è al flop, al turn o al river: puntate pari non significa mano finita.

## Capabilities and Constraints
- Poker Texas Hold'em: bui e dealer automatici, aumento dei bui a tempo, vedo, rilancio, fold, all-in, piatti secondari.
- Tombola: cartelle e tabellone; il banco assegna i premi.
- Libero: puntate a piacere; il banco assegna il piatto.
- Il banco ricarica i giocatori e annulla le ultime 10 mosse.
- Fino a 30 giocatori; nomi fino a 20 caratteri; importi fino a 1 miliardo.
- Il server serve solo file di testo (HTML, JS, CSS, JSON, SVG): niente font o immagini binarie come file separati.
- Interfaccia in italiano. Termini: piatto, buio, banco, vedo, rilancio, fold, check, all-in.

## Product Principles
- L'importo esatto è sempre scritto in cifre.
- I comandi della mossa sono raggiungibili senza scorrere.
- I comandi del banco compaiono quando servono.
- Le animazioni non bloccano mai una mossa.

## Accessibility & Inclusion
- WCAG 2.1 AA: contrasto, aree di tocco di almeno 44 px, uso da tastiera e con lettore di schermo.
- Con «riduci movimento» attivo cambiano solo le cifre.
