import React, { useEffect, useRef, useState } from 'react';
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
  SlidersHorizontal,
  Music,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { soundManager } from '../../utils/soundManager';
import { SteamingCoffeeSvg } from '../icons/GameIcons';

const PHASE_LABELS = {
  LOBBY: 'Ruang Tunggu Lobby',
  ROLE_REVEAL: 'Pembagian Surat Tugas',
  JAM_LEMBUR: 'Jam Lembur (Malam)',
  EMAIL_BLAST: 'Email Blast HRD',
  RAPAT_EVALUASI: 'Rapat Evaluasi (Siang)',
  LAST_WORDS: 'Surat Resign / Pesan Terakhir',
  GAME_OVER: 'Hasil Evaluasi Akhir',
};

export default function TopWorkspaceBar({ onOpenGuide, onRequestLeave }) {
  const {
    room,
    isNight,
    secondsLeft,
    audioState,
    toggleMute,
    toggleBgmMute,
    setSfxVolume,
    setBgmVolume,
    connected,
  } = useGame();

  const [copied, setCopied] = useState(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);
  const audioMenuRef = useRef(null);

  useEffect(() => {
    if (!audioMenuOpen) return undefined;
    const onDocClick = (e) => {
      if (audioMenuRef.current && !audioMenuRef.current.contains(e.target)) {
        setAudioMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [audioMenuOpen]);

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
      className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors duration-700 ease-in-out ${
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

          {isNight && room.day > 0 && (
            <div
              title="Mode Kopi & Lembur aktif"
              className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-500/15 border border-amber-400/40 text-amber-200"
            >
              <SteamingCoffeeSvg className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Kopi ke-{room.day}</span>
            </div>
          )}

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

        {/* Right: Connection, Role Guide, Audio Controls (Mute + Mixer), Leave */}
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

          {/* Hybrid Audio Controls: Instant Mute Button + Popover Mixer (BGM Mute + Sliders) */}
          <div className="relative flex items-center" ref={audioMenuRef}>
            <div
              className={`inline-flex items-center rounded-lg border overflow-hidden ${
                isNight
                  ? 'bg-slate-900 border-slate-700 text-slate-200'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <button
                type="button"
                onClick={toggleMute}
                title={audioState.isMuted ? 'Nyalakan semua suara' : 'Bisukan semua suara'}
                className={`p-1.5 transition-colors ${
                  audioState.isMuted
                    ? 'text-rose-500'
                    : isNight
                      ? 'hover:bg-slate-800 text-slate-200'
                      : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                {audioState.isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setAudioMenuOpen((o) => !o)}
                title="Pengaturan Audio (SFX & BGM)"
                className={`px-1.5 py-1.5 border-l transition-colors ${
                  isNight
                    ? 'border-slate-700 hover:bg-slate-800 text-slate-400'
                    : 'border-slate-200 hover:bg-slate-100 text-slate-500'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {audioMenuOpen && (
              <div
                className={`absolute right-0 top-11 w-64 rounded-2xl border shadow-2xl p-3.5 space-y-3 z-50 animate-slide-down ${
                  isNight
                    ? 'bg-slate-900 border-slate-700 text-slate-100'
                    : 'bg-white border-slate-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider opacity-80">
                    Pengaturan Audio
                  </span>
                  <button
                    type="button"
                    onClick={() => soundManager.play('emailBlast')}
                    disabled={audioState.isMuted}
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border disabled:opacity-40 transition-colors ${
                      isNight
                        ? 'bg-slate-800 border-slate-700 hover:bg-slate-700 text-amber-300'
                        : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-indigo-700'
                    }`}
                  >
                    Tes SFX
                  </button>
                </div>

                {/* SFX Volume Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                      Efek Suara (SFX)
                    </span>
                    <span className="font-mono text-[10px] opacity-75">
                      {audioState.isMuted ? 'MUTE' : `${Math.round(audioState.sfxVolume * 100)}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={audioState.sfxVolume}
                    disabled={audioState.isMuted}
                    onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer disabled:opacity-40"
                  />
                </div>

                {/* BGM Ambience Toggle + Volume Slider */}
                <div className="space-y-1.5 pt-1 border-t border-slate-500/20">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5 text-amber-500" />
                      Ambience / BGM
                    </span>
                    <button
                      type="button"
                      onClick={toggleBgmMute}
                      disabled={audioState.isMuted}
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border disabled:opacity-40 transition-colors ${
                        audioState.isBgmMuted
                          ? 'bg-rose-500/15 text-rose-500 border-rose-500/40'
                          : 'bg-emerald-500/15 text-emerald-600 border-emerald-500/40'
                      }`}
                    >
                      {audioState.isBgmMuted ? 'BGM Mati' : 'BGM Aktif'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.35"
                    step="0.01"
                    value={audioState.bgmVolume}
                    disabled={audioState.isMuted || audioState.isBgmMuted}
                    onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer disabled:opacity-40"
                  />
                  <p className="text-[10px] opacity-65 leading-snug">
                    Volume ambience diset pelan agar tetap nyaman saat voice call di Discord.
                  </p>
                </div>
              </div>
            )}
          </div>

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
          className={`px-3 py-1.5 text-xs font-bold flex items-center justify-center gap-2 text-center border-t animate-panel-enter ${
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
