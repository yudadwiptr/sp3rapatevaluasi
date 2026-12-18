import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  DoorOpen,
  ExternalLink,
  Link2,
  PlusCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { DEPARTMENTS, EMPLOYEE_AVATARS } from '../../lib/rolesMeta';
import { loadProfile, saveProfile } from '../../lib/storage';
import EmployeeAvatar from '../cards/EmployeeAvatar';

export default function LandingScreen({ onOpenGuide }) {
  const { createRoom, joinRoom, connected, reconnecting } = useGame();
  const savedProfile = loadProfile();
  const isRemoteWithoutBackend =
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1' &&
    !window.location.hostname.startsWith('192.168.') &&
    !window.location.hostname.startsWith('10.') &&
    !import.meta.env.VITE_SERVER_URL?.trim();

  const [mode, setMode] = useState('create'); // 'create' | 'join'
  const [playerName, setPlayerName] = useState(savedProfile?.playerName || '');
  const [roomCode, setRoomCode] = useState('');
  const [invitedCode, setInvitedCode] = useState('');
  const [avatarId, setAvatarId] = useState(savedProfile?.avatarId || 1);
  const [department, setDepartment] = useState(savedProfile?.department || DEPARTMENTS[0]);
  const [submitting, setSubmitting] = useState(false);
  const nameInputRef = useRef(null);

  // Auto-detect ?room=ABCD invite link and pre-fill Join form
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('room') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (raw.length === 4) {
      setMode('join');
      setRoomCode(raw);
      setInvitedCode(raw);
      setTimeout(() => nameInputRef.current?.focus(), 200);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!playerName.trim() || submitting) return;
    setSubmitting(true);
    saveProfile({ playerName: playerName.trim(), avatarId, department });

    let res;
    if (mode === 'create') {
      res = await createRoom({ playerName: playerName.trim(), avatarId, department });
    } else {
      res = await joinRoom({
        roomCode: roomCode.trim().toUpperCase(),
        playerName: playerName.trim(),
        avatarId,
        department,
      });
    }
    if (res?.ok && typeof window !== 'undefined' && window.location.search.includes('room=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-office-landing-scene text-slate-900 flex flex-col relative">
      {/* Subtle 2px background blur veil so the hero logo pops sharply over the office whiteboard */}
      <div className="fixed inset-0 bg-slate-50/20 backdrop-blur-[2px] pointer-events-none" />

      {/* Main Hero & Portal Card (Centered cleanly above always-visible footer on desktop!) */}
      <main className="relative z-10 flex-1 min-h-0 max-w-5xl w-full mx-auto px-4 py-4 lg:py-3 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* Left: Brand Hero */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-3">
          <div className="relative">
            <div className="absolute inset-4 rounded-full bg-white/55 blur-2xl pointer-events-none" />
            <img
              src="/assets/ui/logo-bukan-penjilat.png"
              alt="Bukan Penjilat - Office Sabotase Party Game"
              className="relative w-full max-w-[320px] sm:max-w-[360px] xl:max-w-[400px] drop-shadow-xl select-none"
            />
          </div>
          <p className="text-xs sm:text-sm text-slate-700 font-medium max-w-md leading-relaxed bg-white/85 backdrop-blur-md px-3.5 py-2.5 rounded-2xl border border-slate-200/90 shadow-sm">
            <strong className="text-red-600 font-extrabold">Info HRD:</strong> Ada penyusup yang
            diam-diam menyabotase proyek tim. Cari pelakunya, <strong>CC ke Bos</strong>, dan kirim{' '}
            <strong>SP3</strong> sekarang—atau kamu yang bakal dipaksa resign malam ini.
          </p>

          <div className="flex flex-wrap justify-center lg:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 text-xs font-bold text-slate-700 shadow-sm">
              <Users className="w-3.5 h-3.5 text-indigo-600" /> 5–10 Karyawan + AI Bot
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 border border-slate-200/90 text-xs font-bold text-slate-700 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> 8 Role Unik + Event Kantor
            </span>
          </div>
        </div>

        {/* Right: Employee Badge Registration & Create/Join Card */}
        <div className="lg:col-span-6">
          <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-slate-200/90 shadow-xl shadow-slate-200/70 overflow-hidden">
            {/* Tabs */}
            <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1 gap-1">
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-2xl text-xs sm:text-sm font-extrabold transition-all ${
                  mode === 'create'
                    ? 'bg-slate-900 text-white shadow'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                Buat Ruangan
              </button>
              <button
                type="button"
                onClick={() => setMode('join')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-2xl text-xs sm:text-sm font-extrabold transition-all ${
                  mode === 'join'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <DoorOpen className="w-4 h-4" />
                Gabung Ruangan
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3">
              {invitedCode && mode === 'join' && (
                <div className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs text-indigo-950 font-semibold flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Undangan rapat terdeteksi untuk ruangan{' '}
                    <strong className="font-mono">{invitedCode.split('').join('-')}</strong>! Isi
                    namamu lalu langsung masuk.
                  </span>
                </div>
              )}

              {!connected && isRemoteWithoutBackend && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-950 font-semibold leading-snug">
                  <strong>Info Deploy Vercel:</strong> Backend Socket.io belum ditautkan. Isi env{' '}
                  <code className="font-mono bg-amber-100 px-1 rounded">VITE_SERVER_URL</code> di
                  dashboard Vercel.
                </div>
              )}

              {/* Live Mini Employee ID Preview */}
              <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-slate-300 shrink-0 shadow-sm">
                  <EmployeeAvatar avatarId={avatarId} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-mono font-extrabold text-indigo-600 uppercase">
                    PREVIEW ID CARD KARYAWAN
                  </div>
                  <div className="font-extrabold text-sm sm:text-base text-slate-900 truncate leading-tight">
                    {playerName.trim() || 'Nama Karyawan'}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Divisi {department}
                  </div>
                </div>
              </div>

              {/* Player Name (+ Room Code side-by-side in Join Mode to stay compact!) */}
              <div className={mode === 'join' ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5' : ''}>
                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Nama Karyawan (Tampil di ID Card)
                  </label>
                  <input
                    ref={nameInputRef}
                    type="text"
                    required
                    maxLength={20}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Contoh: Budi, Ani, Raka..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>

                {mode === 'join' && (
                  <div>
                    <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                      Kode Ruangan (4 Huruf)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={7}
                      value={roomCode}
                      onChange={(e) =>
                        setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                      }
                      placeholder="A-B-C-D"
                      className="w-full px-3 py-2 rounded-xl border-2 border-indigo-300 bg-indigo-50/40 font-mono text-sm font-extrabold tracking-[0.22em] text-center uppercase text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* Department Picker */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1 flex items-center gap-1">
                  <Briefcase className="w-3 h-3 text-slate-500" /> Divisi Kantor
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {DEPARTMENTS.map((dept) => (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => setDepartment(dept)}
                      className={`py-1 px-2 rounded-lg text-[11px] font-bold border transition-colors truncate ${
                        department === dept
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {dept}
                    </button>
                  ))}
                </div>
              </div>

              {/* Balanced 5x2 Square Avatar Picker (True 1:1 proportions, zero distortion) */}
              <div>
                <label className="block text-[11px] font-extrabold text-slate-700 mb-1.5">
                  Pilih Foto ID Card
                </label>
                <div className="grid grid-cols-5 gap-2 justify-items-center">
                  {EMPLOYEE_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      className={`relative rounded-xl overflow-hidden border-2 w-14 h-14 sm:w-[60px] sm:h-[60px] aspect-square transition-all ${
                        avatarId === av.id
                          ? 'border-indigo-600 ring-2 ring-indigo-400/50 scale-105 shadow-sm'
                          : 'border-slate-200 hover:border-slate-400 opacity-85 hover:opacity-100'
                      }`}
                    >
                      <EmployeeAvatar avatarId={av.id} className="w-full h-full" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={
                  !connected ||
                  !playerName.trim() ||
                  (mode === 'join' && roomCode.replace(/[^A-Z0-9]/g, '').length < 4) ||
                  submitting
                }
                className={`w-full py-2.5 rounded-2xl text-sm font-extrabold text-white shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-45 ${
                  mode === 'create'
                    ? 'bg-slate-900 hover:bg-slate-800 shadow-slate-900/20'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25'
                }`}
              >
                <span>
                  {submitting
                    ? 'Memproses...'
                    : mode === 'create'
                      ? 'Buka Ruang Rapat Baru'
                      : 'Masuk Ruang Rapat'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Landing-Page-Only Always-Visible Footer */}
      <footer className="relative z-10 shrink-0 py-2.5 px-4 border-t border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Subtle Server Status */}
          <div className="flex items-center">
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                connected
                  ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50/90 text-amber-700 border-amber-200'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  connected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
                }`}
              />
              {reconnecting ? 'Menyambung...' : connected ? 'Server Online' : 'Menghubungkan...'}
            </span>
          </div>

          {/* Center: Built by yumastudio.digital */}
          <p className="text-xs font-semibold text-slate-600 inline-flex items-center justify-center gap-1.5">
            <span>Built by</span>
            <a
              href="https://yumastudio.digital/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-extrabold text-indigo-600 hover:text-indigo-800 underline decoration-indigo-300 underline-offset-2 transition-colors"
            >
              yumastudio.digital
              <ExternalLink className="w-3 h-3" />
            </a>
          </p>

          {/* Right: Panduan Role Button */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Panduan Role
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
