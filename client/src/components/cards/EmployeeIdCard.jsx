import React from 'react';
import {
  Bot,
  Crown,
  Megaphone,
  StickyNote,
  WifiOff,
  CheckCircle2,
  Check,
  Shield,
  Terminal,
  Crosshair,
  Users,
  Gavel,
  Pin,
} from 'lucide-react';
import EmployeeAvatar from './EmployeeAvatar';
import { WolfIcon } from '../icons/GameIcons';
import { DEPARTMENT_COLORS, ROLES_META } from '../../lib/rolesMeta';

export default function EmployeeIdCard({
  player,
  isMe,
  isNight,
  phase,
  compact = false,
  isAccusedNow,
  voteCount = 0,
  isMyDayVote = false,
  isPenjilatPartner = false,
  penjilatVoteCount = 0,
  isSelectedForNight = false,
  stickyNote = null,
  onOpenStickyNote,
  onCcKeBos,
  onDayVote,
  onNightSelect,
  canDayAct = false,
  nightActionLabel = null,
  nightActionIcon = null,
  nightActionDisabled = false,
  showKick = false,
  onKick,
}) {
  const isEliminated = player.status !== 'ALIVE';
  const deptColor = DEPARTMENT_COLORS[player.department] || 'bg-slate-600';
  const revealedRole = phase === 'GAME_OVER' && player.role ? ROLES_META[player.role] : null;

  const NightIcon =
    nightActionIcon === 'sabotage'
      ? Crosshair
      : nightActionIcon === 'it'
        ? Terminal
        : nightActionIcon === 'mentor'
          ? Shield
          : nightActionIcon === 'magang'
            ? Users
            : CheckCircle2;

  return (
    <div
      className={`relative flex flex-col ${compact ? 'pt-2' : 'pt-3'} transition-all duration-300 ${
        isEliminated ? 'opacity-80' : 'hover:-translate-y-0.5'
      }`}
    >
      {/* Top Metallic Lanyard Clip */}
      <div
        className={`mx-auto flex flex-col items-center z-10 pointer-events-none select-none ${
          compact ? '-mb-2' : '-mb-2.5'
        }`}
      >
        <div
          className={`${compact ? 'w-2 h-2.5' : 'w-2.5 h-3.5'} rounded-t-sm ${
            isNight ? 'bg-red-800/90' : 'bg-indigo-700'
          }`}
        />
        <div
          className={`${
            compact ? 'w-6 h-3' : 'w-7 h-4'
          } rounded-sm bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 border border-slate-500 shadow-sm flex items-center justify-center`}
        >
          <div
            className={`${
              compact ? 'w-1.5 h-1.5' : 'w-2 h-2'
            } rounded-full bg-slate-600 border border-slate-300`}
          />
        </div>
      </div>

      {/* Main ID Card Body */}
      <div
        className={`relative rounded-2xl border-2 overflow-hidden flex flex-col transition-all duration-300 ${
          isNight
            ? isSelectedForNight
              ? 'bg-slate-900 border-red-500 shadow-lg shadow-red-900/40 ring-2 ring-red-500/40'
              : 'bg-slate-900/95 border-slate-700/90 shadow-lg shadow-black/40'
            : isAccusedNow
              ? 'bg-white border-red-500 shadow-lg shadow-red-200 ring-2 ring-red-400/50'
              : isMyDayVote
                ? 'bg-amber-50/70 border-amber-500 shadow-md ring-2 ring-amber-400/40'
                : 'bg-white border-slate-200/95 shadow-sm hover:shadow-md'
        }`}
      >
        {/* Corporate Header Strip */}
        <div
          className={`${deptColor} ${
            compact ? 'px-2 pt-2 pb-1' : 'px-2.5 pt-3 pb-1.5'
          } flex items-center justify-between text-white`}
        >
          <span className="font-mono text-[9px] sm:text-[10px] font-bold tracking-wider opacity-90">
            {player.employeeCode}
          </span>
          <span className="text-[9px] font-bold uppercase tracking-wide bg-black/20 px-1.5 py-0.5 rounded truncate max-w-[60%]">
            {player.department}
          </span>
        </div>

        {/* Portrait Frame */}
        <div className={compact ? 'relative p-1.5 pb-1' : 'relative p-2.5 pb-1.5'}>
          <div
            className={`relative w-full rounded-xl overflow-hidden border-2 ${
              compact ? 'h-24 sm:h-[104px]' : 'aspect-square'
            } ${
              isNight ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-100'
            } ${isEliminated ? 'grayscale contrast-90 brightness-75' : ''}`}
          >
            {revealedRole ? (
              <img
                src={revealedRole.image}
                alt={revealedRole.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <EmployeeAvatar avatarId={player.avatarId} className="w-full h-full object-cover" />
            )}

            {/* Top-left indicators: Host / Bot / Offline */}
            <div className="absolute top-1 left-1 flex flex-wrap gap-1">
              {player.isHost && (
                <span
                  title="Host Ruangan"
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold shadow"
                >
                  <Crown className="w-2.5 h-2.5" /> HOST
                </span>
              )}
              {player.isBot && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-sky-300 text-[9px] font-bold shadow">
                  <Bot className="w-2.5 h-2.5" /> BOT
                </span>
              )}
              {!player.isBot && !player.connected && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-bold shadow">
                  <WifiOff className="w-2.5 h-2.5" /> DC
                </span>
              )}
            </div>

            {/* Top-right indicators: Teammate Penjilat / Night Done / Votes */}
            <div className="absolute top-1 right-1 flex flex-col items-end gap-1">
              {isPenjilatPartner && phase !== 'GAME_OVER' && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600/95 text-white text-[9px] font-extrabold shadow">
                  <WolfIcon className="w-2.5 h-2.5" /> PENJILAT
                </span>
              )}
              {penjilatVoteCount > 0 && isNight && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[9px] font-extrabold shadow animate-pulse">
                  <Crosshair className="w-2.5 h-2.5" /> {penjilatVoteCount}
                </span>
              )}
              {phase === 'RAPAT_EVALUASI' && voteCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold shadow-md">
                  <Gavel className="w-2.5 h-2.5" /> {voteCount}
                </span>
              )}
              {phase === 'JAM_LEMBUR' && !isEliminated && player.hasSubmittedNight && (
                <span
                  title="Sudah beraksi malam ini"
                  className="p-0.5 rounded-full bg-emerald-500/90 text-white shadow"
                >
                  <CheckCircle2 className="w-3 h-3" />
                </span>
              )}
            </div>

            {/* Live "CC ke Bos" glowing indicator */}
            {isAccusedNow && !isEliminated && (
              <div className="absolute bottom-1 inset-x-1 bg-red-600/95 text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded flex items-center justify-center gap-1 shadow-lg animate-bounce">
                <Megaphone className="w-2.5 h-2.5 shrink-0" /> DI-CC KE BOS!
              </div>
            )}

            {/* Personal Sticky Note (Visible ONLY to current player) */}
            {stickyNote && !isEliminated && (
              <button
                type="button"
                onClick={() => onOpenStickyNote?.(player)}
                title="Klik untuk edit sticky note pribadimu"
                className="sticky-note absolute bottom-1 left-1 max-w-[92%] text-left px-1.5 py-0.5 rounded-sm -rotate-2 border border-amber-400/80 text-slate-900 hover:scale-105 transition-transform"
              >
                <div className="text-[9px] font-extrabold leading-tight truncate flex items-center gap-0.5">
                  <Pin className="w-2.5 h-2.5 text-amber-800 shrink-0" />
                  <span className="truncate">{stickyNote.tag}</span>
                </div>
                {stickyNote.text && (
                  <div className="text-[8px] font-medium leading-tight truncate opacity-85">
                    {stickyNote.text}
                  </div>
                )}
              </button>
            )}

            {/* BIG DIAGONAL STAMP OVERLAY WHEN ELIMINATED */}
            {isEliminated && (
              <div className="absolute inset-0 flex items-center justify-center p-1.5 pointer-events-none select-none">
                {player.eliminatedReason === 'SP3' ? (
                  <img
                    src="/assets/ui/stamp-sp3.png"
                    alt="DI-SP3"
                    className={`${compact ? 'w-[86%] max-w-[115px]' : 'w-[92%] max-w-[155px]'} drop-shadow-lg animate-stamp-slam`}
                  />
                ) : (
                  <div
                    className={`rubber-stamp ${
                      isNight ? 'rubber-stamp-night' : ''
                    } ${compact ? 'px-2 py-0.5 text-sm' : 'px-3 py-1 text-lg sm:text-xl'} rounded-md animate-stamp-slam`}
                  >
                    RESIGN
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Employee Name & Status Footer */}
        <div
          className={`${
            compact ? 'px-2 pb-2 gap-1.5' : 'px-2.5 pb-2.5 gap-2'
          } flex-1 flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between gap-1">
              <h3
                className={`font-extrabold ${compact ? 'text-xs' : 'text-sm'} truncate ${
                  isNight ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                {player.name}
                {isMe && (
                  <span
                    className={`ml-1 text-[9px] font-bold px-1 py-0.5 rounded ${
                      isNight
                        ? 'bg-indigo-500/30 text-indigo-300'
                        : 'bg-indigo-100 text-indigo-700'
                    }`}
                  >
                    Kamu
                  </span>
                )}
              </h3>

              {/* Quick sticky note button */}
              {!isMe &&
                !isEliminated &&
                (phase === 'JAM_LEMBUR' || phase === 'RAPAT_EVALUASI') &&
                onOpenStickyNote && (
                  <button
                    type="button"
                    onClick={() => onOpenStickyNote(player)}
                    title="Tempel Sticky Note Curiga (Pribadi)"
                    className={`p-1 rounded-md transition-colors shrink-0 ${
                      stickyNote
                        ? 'bg-amber-300 text-slate-900'
                        : isNight
                          ? 'text-slate-400 hover:bg-slate-800 hover:text-amber-300'
                          : 'text-slate-400 hover:bg-amber-100 hover:text-amber-700'
                    }`}
                  >
                    <StickyNote className="w-3 h-3" />
                  </button>
                )}
            </div>

            {revealedRole ? (
              <div className="mt-1 flex flex-wrap items-center gap-1">
                <span
                  className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border ${revealedRole.badgeClass}`}
                >
                  {revealedRole.name}
                </span>
                <span className="text-[9px] text-slate-500 font-semibold">
                  {revealedRole.teamLabel}
                </span>
              </div>
            ) : (
              <div
                className={`${
                  compact ? 'text-[10px]' : 'text-[11px]'
                } font-medium flex items-center gap-1 ${
                  isNight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isEliminated ? (
                  <span>
                    {player.eliminatedReason === 'SP3'
                      ? `Di-SP3 (H${player.eliminatedDay})`
                      : `Resign (M${player.eliminatedDay})`}
                  </span>
                ) : phase === 'RAPAT_EVALUASI' && player.hasVotedDay ? (
                  <span className="inline-flex items-center gap-0.5 text-emerald-600 font-bold">
                    <Check className="w-3 h-3" /> Sudah vote
                  </span>
                ) : (
                  <span>Aktif Bekerja</span>
                )}
              </div>
            )}
          </div>

          {showKick && onKick && !isMe && (
            <button
              type="button"
              onClick={() => onKick(player.id)}
              className="w-full py-1 rounded-lg text-[11px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors"
            >
              Keluarkan
            </button>
          )}

          {/* Day Phase Actions: CC ke Bos + Vote SP3 */}
          {phase === 'RAPAT_EVALUASI' && canDayAct && !isMe && !isEliminated && (
            <div className="grid grid-cols-2 gap-1 pt-0.5">
              <button
                type="button"
                onClick={() => onCcKeBos?.(player.id)}
                className="flex items-center justify-center gap-1 py-1 px-1 rounded-lg text-[10px] font-extrabold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 transition-colors"
                title="CC ke Bos (Tuduh visual ke semua layar)"
              >
                <Megaphone className="w-3 h-3 shrink-0" />
                <span className="truncate">CC Bos</span>
              </button>
              <button
                type="button"
                onClick={() => onDayVote?.(player.id)}
                className={`flex items-center justify-center gap-1 py-1 px-1 rounded-lg text-[10px] font-extrabold border transition-colors ${
                  isMyDayVote
                    ? 'bg-red-600 text-white border-red-700 shadow-sm'
                    : 'bg-amber-50 hover:bg-red-600 text-amber-900 hover:text-white border-amber-300 hover:border-red-700'
                }`}
              >
                <Gavel className="w-3 h-3 shrink-0" />
                <span className="truncate">{isMyDayVote ? 'Di-Vote' : 'SP3'}</span>
              </button>
            </div>
          )}

          {/* Night Phase Action Button */}
          {phase === 'JAM_LEMBUR' && nightActionLabel && !isEliminated && (
            <button
              type="button"
              disabled={nightActionDisabled}
              onClick={() => onNightSelect?.(player.id)}
              className={`w-full flex items-center justify-center gap-1 py-1 px-1.5 rounded-lg text-[10px] font-extrabold border transition-all ${
                isSelectedForNight
                  ? 'bg-red-600 text-white border-red-400 shadow-md shadow-red-900/40'
                  : nightActionDisabled
                    ? 'bg-slate-800/60 text-slate-500 border-slate-700 cursor-not-allowed'
                    : 'bg-slate-800 hover:bg-red-600/90 text-slate-100 border-slate-600 hover:border-red-400'
              }`}
            >
              <NightIcon className="w-3 h-3 shrink-0" />
              <span className="truncate">{nightActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
