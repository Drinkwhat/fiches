# Gestione Chips (Fiches) 🎟️

Applicazione web per gestire le chips (fiches) dei giocatori durante la Tombola di Natale con database SQLite persistente.

## Caratteristiche

✅ Join dei giocatori in sessione  
✅ Ogni giocatore parte con lo stesso numero di chips (configurabile)  
✅ I giocatori possono solo mettere chips sul piatto  
✅ Solo l'admin (server) può restituire chips ai giocatori  
✅ **Database SQLite persistente** - i dati non si perdono al riavvio  
✅ **Cronologia operazioni** - traccia tutte le transazioni  
✅ Lista giocatori con saldo chips  
✅ Controlli rapidi con input personalizzabile  
✅ Interfaccia responsive per telefoni  
✅ Dashboard admin con PIN  
✅ Design natalizio  
✅ Semplice e veloce  

## Installazione

### Prerequisiti
- Node.js >= 16
- npm

### Setup Locale

```bash
# Installa dipendenze server
npm install

# Installa dipendenze client
cd client
npm install
cd ..
```

### Avvia in Development

```bash
# Terminal 1 - Server
npm run dev

# Terminal 2 - Client
cd client && npm start
```

L'app sarà disponibile su `http://localhost:3000`

## Con Docker

```bash
# Build e avvia
docker-compose up --build

# Visita http://localhost:3000
```

## Come Usare

1. **Inserisci il tuo nome** e clicca "Inizia"
2. **Metti chips sul piatto** - Usa i pulsanti per togliere chips dal tuo saldo
3. **Restituzioni** - Solo l'admin può restituire chips ai giocatori

## API Endpoints

- `POST /api/session/join` - Crea un giocatore e ritorna `playerId` + `chips`
- `GET /api/session/players` - Lista giocatori (nome, chips)
- `POST /api/session/leave` - Rimuovi giocatore dalla sessione
- `POST /api/chips/give` - Aggiungi chips (`playerId`, `amount`) [ADMIN]
- `POST /api/chips/take` - Togli chips (`playerId`, `amount`), aggiunge al piatto
- `POST /api/chips/set` - Imposta chips (`playerId`, `chips`) [ADMIN]
- `GET /api/pot` - Stato del piatto
- `POST /api/admin/return` - Restituisci chips dal piatto al giocatore [ADMIN]
- `POST /api/admin/pot/reset` - Resetta piatto [ADMIN]
- `GET /api/history` - Cronologia di tutte le operazioni

## Struttura Progetto

```
fiches/
├── server/
│   ├── index.js           # Server Express (API endpoints)
│   └── database.js        # Database SQLite wrapper
├── data/
│   └── fiches.db          # Database SQLite (creato automaticamente)
├── client/
│   ├── src/
│   │   ├── App.js         # Interfaccia giocatore
│   │   ├── AdminDashboard.js  # Dashboard admin
│   │   ├── App.css        # Stili player
│   │   ├── AdminDashboard.css # Stili admin
│   │   └── index.js       # Entry point
│   └── package.json
├── Dockerfile
├── docker-compose.yml
├── package.json
└── README.md
```

## Database

L'app usa **SQLite** per persistenza dei dati:
- **players**: playerId, name, chips
- **history**: cronologia di tutte le operazioni (join, give, take, return, reset)
- **config**: configurazione globale (piatto, etc.)

Il database è salvato in `data/fiches.db` e viene creato automaticamente al primo avvio.

In Docker, i dati sono persistenti grazie al volume `fiches-data`.

## Note

- Imposta chips iniziali con `INITIAL_CHIPS` nel file `.env` (default 0)
- Imposta il token admin con `ADMIN_TOKEN` nel file `.env` per proteggere le operazioni admin
- Il database SQLite mantiene tutti i dati anche dopo riavvio del server
- Semplice, veloce, pensato per telefoni

## License

MIT
