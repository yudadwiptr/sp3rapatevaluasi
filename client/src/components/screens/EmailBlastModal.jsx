import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coffee,
  Mail,
  ShieldCheck,
  Sparkles,
  UserX,
} from 'lucide-react';
import { AlumniClueBadge } from '../icons/GameIcons';
import EmployeeAvatar from '../cards/EmployeeAvatar';
import { DEPARTMENT_COLORS } from '../../lib/rolesMeta';

export default function EmailBlastModal({
  report,
  players = [],
  secondsLeft = 0,
  totalSeconds = 8,
}) {
  if (!report) return null;

  const isResign = report.outcomeType === 'RESIGN';
  const isBackup = report.outcomeType === 'BACKUP_AMAN';
  const victim = report.victimId ? players.find((p) => p.id === report.victimId) : null;
  const victimDeptColor = victim ? DEPARTMENT_COLORS[victim.department] || 'bg-slate-600' : 'bg-slate-600';
  const pct = Math.max(0, Math.min(100, (secondsLeft / Math.max(totalSeconds, 1)) * 100));

  const priorityBadge = isResign
    ? { label: 'PRIORITAS TINGGI', cls: 'bg-red-500/20 text-red-300 border-red-500/40' }
    : isBackup
      ? { label: 'SISTEM AMAN', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' }
      : { label: 'INFO HARIAN', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-xl rounded-3xl bg-white text-slate-900 border border-slate-200/90 shadow-2xl shadow-slate-950/50 overflow-hidden animate-slide-down">
        {/* Top Corporate Mail Client Bar */}
        <div className="bg-slate-950 text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
                isResign
                  ? 'bg-red-600'
                  : isBackup
                    ? 'bg-emerald-600'
                    : 'bg-indigo-600'
              }`}
            >
              <Mail className="w-4 h-4 text-white" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black tracking-wide uppercase">
                  Email Blast HRD • Hari {report.day}
                </span>
                <span
                  className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border ${priorityBadge.cls}`}
                >
                  {priorityBadge.label}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-medium truncate">
                Pengumuman Resmi Kantor — Bukan Penjilat
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/10 font-mono text-xs font-extrabold shrink-0">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{secondsLeft}s</span>
          </div>
        </div>

        {/* Live Countdown Progress Strip */}
        <div className="w-full h-1 bg-slate-200">
          <div
            className={`h-full transition-all duration-300 ease-linear ${
              isResign ? 'bg-red-600' : isBackup ? 'bg-emerald-500' : 'bg-indigo-600'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Neatly Aligned Email Metadata Table */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/90">
          <div className="grid grid-cols-[62px_1fr] gap-y-1.5 gap-x-2 items-center text-xs">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Dari
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[9px] font-black flex items-center justify-center shrink-0">
                HR
              </span>
              <span className="font-bold text-slate-800 truncate">{report.from}</span>
            </div>

            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Kepada
            </span>
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-700 font-bold text-[11px]">
                All Staff
              </span>
              <span className="text-slate-500 font-mono text-[11px] truncate hidden sm:inline">
                &lt;karyawan@sabotasekantor.id&gt;
              </span>
            </div>

            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Subjek
            </span>
            <span className="font-extrabold text-slate-900 leading-snug">{report.subject}</span>
          </div>
        </div>

        {/* Main Email Body */}
        <div className="p-5 space-y-4">
          {/* Structured Outcome Hero Card */}
          {isResign ? (
            <div className="relative rounded-2xl border-2 border-red-200 bg-gradient-to-br from-red-50/90 via-white to-rose-50/70 p-4 flex items-center gap-4 overflow-hidden">
              {/* Victim Avatar */}
              <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-red-300 bg-slate-100 shrink-0 grayscale contrast-90 shadow-sm">
                {victim ? (
                  <EmployeeAvatar avatarId={victim.avatarId} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-red-100 text-red-600">
                    <UserX className="w-7 h-7" />
                  </div>
                )}
              </div>

              {/* Victim Summary */}
              <div className="min-w-0 flex-1 pr-20 sm:pr-24">
                {victim && (
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="font-mono text-[10px] font-extrabold text-slate-500">
                      {victim.employeeCode}
                    </span>
                    <span
                      className={`${victimDeptColor} text-white text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded`}
                    >
                      {victim.department}
                    </span>
                  </div>
                )}
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  {report.headline}
                </h2>
                <p className="text-[11px] font-bold text-red-700 mt-0.5">
                  Akun resmi dipindahkan ke Grup Alumni
                </p>
              </div>

              {/* Crisp Tilted RESIGN Rubber Stamp */}
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none select-none">
                <span className="rubber-stamp inline-block px-3 py-1 rounded-md text-xs sm:text-sm -rotate-12 animate-stamp-slam">
                  RESIGN
                </span>
              </div>
            </div>
          ) : isBackup ? (
            <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-teal-50/80 p-4 flex items-center gap-4">
              <img
                src="/assets/roles/mentor-baik.png"
                alt="Mentor Baik"
                className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-400 shrink-0 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-black mb-1">
                  <ShieldCheck className="w-3 h-3" /> BACKUP AMAN
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  {report.headline}
                </h2>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-white to-indigo-50/60 p-4 flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
                  Laporan Malam Lembur
                </div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  {report.headline}
                </h2>
              </div>
            </div>
          )}

          {/* Narrative Paragraph */}
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium px-0.5">
            {report.body}
          </p>

          {/* Attachments Row: Random Office Event & Alumni Clue */}
          {(report.event || report.alumniClue) && (
            <div className="space-y-2.5 pt-1">
              {report.event && (
                <div
                  className={`rounded-2xl p-3.5 border flex items-start gap-3 text-xs ${
                    report.event.type === 'SIDAK_DIREKSI'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : report.event.type === 'SERVER_DOWN'
                        ? 'bg-red-50 border-red-200 text-red-950'
                        : 'bg-indigo-50 border-indigo-200 text-indigo-950'
                  }`}
                >
                  <span className="p-2 rounded-xl bg-white/80 border border-black/10 shrink-0 mt-0.5">
                    {report.event.type === 'GOSIP_PANTRY' ? (
                      <Coffee className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="font-extrabold text-xs sm:text-sm">{report.event.title}</div>
                    <p className="font-semibold leading-relaxed mt-0.5 opacity-90">
                      {report.event.fact || report.event.description}
                    </p>
                  </div>
                </div>
              )}

              {report.alumniClue && (
                <div className="rounded-2xl p-3.5 bg-purple-50 border border-purple-200 flex items-center gap-3">
                  <AlumniClueBadge iconId={report.alumniClue.iconId} size="md" />
                  <div className="text-xs text-purple-950 min-w-0">
                    <div className="font-extrabold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                      Petunjuk Papan Grup Alumni
                    </div>
                    <p className="font-semibold opacity-85 mt-0.5">
                      Para alumni menitipkan sinyal <strong>{report.alumniClue.label}</strong> untuk
                      bahan Rapat Evaluasi hari ini.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subtle Corporate Signature Footer */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>— Divisi Human Resources • Bukan Penjilat</span>
            <span>Menuju Rapat Evaluasi...</span>
          </div>
        </div>
      </div>
    </div>
  );
}
