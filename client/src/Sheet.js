import React, { useEffect, useRef } from 'react';

// A sheet that rises from the bottom (centered on large screens). Esc, the backdrop and "Chiudi" close it.
export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const heading = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
    heading.current.focus(); // start from the title, not the close button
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
