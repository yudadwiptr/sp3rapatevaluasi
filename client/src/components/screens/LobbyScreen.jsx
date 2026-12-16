import React, { useState } from 'react';
import { Bot, Check, Copy, Play, ShieldCheck, Users } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { ROLES_META } from '../../lib/rolesMeta';
import EmployeeIdCard from '../cards/EmployeeIdCard';
import ChatPanel from '../panels/ChatPanel';

export default function LobbyScreen() {
  const { room, me, addBot, kickPlayer, startGame } = useGame();
  const [copied, setCopied] = useState(false);

  if (!room || !me) return null;

  const isHost = room.hostId === me.id;
  const count = room.players.length;
  const canStart = isHost && count >= 5 && count <= 10;
  const codeChars = room.code.split('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const previewCounts = {};
  for (const r of room.roleCompositionPreview || []) {
    previewCounts[r] = (previewCounts[r] || 0) + 1;
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-3 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden flex flex-col">
      {/* Zero-Scroll 3-Column Lobby:
          LEFT = Room Code + Host Controls + Roles | CENTER = Wide Lobby Chat | RIGHT = Neat 2-Col Employee Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* LEFT COLUMN (3 cols): Room Code + Controls + Role Composition */}
        <aside className="lg:col-span-3 flex flex-col gap-3 lg:h-full lg:overflow-y-auto">
          {/* Room Code & Host Controls Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 mb-2">
                Kode Ruangan Rapat
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {codeChars.map((ch, idx) => (
                    <React.Fragment key={idx}>
                      <span className="w-9 h-10 rounded-xl bg-slate-900 text-white font-mono text-lg font-extrabold flex items-center justify-center shadow-sm">
                        {ch}
                      </span>
                      {idx < codeChars.length - 1 && (
                        <span className="font-mono font-bold text-slate-400 text-xs">-</span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Salin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>

            {isHost ? (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={startGame}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Mulai Rapat ({count}/10)
                </button>
                <button
                  type="button"
                  disabled={count >= 10}
                  onClick={addBot}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 disabled:opacity-40 transition-colors"
                >
                  <Bot className="w-4 h-4" />
                  Tambah Bot Testing
                </button>
              </div>
            ) : (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold text-center">
                Menunggu Host memulai Rapat Evaluasi...
              </div>
            )}
          </div>

          {/* Role Composition Preview Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Formasi Role ({Math.max(count, 5)}p)
              </div>
              <span className="text-[10px] font-bold text-slate-500">
                {count < 5 ? `Kurang ${5 - count}` : 'Siap!'}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(previewCounts).map(([roleId, qty]) => {
                const meta = ROLES_META[roleId];
                if (!meta) return null;
                return (
                  <span
                    key={roleId}
                    className={`inline-flex items-center gap-1 pl-1 pr-2 py-0.5 rounded-full text-[11px] font-extrabold border ${meta.badgeClass}`}
                  >
                    <img
                      src={meta.image}
                      alt={meta.name}
                      className="w-4 h-4 rounded-full object-cover border border-white"
                    />
                    {meta.name} ×{qty}
                  </span>
                );
              })}
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN (5 cols — WIDE!): Lobby Discussion Chat */}
        <section className="lg:col-span-5 flex flex-col lg:h-full min-h-0">
          <ChatPanel fullHeight />
        </section>

        {/* RIGHT COLUMN (4 cols — FAR RIGHT!): Neat Zero-Scroll 2-Column Employee Roster */}
        <aside className="lg:col-span-4 flex flex-col lg:h-full min-h-0 rounded-2xl border border-slate-200/95 bg-white/85 shadow-sm p-2.5">
          <div className="flex items-center justify-between mb-2 px-1 shrink-0">
            <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              Meja Karyawan ({count}/10)
            </h2>
            <span className="text-[10px] font-semibold text-slate-500">
              Min. 5 pemain
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 overflow-y-auto pr-0.5 flex-1 content-start">
            {room.players.map((p) => (
              <EmployeeIdCard
                key={p.id}
                player={p}
                layout="horizontal"
                isMe={p.id === me.id}
                isNight={false}
                phase="LOBBY"
                showKick={isHost}
                onKick={kickPlayer}
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
