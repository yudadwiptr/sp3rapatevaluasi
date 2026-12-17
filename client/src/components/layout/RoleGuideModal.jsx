import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { ROLES_META } from '../../lib/rolesMeta';

const ROLE_ORDER = [
  'PENJILAT',
  'BUZZER_KANTOR',
  'ANAK_IT',
  'MENTOR_BAIK',
  'ANAK_MAGANG',
  'ANAK_BOS',
  'KARYAWAN_TELADAN',
  'INCAR_PESANGON',
];

export default function RoleGuideModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden animate-slide-down">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-lg font-extrabold">Buku Panduan Karyawan & Daftar Role</h2>
            <p className="text-xs text-slate-500 font-medium">
              Balancing otomatis untuk 5–10 pemain • Event Kantor acak 25% tiap hari
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ROLE_ORDER.map((id) => {
              const role = ROLES_META[id];
              const isNetral = id === 'INCAR_PESANGON';
              const isBos = id === 'ANAK_BOS';
              return (
                <div
                  key={id}
                  className={`flex gap-3 p-3 rounded-xl border ${
                    isNetral
                      ? 'border-amber-300/90 bg-gradient-to-r from-amber-50/90 via-yellow-50/70 to-white'
                      : isBos
                        ? 'border-yellow-300/90 bg-gradient-to-r from-yellow-50/80 via-amber-50/40 to-white'
                        : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <img
                    src={role.image}
                    alt={role.name}
                    className="w-16 h-16 rounded-xl object-cover border border-slate-300 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-extrabold text-sm">{role.name}</h3>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border ${role.badgeClass}`}
                      >
                        {role.teamLabel}
                      </span>
                      {role.minPlayers > 5 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {role.minPlayers}+ Pemain
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{role.tagline}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1.5">
            <div className="font-extrabold flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-amber-600" />
              Random Event Kantor (Peluang 25% Tiap Hari)
            </div>
            <ul className="list-disc pl-4 space-y-1 font-medium">
              <li>
                <strong>Server Down:</strong> Anak IT tidak bisa memeriksa log server malam itu.
              </li>
              <li>
                <strong>Sidak Direksi:</strong> Durasi Rapat Evaluasi dipotong setengah jadi 60 detik!
              </li>
              <li>
                <strong>Gosip Pantry:</strong> HRD membocorkan 1 fakta acak di papan pagi (misal:
                minimal ada 1 Penjilat di antara 3 nama).
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
