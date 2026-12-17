import React from 'react';
import {
  Bot,
  Crown,
  Flame,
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
  X,
} from 'lucide-react';
import EmployeeAvatar from './EmployeeAvatar';
import { WolfIcon } from '../icons/GameIcons';
import { DEPARTMENT_COLORS, ROLES_META } from '../../lib/rolesMeta';

export default function EmployeeIdCard({
  player,
  isMe,
  isNight,
  phase,
  layout = 'vertical', // 'vertical' | 'horizontal'
  fullHeight = false,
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
  const revealedRole =
    phase === 'GAME_OVER' && player.role
      ? ROLES_META[player.role]
      : player.revealedPublicRole
        ? ROLES_META[player.revealedPublicRole]
        : null;
  const isRevealedAnakBos =
    phase !== 'GAME_OVER' && player.revealedPublicRole === 'ANAK_BOS';
  const winStreak = player.winStreak || 0;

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

  /* ------------------------------------------------------------------
   * HORIZONTAL ID CARD (Right-Rail Meja Karyawan — equal full-height rows!)
   * ------------------------------------------------------------------ */
  if (layout === 'horizontal') {
    return (
      <div
        className={`relative flex flex-col pt-1.5 transition-all duration-200 ${
          fullHeight ? 'h-full min-h-[96px]' : ''
        } ${isEliminated ? 'opacity-85' : ''}`}
      >
        {/* Mini Metallic Lanyard Clip */}
        <div className="mx-auto flex flex-col items-center z-10 -mb-1.5 pointer-events-none select-none shrink-0">
          <div className="w-6 h-2.5 rounded-t-sm bg-gradient-to-b from-slate-200 to-slate-400 border border-slate-500 flex items-center justify-center">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
          </div>
        </div>

        {/* Horizontal Card Shell */}
        <div
          className={`relative rounded-xl border-2 overflow-hidden flex flex-col flex-1 transition-colors duration-700 ease-in-out ${
            isNight
              ? isSelectedForNight
                ? 'bg-slate-900/95 border-red-500 ring-1 ring-red-500/50 shadow-md shadow-red-950/50'
                : 'bg-slate-900/90 border-slate-700/90'
              : isAccusedNow
                ? 'bg-white border-red-500 ring-2 ring-red-400/50 shadow-md'
                : isMyDayVote
                  ? 'bg-amber-50/95 border-amber-500 ring-1 ring-amber-400/50'
                  : 'bg-white/95 border-slate-200/95 shadow-sm hover:border-slate-300'
          }`}
        >
          {/* Slim Corporate Header Bar */}
          <div
            className={`${deptColor} px-2 py-1 flex items-center justify-between gap-1 text-white shrink-0`}
          >
            <span className="font-mono text-[9px] font-bold tracking-wider opacity-95 truncate">
              {player.employeeCode} • {player.department}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {player.isHost && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded bg-amber-400 text-slate-950 text-[8px] font-black">
                  <Crown className="w-2.5 h-2.5" /> HOST
                </span>
              )}
              {winStreak >= 1 && (
                <span
                  title={`Menang ${winStreak}x beruntun di ruangan ini`}
                  className={`inline-flex items-center gap-0.5 px-1 rounded text-[8px] font-black ${
                    winStreak >= 2
                      ? 'bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 shadow-sm'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  <Flame className="w-2.5 h-2.5" /> {winStreak}x
                </span>
              )}
              {isRevealedAnakBos && (
                <span
                  title="Identitas Anak Bos terbongkar!"
                  className="inline-flex items-center gap-0.5 px-1 rounded bg-yellow-300 text-slate-950 text-[8px] font-black shadow"
                >
                  <Crown className="w-2.5 h-2.5" /> ANAK BOS
                </span>
              )}
              {player.isBot && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded bg-slate-950/60 text-sky-200 text-[8px] font-bold">
                  <Bot className="w-2.5 h-2.5" /> BOT
                </span>
              )}
              {!player.isBot && !player.connected && (
                <span className="inline-flex items-center px-1 rounded bg-rose-600 text-white text-[8px] font-bold">
                  <WifiOff className="w-2.5 h-2.5" />
                </span>
              )}
              {isPenjilatPartner && phase !== 'GAME_OVER' && (
                <span
                  title="Rekan Penjilat"
                  className="inline-flex items-center gap-0.5 px-1 rounded bg-red-600 text-white text-[8px] font-black"
                >
                  <WolfIcon className="w-2.5 h-2.5" />
                </span>
              )}
              {phase === 'RAPAT_EVALUASI' && voteCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 rounded-full bg-red-600 text-white text-[9px] font-black shadow">
                  <Gavel className="w-2.5 h-2.5" /> {voteCount}
                </span>
              )}
              {penjilatVoteCount > 0 && isNight && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded-full bg-rose-600 text-white text-[9px] font-black animate-pulse">
                  <Crosshair className="w-2.5 h-2.5" /> {penjilatVoteCount}
                </span>
              )}
              {phase === 'JAM_LEMBUR' && !isEliminated && player.hasSubmittedNight && (
                <CheckCircle2 className="w-3 h-3 text-emerald-300" />
              )}
            </div>
          </div>

          {/* Horizontal Body (Centers vertically inside equal-height slot) */}
          <div className="p-2 flex items-center gap-2.5 flex-1 relative">
            {/* Avatar Thumbnail */}
            <div
              className={`relative w-12 h-12 rounded-xl overflow-hidden border shrink-0 ${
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
                <EmployeeAvatar avatarId={player.avatarId} />
              )}
            </div>

            {/* Info + Actions */}
            <div
              className={`min-w-0 flex-1 flex flex-col justify-center gap-1 ${
                isEliminated ? 'pr-[72px]' : ''
              }`}
            >
              {/* Name Row */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className={`font-extrabold text-xs leading-tight truncate ${
                      isNight ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {player.name}
                  </span>
                  {isMe && (
                    <span
                      className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                        isNight
                          ? 'bg-indigo-500/30 text-indigo-300'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      Kamu
                    </span>
                  )}
                </div>

                {/* Sticky note or Kick icon button */}
                <div className="flex items-center gap-0.5 shrink-0">
                  {!isMe &&
                    !isEliminated &&
                    (phase === 'JAM_LEMBUR' || phase === 'RAPAT_EVALUASI') &&
                    onOpenStickyNote && (
                      <button
                        type="button"
                        onClick={() => onOpenStickyNote(player)}
                        title={stickyNote ? `Note: ${stickyNote.tag}` : 'Tempel Sticky Note Pribadi'}
                        className={`p-1 rounded transition-colors ${
                          stickyNote
                            ? 'bg-amber-300 text-slate-900'
                            : isNight
                              ? 'text-slate-400 hover:bg-slate-800 hover:text-amber-300'
                              : 'text-slate-400 hover:bg-amber-100 hover:text-amber-700'
                        }`}
                      >
                        <StickyNote className="w-3.5 h-3.5" />
                      </button>
                    )}

                  {showKick && onKick && !isMe && (
                    <button
                      type="button"
                      onClick={() => onKick(player.id)}
                      title="Keluarkan dari ruangan"
                      className="p-1 rounded text-rose-500 hover:bg-rose-100 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Status / Sticky Note Tag / Accused Pill */}
              <div className="flex items-center gap-1 flex-wrap">
                {isAccusedNow && !isEliminated ? (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black animate-pulse">
                    <Megaphone className="w-2.5 h-2.5" /> DI-CC KE BOS
                  </span>
                ) : stickyNote && !isEliminated ? (
                  <button
                    type="button"
                    onClick={() => onOpenStickyNote?.(player)}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-200 text-slate-900 text-[9px] font-extrabold truncate max-w-full"
                  >
                    <Pin className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{stickyNote.tag}</span>
                  </button>
                ) : (
                  <span
                    className={`text-[10px] font-semibold leading-none ${
                      isNight ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {isEliminated
                      ? player.eliminatedReason === 'SP3'
                        ? `Di-SP3 (Hari ${player.eliminatedDay})`
                        : `Resign (Malam ${player.eliminatedDay})`
                      : phase === 'LOBBY'
                        ? 'Siap Rapat'
                        : phase === 'RAPAT_EVALUASI' && player.hasVotedDay
                          ? 'Sudah vote'
                          : 'Aktif Bekerja'}
                  </span>
                )}
              </div>

              {/* Action Buttons Row */}
              {phase === 'RAPAT_EVALUASI' && canDayAct && !isMe && !isEliminated && (
                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => onCcKeBos?.(player.id)}
                    className="flex items-center justify-center gap-0.5 py-1 px-1 rounded-md text-[10px] font-extrabold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 transition-colors"
                    title="CC ke Bos"
                  >
                    <Megaphone className="w-3 h-3 shrink-0" />
                    <span>CC Bos</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDayVote?.(player.id)}
                    className={`flex items-center justify-center gap-0.5 py-1 px-1 rounded-md text-[10px] font-extrabold border transition-colors ${
                      isMyDayVote
                        ? 'bg-red-600 text-white border-red-700'
                        : 'bg-amber-50 hover:bg-red-600 text-amber-900 hover:text-white border-amber-300 hover:border-red-700'
                    }`}
                  >
                    <Gavel className="w-3 h-3 shrink-0" />
                    <span>{isMyDayVote ? 'Voted' : 'SP3'}</span>
                  </button>
                </div>
              )}

              {phase === 'JAM_LEMBUR' && nightActionLabel && !isEliminated && (
                <button
                  type="button"
                  disabled={nightActionDisabled}
                  onClick={() => onNightSelect?.(player.id)}
                  className={`w-full flex items-center justify-center gap-1 py-1 px-1.5 rounded-md text-[10px] font-extrabold border transition-all ${
                    isSelectedForNight
                      ? 'bg-red-600 text-white border-red-400'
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

            {/* DIAGONAL STAMP BADGE (Positioned cleanly on right so player name stays 100% readable) */}
            {isEliminated && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none select-none z-10">
                {player.eliminatedReason === 'SP3' ? (
                  <img
                    src="/assets/ui/stamp-sp3.png"
                    alt="DI-SP3"
                    className="h-8 max-w-[74px] object-contain drop-shadow animate-stamp-slam"
                  />
                ) : (
                  <div
                    className={`rubber-stamp ${
                      isNight ? 'rubber-stamp-night' : ''
                    } px-1.5 py-0.5 text-[9px] leading-none rounded border-2 animate-stamp-slam`}
                  >
                    RESIGN
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------------
   * VERTICAL ID CARD (Used on Game Over full role reveal)
   * ------------------------------------------------------------------ */
  return (
    <div
      className={`relative flex flex-col ${compact ? 'pt-2' : 'pt-3'} transition-all duration-300 ${
        isEliminated ? 'opacity-80' : 'hover:-translate-y-0.5'
      }`}
    >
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

      <div
        className={`relative rounded-2xl border-2 overflow-hidden flex flex-col transition-all duration-300 ${
          isNight
            ? 'bg-slate-900/95 border-slate-700/90 shadow-lg shadow-black/40'
            : 'bg-white/95 border-slate-200/95 shadow-sm hover:shadow-md'
        }`}
      >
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

            <div className="absolute top-1 left-1 flex flex-wrap gap-1">
              {player.isHost && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold shadow">
                  <Crown className="w-2.5 h-2.5" /> HOST
                </span>
              )}
              {player.isBot && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-sky-300 text-[9px] font-bold shadow">
                  <Bot className="w-2.5 h-2.5" /> BOT
                </span>
              )}
            </div>

            {isEliminated && (
              <div className="absolute inset-0 flex items-center justify-center p-1.5 pointer-events-none select-none">
                {player.eliminatedReason === 'SP3' ? (
                  <img
                    src="/assets/ui/stamp-sp3.png"
                    alt="DI-SP3"
                    className="w-[86%] max-w-[115px] drop-shadow-lg animate-stamp-slam"
                  />
                ) : (
                  <div
                    className={`rubber-stamp ${
                      isNight ? 'rubber-stamp-night' : ''
                    } px-2 py-0.5 text-sm rounded-md animate-stamp-slam`}
                  >
                    RESIGN
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-2 pb-2 flex-1 flex flex-col justify-between gap-1">
          <h3
            className={`font-extrabold text-xs truncate ${
              isNight ? 'text-slate-100' : 'text-slate-900'
            }`}
          >
            {player.name}
            {isMe && (
              <span className="ml-1 text-[9px] font-bold px-1 py-0.5 rounded bg-indigo-100 text-indigo-700">
                Kamu
              </span>
            )}
          </h3>
          {revealedRole ? (
            <div className="flex flex-wrap items-center gap-1">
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
            <div className="text-[10px] font-medium text-slate-500 flex items-center gap-0.5">
              <Check className="w-3 h-3 text-emerald-500" /> Aktif Bekerja
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
