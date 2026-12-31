const express = require('express');
const path = require('path');
require('dotenv').config();
const db = require('./database');

const app = express();
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client/build')));

function createId() {
  return Math.random().toString(36).slice(2, 10);
}

// Health
app.get('/api/health', async (req, res) => {
  try {
    const players = await db.getPlayers();
    const pot = await db.getPot();
    res.json({ status: 'OK', players: players.length, pot });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Session: join -> create player and assign initial chips
app.post('/api/session/join', async (req, res) => {
  const { name } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({ error: 'Nome giocatore mancante' });
  }

  try {
    const playerId = createId();
    const initialChips = Number(process.env.INITIAL_CHIPS || 0);

    await db.addPlayer(playerId, name.trim(), Math.max(0, initialChips));
    await db.addHistory('join', playerId, name.trim(), initialChips, `${name} si è unito con ${initialChips} fiches`);

    res.json({ playerId, chips: Math.max(0, initialChips) });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Chips: give chips to player (ADMIN ONLY)
app.post('/api/chips/give', async (req, res) => {
  const { playerId, amount, token } = req.body || {};
  if (ADMIN_TOKEN && token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const player = await db.getPlayer(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Giocatore non trovato' });
    }

    const inc = Number(amount || 0);
    if (!Number.isFinite(inc) || inc <= 0) {
      return res.status(400).json({ error: 'Quantità non valida' });
    }

    const newChips = player.chips + inc;
    await db.updatePlayerChips(playerId, newChips);
    await db.addHistory('give', playerId, player.name, inc, `Admin ha dato ${inc} fiches a ${player.name}`);

    res.json({ playerId, chips: newChips });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Chips: take chips from player (placing on pot)
app.post('/api/chips/take', async (req, res) => {
  const { playerId, amount } = req.body || {};

  try {
    const player = await db.getPlayer(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Giocatore non trovato' });
    }

    const dec = Number(amount || 0);
    if (!Number.isFinite(dec) || dec <= 0) {
      return res.status(400).json({ error: 'Quantità non valida' });
    }

    const actualDec = Math.min(player.chips, dec);
    const newChips = player.chips - actualDec;
    const pot = await db.getPot();
    const newPot = pot + actualDec;

    await db.updatePlayerChips(playerId, newChips);
    await db.incrementPlayerBet(playerId, actualDec);
    await db.setPot(newPot);
    await db.addHistory('placed', playerId, player.name, actualDec, `${player.name} ha piazzato ${actualDec} fiches`);

    res.json({ playerId, chips: newChips, pot: newPot });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Chips: set exact chips (ADMIN ONLY)
app.post('/api/chips/set', async (req, res) => {
  const { playerId, chips, token } = req.body || {};
  if (ADMIN_TOKEN && token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const player = await db.getPlayer(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Giocatore non trovato' });
    }

    const val = Number(chips);
    if (!Number.isFinite(val) || val < 0) {
      return res.status(400).json({ error: 'Valore chips non valido' });
    }

    await db.updatePlayerChips(playerId, val);
    res.json({ playerId, chips: val });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Session: list players (name + fiches count)
app.get('/api/session/players', async (req, res) => {
  try {
    const players = await db.getPlayers();
    res.json({ players });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Pot status
app.get('/api/pot', async (req, res) => {
  try {
    const pot = await db.getPot();
    res.json({ pot });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Admin: return chips from pot to player
app.post('/api/admin/return', async (req, res) => {
  const { playerId, amount, token } = req.body || {};
  if (ADMIN_TOKEN && token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    const player = await db.getPlayer(playerId);
    if (!player) {
      return res.status(404).json({ error: 'Giocatore non trovato' });
    }

    const val = Number(amount || 0);
    if (!Number.isFinite(val) || val <= 0) {
      return res.status(400).json({ error: 'Quantità non valida' });
    }

    const pot = await db.getPot();
    const actual = Math.min(pot, val);
    const newPot = pot - actual;
    const newChips = player.chips + actual;

    await db.setPot(newPot);
    await db.updatePlayerChips(playerId, newChips);
    await db.addHistory('returned', playerId, player.name, actual, `Admin ha restituito ${actual} fiches a ${player.name}`);

    res.json({ playerId, chips: newChips, pot: newPot });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Admin: reset pot
app.post('/api/admin/pot/reset', async (req, res) => {
  const { token } = req.body || {};
  if (ADMIN_TOKEN && token !== ADMIN_TOKEN) {
    return res.status(403).json({ error: 'Not authorized' });
  }

  try {
    await db.setPot(0);
    await db.resetAllBets();
    await db.addHistory('reset', '', '', 0, 'Admin ha resettato il piatto');
    res.json({ pot: 0 });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Get history
app.get('/api/history', async (req, res) => {
  try {
    const history = await db.getHistory();
    res.json({ history });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Session: leave -> remove player
app.post('/api/session/leave', async (req, res) => {
  const { playerId } = req.body || {};
  try {
    const player = await db.getPlayer(playerId);
    if (player) {
      await db.removePlayer(playerId);
      return res.json({ status: 'ok' });
    }
    res.status(404).json({ error: 'Giocatore non trovato' });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Admin: reset session
app.post('/api/session/reset', async (req, res) => {
  try {
    await db.clearPlayers();
    res.json({ status: 'reset' });
  } catch (e) {
    res.status(500).json({ error: 'Database error' });
  }
});

// Serve React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/build/index.html'));
});

// Initialize database and start server
const PORT = process.env.PORT || 3000;

db.init()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`🎟️  Server Fiches in ascolto su porta ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ Errore inizializzazione database:', err);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Chiusura server...');
  await db.close();
  process.exit(0);
});
