import React, { useState } from 'react';
import { Eye, EyeOff, ShieldAlert, Terminal, Users } from 'lucide-react';
import { ROLES_META } from '../../lib/rolesMeta';
import { WolfIcon } from '../icons/GameIcons';

export default function MyRoleCard({ privateState, isNight }) {
  const [hidden, setHidden] = useState(false);

  if (!privateState?.role) return null;
  const meta = ROLES_META[privateState.role];
  if (!meta) return null;

  return (
    <div
      className={`rounded-2xl border overflow-hidden transition-colors duration-700 ease-in-out backdrop-blur-md shadow-md ${
        isNight
          ? 'bg-slate-950/82 border-slate-800/90 text-slate-100'
          : 'bg-white/90 border-white/80 text-slate-900'
      }`}
    >
      {/* Header */}
      <div
        className={`px-3 py-2 flex items-center justify-between border-b transition-colors duration-700 ease-in-out ${
          isNight ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-slate-50'
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-extrabold uppercase tracking-wider opacity-80">
            Kartu Role Pribadi
          </span>
        </div>
        <button
          type="button"
          onClick={() => setHidden((v) => !v)}
          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-md transition-colors ${
            isNight
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              : 'bg-slate-200/70 hover:bg-slate-200 text-slate-700'
          }`}
        >
          {hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
          {hidden ? 'Tampilkan' : 'Sembunyikan'}
        </button>
      </div>

      {hidden ? (
        <div className="p-5 text-center">
          <p className={`text-xs font-semibold ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
            Mode Privasi Aktif — Klik &ldquo;Tampilkan&rdquo; untuk melihat role rahasiamu.
          </p>
        </div>
      ) : (
        <div className="p-3 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <img
              src={meta.image}
              alt={meta.name}
              className={`w-14 h-14 rounded-xl object-cover border-2 shrink-0 ${
                isNight ? 'border-slate-700' : 'border-slate-200'
              }`}
            />
            <div className="min-w-0">
              <span
                className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full border mb-0.5 ${
                  isNight ? meta.darkBadgeClass : meta.badgeClass
                }`}
              >
                {meta.teamLabel}
              </span>
              <h3 className="font-extrabold text-sm leading-tight truncate">{meta.name}</h3>
              <p
                className={`text-[11px] leading-snug mt-0.5 ${
                  isNight ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {meta.tagline}
              </p>
            </div>
          </div>

          {/* Penjilat Teammates Box */}
          {privateState.penjilatTeammates?.length > 0 && (
            <div
              className={`rounded-xl p-2.5 border text-xs ${
                isNight
                  ? 'bg-red-950/40 border-red-800/70 text-red-200'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="font-extrabold flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                Daftar Penjilat Kantor:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {privateState.penjilatTeammates.map((t) => (
                  <span
                    key={t.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold text-[11px] ${
                      t.status !== 'ALIVE'
                        ? 'line-through opacity-60 bg-black/20'
                        : isNight
                          ? 'bg-red-900/70 text-red-100'
                          : 'bg-red-200/80 text-red-900'
                    }`}
                  >
                    <WolfIcon className="w-3 h-3 shrink-0" />
                    {t.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Investigation Logs History */}
          {privateState.investigationLogs?.length > 0 && (
            <div
              className={`rounded-xl p-2.5 border text-xs space-y-1.5 ${
                isNight
                  ? 'bg-slate-950 border-sky-800/60 text-sky-200'
                  : 'bg-sky-50 border-sky-200 text-sky-950'
              }`}
            >
              <div className="font-extrabold flex items-center gap-1.5">
                {privateState.role === 'ANAK_IT' ? (
                  <Terminal className="w-3.5 h-3.5 text-sky-500" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-teal-500" />
                )}
                Catatan Investigasi Pribadi:
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                {privateState.investigationLogs.map((log) => (
                  <div
                    key={log.id}
                    className={`font-mono text-[10px] p-1.5 rounded-lg ${
                      isNight ? 'bg-slate-900 text-emerald-300' : 'bg-white border border-sky-100'
                    }`}
                  >
                    <span className="opacity-65">[Malam {log.day}]</span> {log.summary}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
