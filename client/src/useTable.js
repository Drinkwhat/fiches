import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const POLL_MS = 2000;

// Tiene aggiornato il tavolo. Senza token lo guarda soltanto (schermo grande).
export default function useTable(code, token) {
  const [table, setTable] = useState(null);
  const [offline, setOffline] = useState('');
  const [gone, setGone] = useState('');

  // Una risposta lenta non deve sovrascrivere uno stato più recente.
  const show = useCallback((next) => {
    setTable((old) => (old && old.version > next.version ? old : next));
  }, []);

  const refresh = useCallback(async () => {
    try {
      show((await api(token ? `/${code}` : `/${code}/screen`, { token })).table);
      setOffline('');
    } catch (e) {
      if (e.status === 403 || e.status === 404) setGone(e.message);
      else setOffline(e.message);
    }
  }, [code, token, show]);

  useEffect(() => {
    if (gone) return;
    const tick = () => { if (!document.hidden) refresh(); };
    tick();
    const id = setInterval(tick, POLL_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh, gone]);

  return { table, show, refresh, offline, gone };
}
