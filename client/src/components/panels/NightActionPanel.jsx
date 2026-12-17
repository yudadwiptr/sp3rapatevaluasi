import React from 'react';
import {
  CheckCircle2,
  Coffee,
  Crown,
  Moon,
  ServerCrash,
  Shield,
  StickyNote,
  Terminal,
  Users,
  Crosshair,
} from 'lucide-react';
import { ROLES_META } from '../../lib/rolesMeta';

export default function NightActionPanel({
  room,
  privateState,
  magangDraft,
  onConfirmMagang,
  onClearMagang,
  onMarkReady,
}) {
  if (!room || !privateState?.role) return null;

  const role = privateState.role;
  const meta = ROLES_META[role];
  const isServerDown = room.activeEvent?.type === 'SERVER_DOWN';
  const submitted = privateState.nightActionSubmitted;
  const ready = privateState.readyForMorning;

  const isPassiveTonight =
    role === 'KARYAWAN_TELADAN' ||
    role === 'ANAK_BOS' ||
    role === 'BUZZER_KANTOR' ||
    role === 'INCAR_PESANGON' ||
    (role === 'ANAK_IT' && isServerDown);

  const playerName = (id) => room.players.find((p) => p.id === id)?.name || '...';

  const latestTonightLog = privateState.investigationLogs?.find((l) => l.day === room.day);

  return (
    <div className="rounded-2xl border border-red-900/60 bg-slate-900/95 p-3 text-slate-100 shadow-lg shadow-red-950/30 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400">
            {role === 'PENJILAT' ? (
              <Crosshair className="w-4 h-4" />
            ) : role === 'ANAK_IT' ? (
              <Terminal className="w-4 h-4" />
            ) : role === 'MENTOR_BAIK' ? (
              <Shield className="w-4 h-4" />
            ) : role === 'ANAK_MAGANG' ? (
              <Users className="w-4 h-4" />
            ) : role === 'ANAK_BOS' ? (
              <Crown className="w-4 h-4 text-amber-300" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-red-300 flex items-center gap-2">
              <span>Aksi Jam Lembur • {meta?.name}</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-amber-200 text-[9px] font-bold">
                <Coffee className="w-2.5 h-2.5" /> Kopi ke-{room.day}
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium">{meta?.nightActionLabel}</p>
          </div>
        </div>

        {(submitted || ready) && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-extrabold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {submitted ? 'Aksi Terkunci' : 'Siap Menuju Pagi'}
          </span>
        )}
      </div>

      {/* Special SERVER_DOWN block for Anak IT */}
      {role === 'ANAK_IT' && isServerDown && (
        <div className="rounded-xl bg-red-950/70 border border-red-600/70 p-3 flex items-start gap-2.5 text-xs text-red-200">
          <ServerCrash className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-red-300">ERROR 503 — SERVER LOG DOWN!</div>
            <p className="mt-0.5">
              Event <strong>Server Down</strong> aktif malam ini. Kamu tidak dapat memeriksa log
              karyawan hingga besok malam.
            </p>
          </div>
        </div>
      )}

      {/* Instant Investigation Log Output (Anak IT / Anak Magang) */}
      {latestTonightLog && (
        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/50 p-3 font-mono text-xs text-emerald-200 animate-slide-down">
          <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold mb-1">
            [HASIL INVESTIGASI MALAM {room.day}]
          </div>
          <div className="font-bold text-sm text-white">{latestTonightLog.summary}</div>
        </div>
      )}

      {/* Anak Magang 2-target confirmation bar */}
      {role === 'ANAK_MAGANG' && !submitted && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/80 border border-cyan-800/60 p-3">
          <div className="text-xs">
            <span className="text-slate-400 font-semibold">Target dipilih ({magangDraft.length}/2): </span>
            <span className="font-extrabold text-cyan-300">
              {magangDraft.length > 0 ? magangDraft.map(playerName).join(' vs ') : 'Klik 2 ID Card karyawan'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {magangDraft.length > 0 && (
              <button
                type="button"
                onClick={onClearMagang}
                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              disabled={magangDraft.length !== 2}
              onClick={onConfirmMagang}
              className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white transition-colors"
            >
              Bandingkan Kubu
            </button>
          </div>
        </div>
      )}

      {/* Penjilat live selection feedback */}
      {role === 'PENJILAT' && privateState.nightActionSelection?.targetId && (
        <div className="text-xs text-rose-200 bg-rose-950/40 border border-rose-800/60 rounded-xl px-3 py-2">
          Target sabotase pilihanmu:{' '}
          <strong className="text-white">
            {playerName(privateState.nightActionSelection.targetId)}
          </strong>{' '}
          (Kamu masih bisa mengubah pilihan sebelum timer selesai).
        </div>
      )}

      {/* Mentor Baik feedback */}
      {role === 'MENTOR_BAIK' && privateState.nightActionSelection?.targetId && (
        <div className="text-xs text-emerald-200 bg-emerald-950/40 border border-emerald-800/60 rounded-xl px-3 py-2">
          Backup aktif untuk:{' '}
          <strong className="text-white">
            {playerName(privateState.nightActionSelection.targetId)}
          </strong>
          . Kerjaan mereka aman malam ini!
        </div>
      )}

      {/* Passive roles sticky-note nudge + Ready button */}
      {isPassiveTonight && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 text-xs text-amber-200/90">
            <StickyNote className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              Klik ikon <strong>Sticky Note</strong> di ID Card karyawan mana pun untuk mencatat
              kecurigaan pribadimu!
            </span>
          </div>
          {!ready && (
            <button
              type="button"
              onClick={onMarkReady}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow transition-colors shrink-0"
            >
              Tutup Laptop (Siap Pagi)
            </button>
          )}
        </div>
      )}
    </div>
  );
}
