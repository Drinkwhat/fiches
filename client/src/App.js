import React, { useState } from 'react';
import Home from './Home';
import Table from './Table';
import Screen from './Board';
import { session } from './api';
import './App.css';

const seat = (code, screen = false) => ({ code, screen, token: code && session.get(code) });
const fromUrl = () => {
  const q = new URLSearchParams(window.location.search);
  return seat((q.get('t') || '').toUpperCase(), q.has('schermo'));
};

export default function App() {
  // The token lives in state: people arriving from the QR already have the code, only the token changes.
  const [{ code, token, screen }, setSeat] = useState(fromUrl);

  const open = (next, asScreen = false) => {
    window.history.replaceState(null, '', next ? `?t=${next}${asScreen ? '&schermo' : ''}` : window.location.pathname);
    setSeat(seat(next, asScreen));
  };

  if (screen && code) return <Screen key={code} code={code} onExit={() => open('')} />;
  return token
    ? <Table key={code} code={code} token={token} onExit={() => open('')} />
    : <Home key={code} code={code} onEnter={open} />;
}
