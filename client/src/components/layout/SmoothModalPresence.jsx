import React, { useEffect, useState } from 'react';

/**
 * Keeps timed phase overlays (RoleReveal, EmailBlast, LastWords) mounted briefly during exit
 * so they fade & scale out smoothly instead of cutting abruptly in 1 frame.
 */
export default function SmoothModalPresence({ show, duration = 320, children }) {
  const [rendered, setRendered] = useState(show);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setRendered(true);
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(raf);
    }

    setVisible(false);
    const timer = setTimeout(() => setRendered(false), duration);
    return () => clearTimeout(timer);
  }, [show, duration]);

  if (!rendered) return null;

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity ease-in-out ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      style={{ transitionDuration: `${duration}ms` }}
    >
      {children}
    </div>
  );
}
