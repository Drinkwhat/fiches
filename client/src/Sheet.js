import React, { useEffect, useRef } from 'react';

// Pannello che sale dal basso (al centro su schermi grandi). Esc, sfondo e Chiudi lo chiudono.
export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const heading = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    heading.current.focus(); // si parte dal titolo, non dal tasto Chiudi
  }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div className="sheet-body">
        <header>
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          <button type="button" className="btn small" onClick={() => ref.current.close()}>Chiudi</button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
