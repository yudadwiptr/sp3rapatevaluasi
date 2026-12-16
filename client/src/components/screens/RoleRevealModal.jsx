import React from 'react';
import { Clock, ShieldAlert } from 'lucide-react';
import { ROLES_META } from '../../lib/rolesMeta';
import { WolfIcon } from '../icons/GameIcons';

export default function RoleRevealModal({ privateState, secondsLeft }) {
  if (!privateState?.role) return null;
  const meta = ROLES_META[privateState.role];
  if (!meta) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-sm flex flex-col items-center animate-slide-down">
        {/* Lanyard Clip */}
        <div className="flex flex-col items-center -mb-3 z-10">
          <div className="w-5 h-10 bg-gradient-to-b from-indigo-700 to-indigo-500 rounded-t-sm shadow" />
          <div className="w-12 h-6 rounded-md bg-gradient-to-b from-slate-200 to-slate-400 border-2 border-slate-600 shadow-md flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-slate-700" />
          </div>
        </div>

        {/* Employee Role ID Card */}
        <div className="w-full rounded-3xl bg-white text-slate-900 border-4 border-slate-200 shadow-2xl overflow-hidden">
          <div
            className={`bg-gradient-to-r ${meta.accentBg} px-5 pt-6 pb-3 text-center text-white`}
          >
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] opacity-90">
              SURAT TUGAS RAHASIA
            </div>
            <h2 className="text-2xl font-black tracking-tight mt-0.5">{meta.name}</h2>
            <span className="inline-block mt-1 px-3 py-0.5 rounded-full bg-black/25 text-xs font-extrabold">
              {meta.teamLabel}
            </span>
          </div>

          <div className="p-5 space-y-4">
            <div className="w-52 h-52 mx-auto rounded-2xl overflow-hidden border-4 border-slate-900 shadow-lg">
              <img
                src={meta.image}
                alt={meta.name}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-center text-sm font-semibold text-slate-700 leading-relaxed">
              {meta.tagline}
            </p>

            {/* Teammates reveal for Penjilat / Buzzer */}
            {privateState.penjilatTeammates?.length > 0 && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-900 text-center">
                <div className="font-extrabold flex items-center justify-center gap-1.5 mb-1.5">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  Rekan Penjilat di Kantor Ini:
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {privateState.penjilatTeammates.map((t) => (
                    <span
                      key={t.id}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-extrabold"
                    >
                      <WolfIcon className="w-3 h-3" />
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Countdown footer */}
            <div className="pt-1 flex items-center justify-center gap-2 text-xs font-extrabold text-slate-500">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Jam Lembur dimulai dalam {secondsLeft} detik...</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
