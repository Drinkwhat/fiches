# Fiches

Conta le fiches dal telefono: le carte (o le cartelle) restano vere sul tavolo.

- **Tavoli separati**: chi crea il tavolo è il banco e invita gli altri con codice o QR.
- **Poker Texas Hold'em**: bui e dealer automatici, vedo, rilancio (minimo, metà piatto, piatto, massimo), fold, all-in, piatti secondari. I turni li gestite voi.
- **Schermo grande**: da computer o TV, "Schermo" e il codice mostrano tutto il tavolo senza occupare un posto. Il telefono mostra invece la situazione del singolo giocatore; chi gioca da computer vede entrambe.
- **Tombola**: chi crea il tavolo decide il prezzo della cartella; il tabellone costa come 6 cartelle. Il banco assegna i premi dal piatto e, quando è vuoto, si ricomprano le cartelle.
- **Libero**: si punta quando si vuole e il banco assegna il piatto, anche a pezzi.
- Il banco ricarica le fiches e può annullare le ultime 10 mosse.
- Chi cambia telefono riscrive il suo nome e chiede di rientrare: conferma il banco o, se è il banco a rientrare, un altro giocatore.
- I tavoli si cancellano da soli 30 giorni dopo l'ultima mossa.

## In locale

Serve Node.js 22 o superiore. I tavoli stanno in memoria: si perdono riavviando il server.

```bash
npm --prefix client install
npm run build
npm start          # stampa gli indirizzi da aprire
npm test
```

Per giocare con i telefoni sulla stessa rete Wi-Fi, apri anche sul computer l'indirizzo "Dai telefoni": il QR usa l'indirizzo della pagina e con `localhost` non funzionerebbe.

Per lavorare sull'interfaccia: `npm run dev` e, in un altro terminale, `npm --prefix client start` (http://localhost:3000).

## Pubblicazione su AWS

Servono la AWS CLI configurata e un bucket S3 per caricare il codice. L'indirizzo compare alla fine.

```bash
BUCKET=nome-del-bucket ALERT_EMAIL=tu@esempio.it npm run deploy
```

`ALERT_EMAIL` è facoltativa: avvisa quando la spesa mensile dell'account supera 2,50 dollari.

## Struttura

- `server/game.js`: regole, funzioni pure senza rete né database
- `server/store.js`: salvataggio su DynamoDB, o in memoria in locale
- `server/index.js`: handler Lambda, API e file del client
- `client/`: interfaccia React
- `template.yaml`: risorse AWS
