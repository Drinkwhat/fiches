# Fiches

*Poker chips on your phone, real cards on the table. A chip counter for home games: Texas Hold'em with blinds, side pots and undo, plus tombola and free play. React client, one AWS Lambda, one DynamoDB table. The interface is in Italian.*

<p>
  <img src="docs/partita.gif" height="380" alt="Dal telefono: si toccano le fiches per rilanciare e finiscono nel piatto">
  <img src="docs/schermo.png" height="380" alt="Lo schermo grande: cinque giocatori attorno al piatto con le loro puntate">
</p>

Conta le fiches dal telefono: le carte (o le cartelle) restano vere sul tavolo.

- **Tavoli separati**: chi crea il tavolo è il banco e invita gli altri con codice o QR.
- **Poker Texas Hold'em**: bui e dealer automatici, bui che raddoppiano ogni tot minuti (si sceglie creando il tavolo, scattano alla mano successiva), vedo, rilancio (minimo, metà piatto, piatto, massimo), fold, all-in, piatti secondari. I turni li gestite voi.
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

Servono la AWS CLI configurata e un bucket S3 a Milano per caricare il codice. L'indirizzo compare alla fine.

```bash
AWS_PROFILE=profilo BUCKET=nome-del-bucket npm run deploy
```

### Protezioni sulla spesa

- CloudFront usa il piano gratuito a costo fisso: nessun extra, nemmeno sotto attacco. Blocca gli IP oltre 10.000 richieste in 5 minuti.
- La Lambda risponde solo a CloudFront, con al massimo 5 esecuzioni insieme.
- Se le richieste superano 2.000 al minuto per 3 minuti, o 250.000 in un giorno, l'app si spegne da sola. Per riaccenderla:

```bash
AWS_PROFILE=profilo npm run riaccendi
```

## Struttura

- `server/game.js`: regole, funzioni pure senza rete né database
- `server/store.js`: salvataggio su DynamoDB, o in memoria in locale
- `server/index.js`: handler Lambda, API e file del client
- `client/`: interfaccia React
- `breaker/`: spegne l'app quando scattano gli allarmi sulla spesa
- `template.yaml`: Lambda, DynamoDB e interruttore automatico (Milano)
- `edge.yaml`: CloudFront, WAF e piano gratuito (us-east-1)

## Licenza

[MIT](LICENSE)
