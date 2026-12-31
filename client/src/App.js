import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';
import AdminDashboard from './AdminDashboard';

function App() {
  const [playerName, setPlayerName] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [playerId, setPlayerId] = useState(null);
  const [chips, setChips] = useState(0);
  const [playersCount, setPlayersCount] = useState(0);
  const [players, setPlayers] = useState([]);
  const [pot, setPot] = useState(0);
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [betAmount, setBetAmount] = useState(1);

  useEffect(() => {
    const savedId = window.localStorage.getItem('playerId');
    const savedName = window.localStorage.getItem('playerName');
    if (savedId && savedName) {
      setPlayerId(savedId);
      setPlayerName(savedName);
      setIsJoined(true);
      // We don't restore fiches across refresh (server holds them)
      fetchPlayers();
    }
  }, []);

  // Auto-refresh players list while joined
  useEffect(() => {
    if (!isJoined) return;
    const id = setInterval(() => {
      fetchPlayers();
      fetchPot();
    }, 4000);
    return () => clearInterval(id);
  }, [isJoined]);

  const fetchPlayers = async () => {
    try {
      const res = await axios.get('/api/session/players');
      setPlayers(res.data.players || []);
      setPlayersCount(res.data.players?.length || 0);
      // Update own chips from server data
      if (playerId) {
        const me = res.data.players?.find(p => p.playerId === playerId);
        if (me) setChips(me.chips);
      }
    } catch (e) {
      // ignore
    }
  };

  const fetchPot = async () => {
    try {
      const res = await axios.get('/api/pot');
      setPot(res.data.pot || 0);
    } catch (e) {
      // ignore
    }
  };

  const handleJoinGame = async () => {
    if (!playerName.trim()) return;
    try {
      const res = await axios.post('/api/session/join', { name: playerName.trim() });
      setPlayerId(res.data.playerId);
      window.localStorage.setItem('playerId', res.data.playerId);
      window.localStorage.setItem('playerName', playerName.trim());
      setChips(res.data.chips || 0);
      setIsJoined(true);
      fetchPlayers();
      fetchPot();
    } catch (e) {
      console.error('Join error', e);
      alert('Errore nel join. Riprova.');
    }
  };

  const takeChips = async (targetPlayerId, amount) => {
    try {
      await axios.post('/api/chips/take', { playerId: targetPlayerId, amount });
      if (targetPlayerId === playerId) setChips((c) => Math.max(0, c - amount));
      fetchPlayers();
      fetchPot();
    } catch (e) { /* ignore */ }
  };

  // Place chips on the pot with current betAmount
  const handlePlaceOnPot = () => {
    if (!isJoined || !playerId) return;
    if (betAmount <= 0) {
      alert('Inserisci un importo valido');
      return;
    }
    if (betAmount > chips) {
      alert('Non hai abbastanza chips!');
      return;
    }
    const label = betAmount === 1 ? '1 chip' : `${betAmount} chips`;
    const ok = window.confirm(`Confermi di mettere ${label} sul piatto?`);
    if (ok) {
      takeChips(playerId, betAmount);
      setBetAmount(1); // reset to 1 after placing
    }
  };

  // Removed legacy cartella/marked numbers handlers

  const leaveSession = async () => {
    try {
      if (playerId) await axios.post('/api/session/leave', { playerId });
    } catch (e) {
      // ignore
    }
    window.localStorage.removeItem('playerId');
    window.localStorage.removeItem('playerName');
    setIsJoined(false);
    setPlayerId(null);
    setChips(0);
    fetchPlayers();
    fetchPot();
  };

  // Admin mode toggle
  if (isAdminMode) {
    return (
      <>
        <AdminDashboard />
        <div style={{ position: 'fixed', top: 10, left: 10, zIndex: 999 }}>
          <button
            onClick={() => setIsAdminMode(false)}
            style={{
              padding: '10px 15px',
              background: '#333',
              color: '#fff',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '0.9rem',
            }}
          >
            ← Back
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>🎟️ Gestione Chips (Fiches)</h1>
        <p style={{color:'#fff'}}>Giocatori in sessione: {playersCount} · Piatto: {pot}</p>
        <button
          onClick={() => setIsAdminMode(true)}
          className="admin-fab"
          style={{
            padding: '12px 20px',
            background: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '0.95rem',
            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
          }}
          title="Admin Dashboard"
        >
          🎲 Admin
        </button>
      </header>

      {!isJoined ? (
        <div className="join-screen">
          <div className="join-card">
            <h2>Chi sei?</h2>
            <input
              type="text"
              placeholder="Inserisci il tuo nome"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
              className="name-input"
              autoFocus
            />
            <button onClick={handleJoinGame} className="btn btn-primary">
              Inizia
            </button>
          </div>
        </div>
      ) : (
        <div className="game-container">
          <div className="player-header">
            <h2>Ciao, {playerName}! 👋</h2>
            <button onClick={leaveSession} className="btn btn-logout">
              Esci
            </button>
          </div>

          <div className="cartellas-section">
            <div className="section-header">
              <h3>Le Tue Chips: {chips}</h3>
              <div style={{display: 'flex', gap: '10px', alignItems: 'center'}}>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  min="0"
                  max={chips}
                  value={betAmount}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    setBetAmount(val);
                  }}
                  style={{
                    width: '80px',
                    padding: '10px',
                    fontSize: '1rem',
                    borderRadius: '5px',
                    border: '2px solid #c41e3a'
                  }}
                />
                <button onClick={handlePlaceOnPot} className="btn btn-logout">
                  Metti sul Piatto
                </button>
              </div>
            </div>

            <div style={{marginTop: 20}}>
              <h3>Giocatori</h3>
              {players.length === 0 ? (
                <p className="empty-message">Nessun giocatore ancora.</p>
              ) : (
                <div className="cartellas-list">
                  {players.map((p) => (
                    <div key={p.playerId} className="cartella-card">
                      <div className="cartella-header">
                        <span className="cartella-number">{p.name}</span>
                        {p.playerId === playerId && <span style={{fontSize:'0.8rem', color:'#c41e3a'}}>Tu</span>}
                      </div>
                      <div style={{marginTop: 6, fontSize: '1.1rem', fontWeight: 'bold', color: '#2e7d32'}}>
                        🎟️ {p.chips} chips
                      </div>
                      <div style={{marginTop: 2, fontSize: '0.9rem', color: '#888'}}>
                        Puntate sul piatto: {p.total_bet || 0}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {/* Sticky mobile actions */}
          <div className="mobile-actions" aria-label="Azioni rapide chips">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              min="0"
              max={chips}
              value={betAmount}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                setBetAmount(val);
              }}
              style={{
                flex: '0 0 100px',
                padding: '10px',
                fontSize: '1rem',
                borderRadius: '5px',
                border: '2px solid #c41e3a',
                textAlign: 'center'
              }}
            />
            <button onClick={handlePlaceOnPot} className="btn btn-logout" style={{flex: '1'}}>
              Metti sul Piatto
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
