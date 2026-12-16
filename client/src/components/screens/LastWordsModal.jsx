import React, { useState } from 'react';
import { Clock, FileWarning, Quote, Send } from 'lucide-react';
import EmployeeAvatar from '../cards/EmployeeAvatar';
import { DEPARTMENT_COLORS } from '../../lib/rolesMeta';
import { ReactionBar } from '../panels/MeetingReactions';

export default function LastWordsModal({
  lastWordsState,
  meId,
  secondsLeft,
  totalSeconds = 10,
  onSubmitLastWords,
  onReact,
}) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  if (!lastWordsState) return null;

  const isMeEliminated = lastWordsState.playerId === meId;
  const deptColor = DEPARTMENT_COLORS[lastWordsState.department] || 'bg-slate-600';
  const pct = Math.max(0, Math.min(100, (secondsLeft / Math.max(totalSeconds, 1)) * 100));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || sending) return;
    setSending(true);
    await onSubmitLastWords(clean);
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-5 gap-4">
      <div className="w-full max-w-xl rounded-3xl bg-white text-slate-900 border-2 border-red-200 shadow-2xl overflow-hidden animate-slide-down">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-700 via-rose-700 to-slate-950 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-2 rounded-xl bg-white/15">
              <FileWarning className="w-4 h-4 text-amber-300" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-wider">
                Surat Resign & Pesan Terakhir
              </div>
              <div className="text-[11px] text-red-100 font-medium truncate">
                Kesempatan terakhir sebelum pindah ke Grup Alumni
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/30 border border-white/15 font-mono text-xs font-extrabold shrink-0">
            <Clock className="w-3.5 h-3.5 text-amber-300" />
            {secondsLeft}s
          </span>
        </div>

        {/* Countdown Progress Bar */}
        <div className="w-full h-1.5 bg-slate-200">
          <div
            className="h-full bg-red-600 transition-all duration-300 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* SP3'd Employee Summary Banner */}
          <div className="relative rounded-2xl border border-red-200 bg-red-50/70 p-3.5 flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-red-300 grayscale shrink-0">
              <EmployeeAvatar avatarId={lastWordsState.avatarId} />
            </div>
            <div className="min-w-0 flex-1 pr-20">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="font-mono text-[10px] font-bold text-slate-500">
                  {lastWordsState.employeeCode}
                </span>
                <span
                  className={`${deptColor} text-white text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded`}
                >
                  {lastWordsState.department}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                {lastWordsState.playerName}
              </h2>
              <p className="text-xs font-bold text-red-700">
                Terpilih DI-SP3 dengan {lastWordsState.votes} suara rapat
              </p>
            </div>
            <img
              src="/assets/ui/stamp-sp3.png"
              alt="DI-SP3"
              className="absolute right-3 top-1/2 -translate-y-1/2 h-11 object-contain drop-shadow animate-stamp-slam pointer-events-none select-none"
            />
          </div>

          {/* Center Display: Final Words Quote OR Author Input OR Waiting Indicator */}
          {lastWordsState.submitted && lastWordsState.text ? (
            <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50/70 p-5 sm:p-6 text-center space-y-2.5 animate-slide-down">
              <Quote className="w-7 h-7 text-amber-500 mx-auto opacity-80" />
              <p className="text-xl sm:text-2xl font-black text-slate-900 leading-snug break-words">
                &ldquo;{lastWordsState.text}&rdquo;
              </p>
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 pt-1">
                — {lastWordsState.playerName}, Mantan Karyawan
              </div>
            </div>
          ) : isMeEliminated ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <label className="block text-xs font-extrabold text-slate-700">
                Tulis pembelaan, bocoran, atau pesan terakhirmu (muncul besar di layar semua pemain!):
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  autoFocus
                  maxLength={180}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Misal: Kalian salah SP3! Aku Anak IT, Budi itu Penjilatnya!"
                  className="flex-1 px-4 py-3 rounded-xl border-2 border-red-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white text-sm font-extrabold shadow-lg shadow-red-600/20 transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" />
                  Kirim & Pamit
                </button>
              </div>
              <div className="text-[11px] font-semibold text-slate-400 text-right">
                {draft.length}/180 karakter
              </div>
            </form>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-bounce" />
                <span
                  className="w-2 h-2 rounded-full bg-red-500 animate-bounce"
                  style={{ animationDelay: '0.15s' }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-red-500 animate-bounce"
                  style={{ animationDelay: '0.3s' }}
                />
              </div>
              <p className="text-sm font-extrabold text-slate-700">
                {lastWordsState.playerName} sedang mengetik Surat Resign terakhirnya...
              </p>
              <p className="text-xs font-medium text-slate-500">
                Siapkan reaksi terbaikmu di bawah!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Live Zoom Reactions Bar while watching Last Words! */}
      <ReactionBar onReact={onReact} />
    </div>
  );
}
