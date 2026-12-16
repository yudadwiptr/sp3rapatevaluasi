import React from 'react';
import { MEETING_REACTIONS } from '../../lib/rolesMeta';
import { ReactionSvg } from '../icons/GameIcons';

export function FloatingReactionsOverlay({ reactions }) {
  if (!reactions?.length) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[58] overflow-hidden">
      {reactions.map((rx) => (
        <div
          key={rx.id}
          style={{ left: `${rx.xPercent}%`, bottom: '92px' }}
          className="absolute animate-float-reaction"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/95 border-2 border-slate-900/15 shadow-xl backdrop-blur-sm">
            <ReactionSvg id={rx.reactionId} className="w-6 h-6 shrink-0" />
            <div className="leading-tight pr-1">
              <div className="text-xs font-black text-slate-900 whitespace-nowrap">{rx.label}</div>
              <div className="text-[9px] font-bold text-slate-500 whitespace-nowrap">
                {rx.senderName}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReactionBar({ onReact, isNight = false }) {
  return (
    <div
      className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-2xl border shadow-lg backdrop-blur-md ${
        isNight
          ? 'bg-slate-900/90 border-slate-700'
          : 'bg-white/92 border-slate-200/95'
      }`}
    >
      <span className="hidden xl:inline text-[10px] font-extrabold uppercase tracking-wider text-slate-400 pl-1.5 pr-1">
        Reaksi
      </span>
      {MEETING_REACTIONS.map((rx) => (
        <button
          key={rx.id}
          type="button"
          onClick={() => onReact(rx.id)}
          title={rx.label}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border text-[11px] font-extrabold transition-transform active:scale-90 hover:-translate-y-0.5 ${rx.accent}`}
        >
          <ReactionSvg id={rx.id} className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{rx.label}</span>
        </button>
      ))}
    </div>
  );
}
