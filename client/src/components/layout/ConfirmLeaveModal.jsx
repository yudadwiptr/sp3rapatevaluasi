import React from 'react';
import { AlertTriangle, LogOut, X } from 'lucide-react';

export default function ConfirmLeaveModal({ open, isMidGame, isNight, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className={`w-full max-w-sm rounded-3xl border shadow-2xl overflow-hidden animate-slide-down ${
          isNight
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between ${
            isNight ? 'border-slate-800 bg-slate-950/70' : 'border-slate-100 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-black tracking-tight">Konfirmasi Keluar</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className={`p-1.5 rounded-lg transition-colors ${
              isNight ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="space-y-1.5">
            <h3 className="text-base font-extrabold">
              Apakah kamu yakin ingin keluar dari ruang rapat?
            </h3>
            <p
              className={`text-xs leading-relaxed font-medium ${
                isNight ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {isMidGame
                ? 'Rapat Evaluasi sedang berlangsung. Jika kamu keluar sekarang, sesi permainanmu di ruangan ini akan berakhir.'
                : 'Kamu akan kembali ke halaman utama dan keluar dari daftar peserta ruangan ini.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className={`py-2.5 px-4 rounded-xl text-xs font-extrabold border transition-colors ${
                isNight
                  ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
              }`}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-extrabold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Ya, Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
