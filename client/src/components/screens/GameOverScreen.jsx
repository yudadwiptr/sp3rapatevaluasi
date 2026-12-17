import React, { useState } from 'react';
import { Award, Check, Download, Flame, Home, LogOut, Play, RotateCcw, Trophy, Users } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { ROLES_META } from '../../lib/rolesMeta';
import EmployeeIdCard from '../cards/EmployeeIdCard';
import ChatPanel from '../panels/ChatPanel';
import { AwardMedallion, WinnerCrest } from '../icons/GameIcons';
import { downloadPaklaringReport } from '../../utils/paklaringGenerator';

export default function GameOverScreen({ onRequestLeave }) {
  const { room, me, playerId, resetToLobby, rematchGame, pushToast } = useGame();
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  if (!room?.gameOver) return null;

  const handleDownloadReport = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadPaklaringReport(room);
      setDownloaded(true);
      pushToast('Surat Paklaring / Laporan Akhir berhasil diunduh!', 'success');
      setTimeout(() => setDownloaded(false), 2500);
    } catch {
      pushToast('Gagal membuat gambar Laporan Akhir.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const { winnerTeam, winnerTitle, winnerSubtitle, winningPlayerIds, awards } = room.gameOver;
  const myId = me?.id || playerId;
  const isHost = room.hostId === myId;
  const didIWin = winningPlayerIds?.includes(myId);

  const bannerGradient =
    winnerTeam === 'SABOTASE'
      ? 'from-red-800 via-rose-700 to-slate-950 border-red-500/40'
      : winnerTeam === 'NETRAL'
        ? 'from-amber-600 via-amber-500 to-orange-700 border-amber-300/50'
        : 'from-indigo-700 via-blue-700 to-emerald-700 border-indigo-400/40';

  const streakLeaders = [...room.players]
    .filter((p) => (p.winStreak || 0) >= 1 || (p.totalWins || 0) >= 1)
    .sort((a, b) => (b.winStreak || 0) - (a.winStreak || 0) || (b.totalWins || 0) - (a.totalWins || 0))
    .slice(0, 5);

  const confettiPieces = [
    { left: '6%', delay: '0s', color: 'bg-amber-300' },
    { left: '16%', delay: '0.6s', color: 'bg-emerald-300' },
    { left: '28%', delay: '1.1s', color: 'bg-sky-300' },
    { left: '42%', delay: '0.3s', color: 'bg-rose-300' },
    { left: '56%', delay: '1.5s', color: 'bg-yellow-200' },
    { left: '68%', delay: '0.8s', color: 'bg-indigo-300' },
    { left: '80%', delay: '1.9s', color: 'bg-amber-400' },
    { left: '91%', delay: '0.4s', color: 'bg-emerald-200' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-4 sm:py-5 space-y-5">
      {/* GRAND WINNER BANNER (Always at top with unmistakable Rematch / Lobby actions) */}
      <div
        className={`rounded-3xl bg-gradient-to-r ${bannerGradient} border-2 text-white p-5 sm:p-7 shadow-2xl relative overflow-hidden animate-slide-down`}
      >
        {/* Lightweight Pure-CSS Victory Confetti Ribbons */}
        {didIWin && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {confettiPieces.map((c, idx) => (
              <span
                key={idx}
                style={{ left: c.left, animationDelay: c.delay }}
                className={`absolute -top-4 w-2 h-4 rounded-sm ${c.color} animate-confetti`}
              />
            ))}
          </div>
        )}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 max-w-3xl">
            <WinnerCrest winnerTeam={winnerTeam} />
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-wider">
                <Trophy className="w-3.5 h-3.5" />
                {didIWin ? 'Kemenangan! Kubu Kamu Menang' : 'Hasil Evaluasi Akhir'}
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                {winnerTitle}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-white/90 leading-relaxed">
                {winnerSubtitle}
              </p>
            </div>
          </div>

          {/* Action Buttons so nobody is ever stuck on Game Over + Shareable Paklaring Download */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadReport}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              {downloaded ? (
                <>
                  <Check className="w-4 h-4" /> Tersimpan!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {downloading ? 'Membuat Gambar...' : 'Download Hasil Rapat'}
                </>
              )}
            </button>

            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={rematchGame}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-sm shadow-lg transition-transform hover:scale-[1.02]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Main Lagi (Rematch)
                </button>
                <button
                  type="button"
                  onClick={resetToLobby}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-black/30 hover:bg-black/45 border border-white/25 text-white font-extrabold text-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Kembali ke Lobby
                </button>
              </>
            ) : (
              <>
                <div className="px-4 py-2.5 rounded-2xl bg-black/25 border border-white/15 text-xs font-bold">
                  Menunggu Host memulai Rematch atau kembali ke Lobby...
                </div>
                <button
                  type="button"
                  onClick={onRequestLeave}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-extrabold text-xs transition-colors"
                >
                  <Home className="w-3.5 h-3.5" />
                  Menu Utama
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ROOM WIN STREAK LEADERBOARD (Persists across Rematch!) */}
      {streakLeaders.length > 0 && (
        <section className="rounded-2xl bg-white/90 backdrop-blur-md border border-white/80 shadow-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-100 text-amber-700">
              <Flame className="w-4 h-4" />
            </span>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Rekor Kemenangan Ruangan (Win Streak)
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Skor bertahan selama Rematch di ruangan ini — pertahankan streak-mu!
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {streakLeaders.map((p) => (
              <span
                key={p.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-extrabold ${
                  (p.winStreak || 0) >= 2
                    ? 'bg-gradient-to-r from-amber-100 to-orange-100 border-amber-300 text-amber-950 shadow-sm'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Flame
                  className={`w-3.5 h-3.5 ${
                    (p.winStreak || 0) >= 2 ? 'text-orange-500' : 'text-amber-500'
                  }`}
                />
                <span>{p.name}</span>
                <span className="font-mono text-[11px] px-1.5 py-0.2 rounded-md bg-white/80 border border-black/10">
                  {p.winStreak > 0 ? `${p.winStreak}x Streak` : `${p.totalWins} Win`}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* AUTOMATIC END-GAME AWARDS */}
      <section className="space-y-2.5">
        <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2 px-1">
          <Award className="w-4 h-4 text-amber-500" />
          End-Game Awards — Penghargaan Tahunan HRD
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(awards || []).map((aw) => {
            const roleMeta = aw.winnerRole ? ROLES_META[aw.winnerRole] : null;
            return (
              <div
                key={aw.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-2.5 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">
                      {aw.title}
                    </div>
                    <div className="text-lg font-black text-slate-900 mt-0.5 truncate">
                      {aw.winnerName}
                    </div>
                  </div>
                  <AwardMedallion icon={aw.icon} />
                </div>

                {roleMeta && (
                  <div>
                    <span
                      className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${roleMeta.badgeClass}`}
                    >
                      {roleMeta.name}
                    </span>
                  </div>
                )}

                <p className="text-xs text-slate-600 font-medium leading-relaxed">{aw.reason}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FULL ROLE REVEAL GRID + POST-GAME CHAT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Bongkar Identitas Seluruh Karyawan
            </h2>
            {isHost && (
              <button
                type="button"
                onClick={onRequestLeave}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-rose-600 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" /> Tutup Ruangan
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {room.players.map((p) => (
              <EmployeeIdCard
                key={p.id}
                player={p}
                compact
                isMe={p.id === myId}
                isNight={false}
                phase="GAME_OVER"
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-4">
          <ChatPanel />
        </div>
      </div>
    </div>
  );
}
