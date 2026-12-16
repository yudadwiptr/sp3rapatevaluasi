import React, { useState } from 'react';
import {
  BookOpen,
  Clock,
  Copy,
  Check,
  LogOut,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';

const PHASE_LABELS = {
  LOBBY: 'Ruang Tunggu Lobby',
  ROLE_REVEAL: 'Pembagian Surat Tugas',
  JAM_LEMBUR: 'Jam Lembur (Malam)',
  EMAIL_BLAST: 'Email Blast HRD',
  RAPAT_EVALUASI: 'Rapat Evaluasi (Siang)',
  GAME_OVER: 'Hasil Evaluasi Akhir',
};

export default function TopWorkspaceBar({ onOpenGuide, onRequestLeave }) {
  const { room, isNight, secondsLeft, muted, setMuted, connected } = useGame();
  const [copied, setCopied] = useState(false);

  if (!room) return null;

  const formattedCode = room.code.split('').join('-');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-500 ${
        isNight
          ? 'bg-slate-950/90 border-red-900/50 text-slate-100'
          : 'bg-white/90 border-slate-200 text-slate-900'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Left: Workspace Brand + Room Code */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <img
            src="/assets/ui/favicon.png"
            alt="SP3"
            className="w-8 h-8 rounded-lg shadow-sm shrink-0"
          />
          <div className="hidden sm:block leading-tight">
            <div className="font-extrabold text-sm tracking-tight">Bukan Penjilat</div>
            <div className={`text-[10px] font-semibold ${isNight ? 'text-red-300' : 'text-slate-500'}`}>
              Office Sabotase Party Game
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            title="Salin kode ruangan"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-xs font-extrabold border transition-colors ${
              isNight
                ? 'bg-slate-900 border-slate-700 text-amber-300 hover:bg-slate-800'
                : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200/80'
            }`}
          >
            <span>{formattedCode}</span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5 opacity-60" />
            )}
          </button>
        </div>

        {/* Center: Phase & Timer Pill */}
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-extrabold border ${
              isNight
                ? 'bg-red-950/80 border-red-700/70 text-red-200'
                : room.phase === 'RAPAT_EVALUASI'
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                  : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}
          >
            {isNight ? (
              <Moon className="w-3.5 h-3.5 text-red-400 shrink-0" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            )}
            <span className="hidden md:inline">
              {room.day > 0 ? `Hari ${room.day} • ` : ''}
              {PHASE_LABELS[room.phase] || room.phase}
            </span>
            <span className="md:hidden">
              {room.day > 0 ? `H${room.day}` : 'Lobby'}
            </span>
          </div>

          {room.phaseEndsAt && (
            <div
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-xs font-extrabold border ${
                secondsLeft <= 10
                  ? 'bg-red-600 text-white border-red-700 animate-pulse'
                  : isNight
                    ? 'bg-slate-900 text-amber-300 border-slate-700'
                    : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{secondsLeft}s</span>
            </div>
          )}
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <span
            title={connected ? 'Terhubung ke server' : 'Menyambung ulang...'}
            className={`p-1.5 rounded-lg ${connected ? 'text-emerald-500' : 'text-rose-500 animate-pulse'}`}
          >
            {connected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
          </span>

          <button
            type="button"
            onClick={onOpenGuide}
            title="Panduan Role & Aturan"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              isNight
                ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Role</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className={`p-1.5 rounded-lg border transition-colors ${
              isNight
                ? 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onRequestLeave}
            title="Keluar Ruangan"
            className={`p-1.5 rounded-lg border transition-colors ${
              isNight
                ? 'bg-slate-900 border-slate-700 text-rose-400 hover:bg-rose-950'
                : 'bg-white border-slate-200 text-rose-600 hover:bg-rose-50'
            }`}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Random Office Event Banner */}
      {room.activeEvent && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER' && (
        <div
          className={`px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-2 text-center border-t ${
            room.activeEvent.type === 'SERVER_DOWN'
              ? 'bg-red-600 text-white border-red-700'
              : room.activeEvent.type === 'SIDAK_DIREKSI'
                ? 'bg-amber-500 text-slate-950 border-amber-600'
                : 'bg-indigo-600 text-white border-indigo-700'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong>{room.activeEvent.title}</strong>{' '}
            {room.activeEvent.fact || room.activeEvent.description}
          </span>
        </div>
      )}
    </header>
  );
}
