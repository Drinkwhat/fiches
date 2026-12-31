import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './AdminDashboard.css';

function AdminDashboard() {
  const [adminToken, setAdminToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [players, setPlayers] = useState([]);
  const [pot, setPot] = useState(0);
  const [history, setHistory] = useState([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState(null);
  const [returnAmount, setReturnAmount] = useState(1);
  const [givePlayerId, setGivePlayerId] = useState(null);
  const [giveAmount, setGiveAmount] = useState(1);

  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(() => {
      fetchData();
    }, 2000);
    return () => clearInterval(id);
  }, [isAuthenticated]);

  const fetchData = async () => {
    try {
      const [pRes, playersRes, historyRes] = await Promise.all([
        axios.get('/api/pot'),
        axios.get('/api/session/players'),
        axios.get('/api/history'),
      ]);
      setPot(pRes.data.pot || 0);
      setPlayers(playersRes.data.players || []);
      setHistory(historyRes.data.history || []);
    } catch (e) {
      // ignore
    }
  };

  const handleLogin = () => {
    if (!adminToken.trim()) {
      alert('Inserisci il PIN admin');
      return;
    }
    setIsAuthenticated(true);
    fetchData();
  };

  const returnChips = async () => {
    if (!selectedPlayerId) {
      alert('Seleziona un giocatore');
      return;
    }
    try {
      await axios.post('/api/admin/return', {
        playerId: selectedPlayerId,
        amount: returnAmount,
        token: adminToken,
      });
      fetchData();
      setReturnAmount(1);
      setSelectedPlayerId(null);
    } catch (e) {
      alert('Errore nella restituzione');
    }
  };

  const giveChips = async () => {
    if (!givePlayerId) {
      alert('Seleziona un giocatore');
      return;
    }
    try {
      await axios.post('/api/chips/give', {
        playerId: givePlayerId,
        amount: giveAmount,
        token: adminToken,
      });
      fetchData();
      setGiveAmount(1);
      setGivePlayerId(null);
    } catch (e) {
      alert('Errore nella assegnazione');
    }
  };

  const resetPot = async () => {
    if (window.confirm('Resettare il piatto? Non ci sarà modo di recuperare i chips.')) {
      try {
        await axios.post('/api/admin/pot/reset', { token: adminToken });
        fetchData();
      } catch (e) {
        alert('Errore');
      }
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="admin-login">
        <div className="admin-login-card">
          <h2>🎲 Admin Dashboard</h2>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            placeholder="Inserisci PIN admin"
            value={adminToken}
            onChange={(e) => setAdminToken(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
            className="admin-input"
            autoFocus
          />
          <button onClick={handleLogin} className="btn btn-primary">
            Accedi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <header className="admin-header">
        <h1>🎲 Admin Dashboard</h1>
        <button onClick={() => setIsAuthenticated(false)} className="btn btn-logout">
          Logout
        </button>
      </header>

      <div className="admin-container">
        {/* Pot Status */}
        <div className="admin-card pot-card">
          <h2>💰 Piatto: {pot}</h2>
          <button onClick={resetPot} className="btn btn-danger">
            Resetta Piatto
          </button>
        </div>

        {/* Return Chips */}
        <div className="admin-card">
          <h3>Restituisci Chips</h3>
          <div className="admin-form">
            <select
              value={selectedPlayerId || ''}
              onChange={(e) => setSelectedPlayerId(e.target.value || null)}
              className="admin-select"
            >
              <option value="">-- Seleziona giocatore --</option>
              {players.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.name} ({p.chips})
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              min="1"
              value={returnAmount}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                setReturnAmount(val);
              }}
              className="admin-input"
            />
            <button onClick={returnChips} className="btn btn-add">
              Restituisci
            </button>
          </div>
        </div>

        {/* Give Chips */}
        <div className="admin-card">
          <h3>Assegna Chips</h3>
          <div className="admin-form">
            <select
              value={givePlayerId || ''}
              onChange={(e) => setGivePlayerId(e.target.value || null)}
              className="admin-select"
            >
              <option value="">-- Seleziona giocatore --</option>
              {players.map((p) => (
                <option key={p.playerId} value={p.playerId}>
                  {p.name} ({p.chips})
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              min="1"
              value={giveAmount}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                setGiveAmount(val);
              }}
              className="admin-input"
            />
            <button onClick={giveChips} className="btn btn-add">
              Assegna
            </button>
          </div>
        </div>

        {/* Players List */}
        <div className="admin-card">
          <h3>Giocatori ({players.length})</h3>
          <div className="players-grid">
            {players.map((p) => (
              <div key={p.playerId} className="player-tile">
                <div className="player-name">{p.name}</div>
                <div className="player-chips">{p.chips} 🎟️</div>
              </div>
            ))}
          </div>
        </div>

        {/* History */}
        <div className="admin-card">
          <h3>📋 Cronologia Operazioni</h3>
          <div className="history-list">
            {history.length === 0 ? (
              <p className="empty-message">Nessuna operazione ancora</p>
            ) : (
              history
                .slice()
                .reverse()
                .slice(0, 20)
                .map((entry, idx) => (
                  <div key={idx} className="history-entry">
                    <span className="history-time">
                      {new Date(entry.timestamp).toLocaleTimeString('it-IT')}
                    </span>
                    <span className="history-description">{entry.description}</span>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
