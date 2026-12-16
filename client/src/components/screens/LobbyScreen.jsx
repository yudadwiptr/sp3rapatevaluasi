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

  // Count roles in preview composition
  const previewCounts = {};
  for (const r of room.roleCompositionPreview || []) {
    previewCounts[r] = (previewCounts[r] || 0) + 1;
  }

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 sm:py-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Main Left/Center Area */}
      <div className="lg:col-span-8 space-y-5">
        {/* Lobby Control Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 mb-1.5">
              KODE RUANGAN RAPAT
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                {codeChars.map((ch, idx) => (
                  <React.Fragment key={idx}>
                    <span className="w-10 h-11 rounded-xl bg-slate-900 text-white font-mono text-xl font-extrabold flex items-center justify-center shadow-sm">
                      {ch}
                    </span>
                    {idx < codeChars.length - 1 && (
                      <span className="font-mono font-bold text-slate-400">-</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="ml-1 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" /> Disalin!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" /> Salin
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Host Action Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {isHost ? (
              <>
                <button
                  type="button"
                  disabled={count >= 10}
                  onClick={addBot}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 disabled:opacity-40 transition-colors"
                >
                  <Bot className="w-4 h-4" />
                  Tambah Bot
                </button>
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={startGame}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-40 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Mulai Rapat ({count}/10)
                </button>
              </>
            ) : (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                Menunggu Host memulai Rapat Evaluasi...
              </div>
            )}
          </div>
        </div>

        {/* Role Balancing Preview Strip */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Formasi Role ({Math.max(count, 5)} Karyawan)
            </div>
            <span className="text-[11px] font-bold text-slate-500">
              {count < 5
                ? `Butuh ${5 - count} karyawan lagi (atau klik Tambah Bot)`
                : 'Siap dimulai!'}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(previewCounts).map(([roleId, qty]) => {
              const meta = ROLES_META[roleId];
              if (!meta) return null;
              return (
                <span
                  key={roleId}
                  className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-xs font-extrabold border ${meta.badgeClass}`}
                >
                  <img
                    src={meta.image}
                    alt={meta.name}
                    className="w-5 h-5 rounded-full object-cover border border-white"
                  />
                  {meta.name} ×{qty}
                </span>
              );
            })}
          </div>
        </div>

        {/* Joined Employee ID Cards Grid */}
        <div>
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Daftar Absensi Karyawan ({count}/10)
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              Minimal 5 pemain untuk mulai
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {room.players.map((p) => (
              <EmployeeIdCard
                key={p.id}
                player={p}
                compact
                isMe={p.id === me.id}
                isNight={false}
                phase="LOBBY"
                showKick={isHost}
                onKick={kickPlayer}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Right Sidebar: Lobby Chat */}
      <div className="lg:col-span-4">
        <ChatPanel />
      </div>
    </div>
  );
}
