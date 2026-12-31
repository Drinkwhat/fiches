const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/fiches.db');

class Database {
  constructor() {
    this.db = null;
  }

  init() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(DB_PATH, (err) => {
        if (err) {
          console.error('Errore apertura database:', err);
          reject(err);
        } else {
          console.log('✅ Database connesso');
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  createTables() {
    return new Promise((resolve, reject) => {
      this.db.serialize(() => {
        // Players table
        this.db.run(`
          CREATE TABLE IF NOT EXISTS players (
            playerId TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            chips INTEGER DEFAULT 0,
            total_bet INTEGER DEFAULT 0
          )
        `);
        // Migration: add total_bet if missing (for existing DBs)
        this.db.run(`ALTER TABLE players ADD COLUMN total_bet INTEGER DEFAULT 0`, () => {});

        // History table
        this.db.run(`
          CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL,
            playerId TEXT,
            playerName TEXT,
            amount INTEGER,
            timestamp TEXT NOT NULL,
            description TEXT
          )
        `);

        // Config table (for pot and other global state)
        this.db.run(`
          CREATE TABLE IF NOT EXISTS config (
            key TEXT PRIMARY KEY,
            value TEXT
          )
        `, (err) => {
          if (err) reject(err);
          else {
            // Initialize pot if not exists
            this.db.run(`
              INSERT OR IGNORE INTO config (key, value) VALUES ('pot', '0')
            `, (err) => {
              if (err) reject(err);
              else resolve();
            });
          }
        });
      });
    });
  }

  // Players
  getPlayers() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM players', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  getPlayer(playerId) {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT * FROM players WHERE playerId = ?', [playerId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  addPlayer(playerId, name, chips) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO players (playerId, name, chips) VALUES (?, ?, ?)',
        [playerId, name, chips],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  updatePlayerChips(playerId, chips) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE players SET chips = ? WHERE playerId = ?',
        [chips, playerId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  resetAllBets() {
    return new Promise((resolve, reject) => {
      this.db.run('UPDATE players SET total_bet = 0', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  incrementPlayerBet(playerId, amount) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE players SET total_bet = total_bet + ? WHERE playerId = ?',
        [amount, playerId],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  removePlayer(playerId) {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM players WHERE playerId = ?', [playerId], (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  clearPlayers() {
    return new Promise((resolve, reject) => {
      this.db.run('DELETE FROM players', (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  // Pot
  getPot() {
    return new Promise((resolve, reject) => {
      this.db.get('SELECT value FROM config WHERE key = ?', ['pot'], (err, row) => {
        if (err) reject(err);
        else resolve(row ? Number(row.value) : 0);
      });
    });
  }

  setPot(value) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'UPDATE config SET value = ? WHERE key = ?',
        [String(value), 'pot'],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  // History
  getHistory() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM history ORDER BY id ASC', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  addHistory(type, playerId, playerName, amount, description) {
    return new Promise((resolve, reject) => {
      this.db.run(
        'INSERT INTO history (type, playerId, playerName, amount, timestamp, description) VALUES (?, ?, ?, ?, ?, ?)',
        [type, playerId, playerName, amount, new Date().toISOString(), description],
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

module.exports = new Database();
