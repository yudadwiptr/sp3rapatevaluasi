import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

const LOADING_MESSAGES = [
  'Menyiapkan ruang rapat evaluasi...',
  'Memeriksa log server pantry...',
  'Membagikan kartu ID karyawan...',
  'Menyembunyikan berkas sabotase...',
];

export default function LoadingSplash({ visible }) {
  const [msgIdx, setMsgIdx] = useState(0);
  const [progress, setProgress] = useState(18);
  const [shouldRender, setShouldRender] = useState(visible);

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
    } else {
      setProgress(100);
      const t = setTimeout(() => setShouldRender(false), 360);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const msgTimer = setInterval(() => {
      setMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length);
    }, 520);
    const progTimer = setInterval(() => {
      setProgress((p) => (p < 92 ? p + Math.floor(Math.random() * 14 + 8) : 92));
    }, 220);
    return () => {
      clearInterval(msgTimer);
      clearInterval(progTimer);
    };
  }, [visible]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-[80] bg-office-landing-scene flex flex-col items-center justify-center p-6 transition-opacity duration-300 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div className="w-full max-w-sm bg-white/90 backdrop-blur-md rounded-3xl border-2 border-slate-200/90 shadow-2xl shadow-slate-300/60 p-7 flex flex-col items-center text-center space-y-5">
        {/* Generated Cel-Shaded Corporate Loading Emblem */}
        <div className="relative flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-300/25 blur-2xl scale-90" />
          <img
            src="/assets/ui/loading-emblem.png"
            alt="Bukan Penjilat Loading"
            className="relative w-40 h-40 object-contain drop-shadow-md animate-float-gentle select-none"
          />
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10px] font-black uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3" /> Office Sabotase Party Game
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            BUKAN PENJILAT
          </h1>
          <p className="text-xs font-semibold text-slate-500 min-h-[1rem]">
            {LOADING_MESSAGES[msgIdx]}
          </p>
        </div>

        {/* Shimmering Progress Bar */}
        <div className="w-full space-y-1.5">
          <div className="w-full h-2.5 rounded-full bg-slate-200/90 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full loading-bar-shimmer transition-all duration-200 ease-out"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-400">
            <span>INIT WORKSPACE</span>
            <span>{Math.min(progress, 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
