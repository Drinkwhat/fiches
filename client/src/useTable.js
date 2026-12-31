import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

const POLL_MS = 2000;

// Keeps the table up to date. Without a token it only watches (big screen).
export default function useTable(code, token) {
  const [table, setTable] = useState(null);
  const [offline, setOffline] = useState('');
  const [gone, setGone] = useState('');

  // A slow response must not overwrite a newer state.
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
