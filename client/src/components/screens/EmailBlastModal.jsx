import React from 'react';
import { AlertTriangle, Clock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { AlumniClueBadge } from '../icons/GameIcons';

export default function EmailBlastModal({ report, secondsLeft }) {
  if (!report) return null;

  const isResign = report.outcomeType === 'RESIGN';
  const isBackup = report.outcomeType === 'BACKUP_AMAN';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-lg rounded-3xl bg-white text-slate-900 border border-slate-200 shadow-2xl overflow-hidden animate-slide-down">
        {/* Email Window Top Chrome */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-red-600">
              <Mail className="w-4 h-4" />
            </span>
            <div>
              <div className="text-xs font-extrabold tracking-wide uppercase">
                EMAIL BLAST HRD — HARI KE-{report.day}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">
                Notifikasi Internal • Office Sabotase Game Party
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 font-mono text-xs font-extrabold">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            {secondsLeft}s
          </span>
        </div>

        {/* Email Headers */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs space-y-1 font-mono">
          <div>
            <span className="text-slate-400 font-bold">From:</span>{' '}
            <span className="font-bold text-slate-800">{report.from}</span>
          </div>
          <div>
            <span className="text-slate-400 font-bold">To:</span>{' '}
            <span className="text-slate-700">{report.to}</span>
          </div>
          <div>
            <span className="text-slate-400 font-bold">Subject:</span>{' '}
            <span className="font-extrabold text-slate-900">{report.subject}</span>
          </div>
        </div>

        {/* Email Body */}
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
              {report.headline}
            </h2>

            {isResign && (
              <span className="rubber-stamp px-3 py-1 rounded text-xs shrink-0 -rotate-6 animate-stamp-slam">
                RESIGN
              </span>
            )}
            {isBackup && (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 border-2 border-emerald-500 text-emerald-800 text-xs font-black shrink-0">
                <ShieldCheck className="w-4 h-4" /> BACKUP AMAN
              </span>
            )}
          </div>

          <p className="text-sm text-slate-600 leading-relaxed font-medium">{report.body}</p>

          {/* Random Office Event Card */}
          {report.event && (
            <div
              className={`rounded-2xl p-3.5 border text-xs space-y-1 ${
                report.event.type === 'SIDAK_DIREKSI'
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : report.event.type === 'SERVER_DOWN'
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-950'
              }`}
            >
              <div className="font-extrabold flex items-center gap-1.5 text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {report.event.title}
              </div>
              <p className="font-semibold leading-relaxed">
                {report.event.fact || report.event.description}
              </p>
            </div>
          )}

          {/* Grup Alumni Morning Clue Badge (SVG Icon, no emoji) */}
          {report.alumniClue && (
            <div className="rounded-2xl p-3.5 bg-purple-50 border border-purple-200 flex items-center gap-3">
              <AlumniClueBadge iconId={report.alumniClue.iconId} size="lg" />
              <div className="text-xs text-purple-950">
                <div className="font-extrabold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  Petunjuk Papan Grup Alumni
                </div>
                <p className="font-semibold opacity-85 mt-0.5">
                  Para alumni menitipkan sinyal <strong>{report.alumniClue.label}</strong> untuk
                  bahan Rapat Evaluasi hari ini!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
