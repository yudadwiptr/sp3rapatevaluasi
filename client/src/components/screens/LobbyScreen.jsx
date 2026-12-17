import React, { useState } from 'react';
import { Bot, Check, Copy, Link2, Lock, Play, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { ROLES_META } from '../../lib/rolesMeta';
import EmployeeIdCard from '../cards/EmployeeIdCard';
import ChatPanel from '../panels/ChatPanel';

const ALL_ROLE_ORDER = [
  'PENJILAT',
  'BUZZER_KANTOR',
  'ANAK_IT',
  'MENTOR_BAIK',
  'ANAK_MAGANG',
  'ANAK_BOS',
  'INCAR_PESANGON',
  'KARYAWAN_TELADAN',
];

export default function LobbyScreen() {
  const { room, me, addBot, kickPlayer, startGame, pushToast } = useGame();
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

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

  const handleCopyInviteLink = async () => {
    try {
      const inviteUrl = `${window.location.origin}/?room=${room.code}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      pushToast(`Link undangan disalin: ${inviteUrl}`, 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      pushToast('Gagal menyalin link undangan.', 'error');
    }
  };

  const previewCounts = {};
  for (const r of room.roleCompositionPreview || []) {
    previewCounts[r] = (previewCounts[r] || 0) + 1;
  }

  const activeRoles = ALL_ROLE_ORDER.filter((id) => previewCounts[id]);
  const lockedRoles = ALL_ROLE_ORDER.filter((id) => !previewCounts[id]);
  const emptySlotsCount = Math.max(0, 10 - count);

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-3 lg:h-[calc(100vh-3.5rem)] lg:overflow-hidden flex flex-col">
      {/* Zero-Scroll 3-Column Lobby over sunlit office background */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* LEFT COLUMN (3 cols): Room Code + Controls + EXPANDED FULL-HEIGHT FORMASI ROLE */}
        <aside className="lg:col-span-3 flex flex-col gap-3 lg:h-full min-h-0">
          {/* Room Code & Host Controls Card */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-white/80 shadow-md p-3.5 space-y-3 shrink-0">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 mb-1.5">
                Kode Ruangan Rapat
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {codeChars.map((ch, idx) => (
                    <React.Fragment key={idx}>
                      <span className="w-8 h-9 rounded-xl bg-slate-900 text-white font-mono text-base font-extrabold flex items-center justify-center shadow-sm">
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
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Disalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Kode
                    </>
                  )}
                </button>
              </div>

              {/* Copy Auto-Join Invite Link for WhatsApp / Discord */}
              <button
                type="button"
                onClick={handleCopyInviteLink}
                className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Link Undangan Disalin!
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" /> Salin Link Undangan (Auto-Join)
                  </>
                )}
              </button>
            </div>

            {isHost ? (
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={!canStart}
                  onClick={startGame}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20 disabled:opacity-45 transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Mulai Rapat ({count}/10)
                </button>
                <button
                  type="button"
                  disabled={count >= 10}
                  onClick={addBot}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 disabled:opacity-40 transition-colors"
                >
                  <Bot className="w-4 h-4" />
                  Tambah AI Bot
                </button>
              </div>
            ) : (
              <div className="px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold text-center">
                Menunggu Host memulai Rapat Evaluasi...
              </div>
            )}
          </div>

          {/* REVAMPED FULL-HEIGHT FORMASI ROLE CARD (stretches neatly to bottom!) */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-white/80 shadow-md p-3.5 flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2 border-b border-slate-200/80 shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Formasi Role ({Math.max(count, 5)} Pemain)
              </div>
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                  count < 5
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {count < 5 ? `Kurang ${5 - count}` : 'Siap Main'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-2 min-h-0">
              {activeRoles.map((roleId) => {
                const meta = ROLES_META[roleId];
                const qty = previewCounts[roleId];
                return (
                  <div
                    key={roleId}
                    className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200/90 bg-white/90 shadow-sm"
                  >
                    <img
                      src={meta.image}
                      alt={meta.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-xs text-slate-900 truncate">
                          {meta.name}
                        </span>
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ${meta.badgeClass}`}
                        >
                          ×{qty}
                        </span>
                      </div>
                      <p className="text-[10px] font-medium text-slate-500 leading-snug line-clamp-2 mt-0.5">
                        {meta.tagline}
                      </p>
                    </div>
                  </div>
                );
              })}

              {/* Locked / Unlockable Roles Preview */}
              {lockedRoles.length > 0 && (
                <div className="pt-1.5 space-y-1.5">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 px-0.5">
                    <Lock className="w-3 h-3" /> Terbuka di Pemain Lebih Ramai
                  </div>
                  {lockedRoles.map((roleId) => {
                    const meta = ROLES_META[roleId];
                    return (
                      <div
                        key={roleId}
                        className="flex items-center gap-2 p-1.5 rounded-xl border border-dashed border-slate-300/90 bg-slate-50/70 opacity-75"
                      >
                        <img
                          src={meta.image}
                          alt={meta.name}
                          className="w-8 h-8 rounded-lg object-cover grayscale border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[11px] text-slate-700 truncate">
                              {meta.name}
                            </span>
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 shrink-0">
                              {meta.minPlayers}+ Pemain
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">{meta.teamLabel}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* CENTER COLUMN (5 cols — WIDE!): Lobby Discussion Chat */}
        <section className="lg:col-span-5 flex flex-col lg:h-full min-h-0">
          <ChatPanel fullHeight />
        </section>

        {/* RIGHT COLUMN (4 cols — FAR RIGHT!): Full-Height Equal 5-Row (10-Slot) Meja Karyawan */}
        <aside className="lg:col-span-4 flex flex-col lg:h-full min-h-0 rounded-2xl border border-white/80 bg-white/85 backdrop-blur-md shadow-md p-3">
          <div className="flex items-center justify-between mb-2 px-0.5 shrink-0">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              Meja Karyawan ({count}/10)
            </h2>
            <span className="text-[10px] font-bold text-slate-500">Min. 5 pemain</span>
          </div>

          {/* Equal 5-row grid stretches all 10 cards evenly from top to bottom! */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-rows-5 gap-2 flex-1 min-h-0">
            {room.players.map((p) => (
              <EmployeeIdCard
                key={p.id}
                player={p}
                layout="horizontal"
                fullHeight
                isMe={p.id === me.id}
                isNight={false}
                phase="LOBBY"
                showKick={isHost}
                onKick={kickPlayer}
              />
            ))}

            {/* Subtle uniform empty seats so 1..10 players always align smoothly to bottom */}
            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
              <div
                key={`empty-${idx}`}
                className="hidden lg:flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300/80 bg-white/45 text-slate-400 text-xs font-bold h-full"
              >
                <UserPlus className="w-4 h-4 opacity-60" />
                <span>Slot Karyawan #{count + idx + 1}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
