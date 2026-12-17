import React, { useEffect, useRef, useState } from 'react';

/**
 * GPU-composited dual-layer Day/Night office backdrop.
 * Eliminates the harsh 1-frame CSS background-image snap and background-attachment:fixed jank
 * by smoothly crossfading stacked fixed layers (1000ms) with a gentle dawn/dusk light sweep.
 */
export default function OfficeSceneBackdrop({ isNight, urgentNight = false }) {
  const prevNightRef = useRef(isNight);
  const [sweep, setSweep] = useState(null); // null | 'dawn' | 'dusk'

  useEffect(() => {
    if (prevNightRef.current !== isNight) {
      const mode = isNight ? 'dusk' : 'dawn';
      prevNightRef.current = isNight;
      setSweep(mode);
      const t = setTimeout(() => setSweep(null), 950);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isNight]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none">
      {/* DAY OFFICE LAYER (siang.jpg) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ease-in-out will-change-transform ${
          isNight ? 'opacity-0 scale-[1.035]' : 'opacity-100 scale-100'
        }`}
      >
        <img
          src="/assets/bg/siang.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(248, 250, 252, 0.50) 0%, rgba(241, 245, 249, 0.62) 100%)',
          }}
        />
      </div>

      {/* NIGHT OVERTIME OFFICE LAYER (malam.jpg) */}
      <div
        className={`absolute inset-0 transition-all duration-1000 ease-in-out will-change-transform ${
          isNight ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.035]'
        }`}
      >
        <img
          src="/assets/bg/malam.jpg"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 15%, rgba(220, 38, 38, 0.20), transparent 46%), linear-gradient(180deg, rgba(7, 11, 20, 0.54) 0%, rgba(7, 11, 20, 0.68) 100%)',
          }}
        />
      </div>

      {/* Kopi & Lembur Subtle Ambient Night Motes & Last-10s Overtime Edge Pulse */}
      {isNight && (
        <>
          <div
            className="absolute top-[18%] left-[12%] w-40 h-40 rounded-full bg-amber-500/10 blur-3xl animate-mote"
            style={{ animationDelay: '0s' }}
          />
          <div
            className="absolute bottom-[22%] right-[18%] w-52 h-52 rounded-full bg-red-600/15 blur-3xl animate-mote"
            style={{ animationDelay: '2.2s' }}
          />
          <div
            className="absolute top-[52%] left-[48%] w-36 h-36 rounded-full bg-sky-500/10 blur-3xl animate-mote"
            style={{ animationDelay: '4.1s' }}
          />
        </>
      )}

      {urgentNight && <div className="absolute inset-0 animate-urgent-edge" />}

      {/* Subtle Dawn / Dusk Lighting Sweep (smooths eye adaptation between dark & bright) */}
      {sweep === 'dawn' && (
        <div className="absolute inset-0 animate-dawn-sweep bg-gradient-to-b from-amber-100/55 via-white/35 to-transparent" />
      )}
      {sweep === 'dusk' && (
        <div className="absolute inset-0 animate-dusk-sweep bg-gradient-to-b from-slate-950/70 via-red-950/35 to-slate-950/60" />
      )}
    </div>
  );
}
