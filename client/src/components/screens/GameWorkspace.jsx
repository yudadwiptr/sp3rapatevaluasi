import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Coffee,
  Crown,
  Gavel,
  IdCard,
  Megaphone,
  MessageSquare,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import EmployeeIdCard from '../cards/EmployeeIdCard';
import MyRoleCard from '../cards/MyRoleCard';
import NightActionPanel from '../panels/NightActionPanel';
import AlumniPanel from '../panels/AlumniPanel';
import ChatPanel from '../panels/ChatPanel';
import StickyNoteModal from '../panels/StickyNoteModal';
import { ReactionBar } from '../panels/MeetingReactions';
import { AlumniClueBadge } from '../icons/GameIcons';

export default function GameWorkspace() {
  const {
    room,
    privateState,
    me,
    isNight,
    ccBanner,
    submitNightAction,
    markReadyForMorning,
    saveStickyNote,
    voteAlumniClue,
    triggerCcKeBos,
    submitDayVote,
    sendReaction,
  } = useGame();

  const [mobileTab, setMobileTab] = useState('chat'); // 'chat' | 'board' | 'role'
  const [stickyTarget, setStickyTarget] = useState(null);
  const [magangDraft, setMagangDraft] = useState([]);

  useEffect(() => {
    setMagangDraft([]);
  }, [room?.phase, room?.day]);

  const penjilatPartnerSet = useMemo(() => {
    return new Set((privateState?.penjilatTeammates || []).map((t) => t.id));
  }, [privateState?.penjilatTeammates]);

  const penjilatVoteCounts = useMemo(() => {
    const counts = {};
    if (!privateState?.penjilatVotes) return counts;
    for (const targetId of Object.values(privateState.penjilatVotes)) {
      counts[targetId] = (counts[targetId] || 0) + 1;
    }
    return counts;
  }, [privateState?.penjilatVotes]);

  if (!room || !me) return null;

  const isAlive = me.status === 'ALIVE';
  const myRole = privateState?.role;
  const isServerDown = room.activeEvent?.type === 'SERVER_DOWN';
  const myDayVote = me.dayVoteTargetId;

  const aliveCount = room.players.filter((p) => p.status === 'ALIVE').length;
  const votedCount = room.players.filter((p) => p.status === 'ALIVE' && p.hasVotedDay).length;
  const skipVoteCount = room.voteCounts?.SKIP || 0;
  const hasEventBar = Boolean(room.activeEvent && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER');

  // Dynamic equal-row grid so 5–10 players ALWAYS stretch cleanly to the bottom edge with identical card heights!
  const desktopRowClass =
    room.players.length <= 6
      ? 'lg:grid-rows-3'
      : room.players.length <= 8
        ? 'lg:grid-rows-4'
        : 'lg:grid-rows-5';

  const getNightCardProps = (target) => {
    if (!isNight || !isAlive || target.status !== 'ALIVE') return {};

    if (myRole === 'PENJILAT') {
      if (penjilatPartnerSet.has(target.id) || target.id === me.id) return {};
      const selected = privateState?.nightActionSelection?.targetId === target.id;
      return {
        nightActionLabel: selected ? 'Terpilih' : 'Sabotase',
        nightActionIcon: 'sabotage',
        isSelectedForNight: selected,
        onNightSelect: (tid) => submitNightAction({ targetId: tid }),
      };
    }

    if (myRole === 'ANAK_IT') {
      if (target.id === me.id || isServerDown) return {};
      const submitted = privateState?.nightActionSubmitted;
      const selected = privateState?.nightActionSelection?.targetId === target.id;
      return {
        nightActionLabel: selected ? 'Log Dicek' : submitted ? 'Selesai' : 'Cek Log',
        nightActionIcon: 'it',
        isSelectedForNight: selected,
        nightActionDisabled: submitted,
        onNightSelect: (tid) => submitNightAction({ targetId: tid }),
      };
    }

    if (myRole === 'MENTOR_BAIK') {
      const blockedRepeat = privateState?.lastBackupTargetId === target.id;
      const selected = privateState?.nightActionSelection?.targetId === target.id;
      return {
        nightActionLabel: blockedRepeat
          ? 'Baru Backup'
          : selected
            ? 'Di-Backup'
            : 'Backup',
        nightActionIcon: 'mentor',
        isSelectedForNight: selected,
        nightActionDisabled: blockedRepeat,
        onNightSelect: (tid) => submitNightAction({ targetId: tid }),
      };
    }

    if (myRole === 'ANAK_MAGANG') {
      if (target.id === me.id) return {};
      const submitted = privateState?.nightActionSubmitted;
      const lockedPair = privateState?.nightActionSelection?.targetIds || [];
      const isSelected = submitted
        ? lockedPair.includes(target.id)
        : magangDraft.includes(target.id);

      const handleToggleMagang = (tid) => {
        if (submitted) return;
        setMagangDraft((prev) => {
          if (prev.includes(tid)) return prev.filter((id) => id !== tid);
          if (prev.length >= 2) return [prev[1], tid];
          return [...prev, tid];
        });
      };

      return {
        nightActionLabel: submitted
          ? isSelected
            ? 'Dicek'
            : 'Selesai'
          : isSelected
            ? 'Terpilih'
            : 'Bandingkan',
        nightActionIcon: 'magang',
        isSelectedForNight: isSelected,
        nightActionDisabled: submitted,
        onNightSelect: handleToggleMagang,
      };
    }

    return {};
  };

  const handleConfirmMagang = async () => {
    if (magangDraft.length !== 2) return;
    await submitNightAction({ targetIds: magangDraft });
  };

  return (
    <div
      className={`max-w-[1440px] mx-auto px-3 sm:px-4 py-3 pb-20 lg:pb-3 ${
        hasEventBar
          ? 'lg:h-[calc(100vh-5.6rem)]'
          : 'lg:h-[calc(100vh-3.5rem)]'
      } lg:overflow-hidden flex flex-col`}
    >
      {/* Zero-scroll Desktop 3-Column Workspace over Siang / Malam Office Background */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0">
        {/* LEFT COLUMN (3 cols): Private Role + Papan Pengumuman */}
        <aside
          className={`lg:col-span-3 flex flex-col gap-3 lg:h-full min-h-0 ${
            mobileTab === 'role' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="shrink-0">
            <MyRoleCard privateState={privateState} isNight={isNight} />
          </div>

          {/* Office Bulletin Board (stretches cleanly to bottom!) */}
          <div
            className={`rounded-2xl border p-3.5 space-y-2.5 flex-1 min-h-0 overflow-y-auto backdrop-blur-md shadow-md transition-colors duration-700 ease-in-out ${
              isNight
                ? 'bg-slate-950/80 border-slate-800/90 text-slate-100'
                : 'bg-white/90 border-white/80 text-slate-900'
            }`}
          >
            <div className="text-[11px] font-extrabold uppercase tracking-wider flex items-center gap-1.5 opacity-80">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Papan Pengumuman Kantor
            </div>

            {room.bulletinClue ? (
              <div
                className={`rounded-xl p-2.5 border flex items-center gap-2.5 ${
                  isNight
                    ? 'bg-purple-950/60 border-purple-800/70'
                    : 'bg-purple-50/90 border-purple-200'
                }`}
              >
                <AlumniClueBadge
                  iconId={room.bulletinClue.iconId}
                  size="sm"
                  dark={isNight}
                />
                <div className="text-xs leading-snug min-w-0">
                  <div className="font-extrabold">Sinyal Alumni (Hari {room.bulletinClue.day})</div>
                  <div className="opacity-80 font-semibold truncate">{room.bulletinClue.label}</div>
                </div>
              </div>
            ) : (
              <p className={`text-xs ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                Belum ada sinyal petunjuk dari Grup Alumni.
              </p>
            )}

            {room.activeEvent?.type === 'GOSIP_PANTRY' && room.activeEvent?.fact && (
              <div
                className={`rounded-xl p-2.5 border text-xs ${
                  isNight
                    ? 'bg-indigo-950/60 border-indigo-700/70 text-indigo-200'
                    : 'bg-indigo-50/90 border-indigo-200 text-indigo-950'
                }`}
              >
                <div className="font-extrabold mb-0.5 flex items-center gap-1.5">
                  <Coffee className="w-3.5 h-3.5 text-indigo-500" />
                  Gosip Pantry Hari {room.day}:
                </div>
                <p className="font-semibold">{room.activeEvent.fact}</p>
              </div>
            )}

            {room.ccHistory?.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-60">
                  Log CC ke Bos Terakhir
                </div>
                {room.ccHistory
                  .slice(-6)
                  .reverse()
                  .map((cc) => (
                    <div
                      key={cc.id}
                      className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 ${
                        isNight ? 'bg-slate-800/90 text-rose-300' : 'bg-rose-50/90 text-rose-800'
                      }`}
                    >
                      <Megaphone className="w-3 h-3 shrink-0 text-rose-500" />
                      <span className="truncate">{cc.message}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER COLUMN (5 cols — WIDE!): Action Header + Hero Meeting Chat */}
        <section
          className={`lg:col-span-5 flex flex-col gap-2.5 lg:h-full min-h-0 ${
            mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Live CC ke Bos Banner */}
          {ccBanner && (
            <div className="rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white px-3.5 py-2 shadow-lg shadow-red-600/25 flex items-center justify-center gap-2 shrink-0 animate-slide-down">
              <Megaphone className="w-4 h-4 animate-bounce shrink-0" />
              <div className="text-xs sm:text-sm font-black tracking-tight truncate">
                CC KE BOS! {ccBanner.message}
              </div>
            </div>
          )}

          {/* SP3 / Anak Bos Nepo Saved Verdict Banner */}
          {room.dayVerdict && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border-2 shadow flex items-center justify-center gap-2 text-center shrink-0 animate-slide-down ${
                room.dayVerdict.type === 'NEPO_SAVED'
                  ? 'bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-100 border-amber-400 text-amber-950'
                  : room.dayVerdict.type === 'SP3'
                    ? 'bg-red-50/95 border-red-500 text-red-950'
                    : 'bg-slate-100/95 border-slate-300 text-slate-900'
              }`}
            >
              {room.dayVerdict.type === 'NEPO_SAVED' ? (
                <Crown className="w-5 h-5 text-amber-600 shrink-0 animate-bounce" />
              ) : (
                <Gavel className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-black">{room.dayVerdict.message}</span>
            </div>
          )}

          {/* Alumni Controls when Eliminated */}
          {!isAlive && (
            <div className="shrink-0 animate-panel-enter">
              <AlumniPanel
                room={room}
                privateState={privateState}
                onVoteClue={voteAlumniClue}
              />
            </div>
          )}

          {/* Night Role Action Panel */}
          {isNight && isAlive && (
            <div className="shrink-0 animate-panel-enter">
              <NightActionPanel
                room={room}
                privateState={privateState}
                magangDraft={magangDraft}
                onConfirmMagang={handleConfirmMagang}
                onClearMagang={() => setMagangDraft([])}
                onMarkReady={markReadyForMorning}
              />
            </div>
          )}

          {/* Compact Day Voting Strip above Wide Chat */}
          {room.phase === 'RAPAT_EVALUASI' && isAlive && (
            <div className="rounded-2xl bg-white/90 backdrop-blur-md border border-white/80 shadow-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 animate-panel-enter">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                  <Gavel className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Voting SP3 ({votedCount}/{aliveCount} suara)
                  </div>
                  <div className="text-[10px] font-semibold text-slate-500">
                    Bahas di chat, lalu pilih target di <strong>Meja Karyawan</strong> kanan!
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => submitDayVote('SKIP')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition-colors ${
                  myDayVote === 'SKIP'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                {myDayVote === 'SKIP' ? 'Abstain Dipilih' : 'Tunda SP3 / Skip'}
                {skipVoteCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
                    {skipVoteCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* HERO WIDE CHAT PANEL */}
          <ChatPanel fullHeight />

          {/* Zoom/Meet Style Quick Meeting Reactions Bar during RAPAT_EVALUASI */}
          {room.phase === 'RAPAT_EVALUASI' && (
            <div className="flex justify-center shrink-0 animate-panel-enter">
              <ReactionBar onReact={sendReaction} />
            </div>
          )}
        </section>

        {/* RIGHT COLUMN (4 cols — FAR RIGHT!): Full-Height Equal-Size Meja Karyawan */}
        <aside
          className={`lg:col-span-4 flex flex-col lg:h-full min-h-0 rounded-2xl border p-3 backdrop-blur-md shadow-md transition-colors duration-700 ease-in-out ${
            isNight
              ? 'bg-slate-950/80 border-slate-800/90'
              : 'bg-white/85 border-white/80'
          } ${mobileTab === 'board' ? 'flex' : 'hidden lg:flex'}`}
        >
          <div className="flex items-center justify-between mb-2 px-0.5 shrink-0">
            <h2
              className={`text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                isNight ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              <Users className="w-4 h-4 text-indigo-500" />
              Meja Karyawan ({aliveCount}/{room.players.length})
            </h2>
            <span
              className={`text-[10px] font-bold inline-flex items-center gap-1 ${
                isNight ? 'text-red-300' : 'text-slate-500'
              }`}
            >
              {isNight ? (
                <>
                  <Moon className="w-3 h-3 text-red-400" /> Jam Lembur
                </>
              ) : (
                <>
                  <Sun className="w-3 h-3 text-amber-500" /> Pilih di Sini
                </>
              )}
            </span>
          </div>

          {/* Equal-Row Full-Height Grid: all cards identical size, filling cleanly to bottom edge! */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${desktopRowClass} gap-2 flex-1 min-h-0`}
          >
            {room.players.map((p) => {
              const nightProps = getNightCardProps(p);
              return (
                <EmployeeIdCard
                  key={p.id}
                  player={p}
                  layout="horizontal"
                  fullHeight
                  isMe={p.id === me.id}
                  isNight={isNight}
                  phase={room.phase}
                  isAccusedNow={ccBanner?.targetId === p.id}
                  voteCount={room.voteCounts?.[p.id] || 0}
                  isMyDayVote={myDayVote === p.id}
                  isPenjilatPartner={penjilatPartnerSet.has(p.id)}
                  penjilatVoteCount={penjilatVoteCounts[p.id] || 0}
                  stickyNote={privateState?.stickyNotes?.[p.id] || null}
                  onOpenStickyNote={(target) => setStickyTarget(target)}
                  canDayAct={isAlive && !room.dayVerdict}
                  onCcKeBos={triggerCcKeBos}
                  onDayVote={submitDayVote}
                  {...nightProps}
                />
              );
            })}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md px-3 py-2 grid grid-cols-3 gap-2 transition-colors duration-700 ease-in-out ${
          isNight
            ? 'bg-slate-950/95 border-slate-800 text-slate-300'
            : 'bg-white/95 border-slate-200 text-slate-600'
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileTab('chat')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition-colors ${
            mobileTab === 'chat'
              ? isNight
                ? 'bg-red-600 text-white'
                : 'bg-slate-900 text-white'
              : ''
          }`}
        >
          <MessageSquare className="w-4 h-4 mb-0.5" />
          Chat Rapat
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('board')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition-colors ${
            mobileTab === 'board'
              ? isNight
                ? 'bg-red-600 text-white'
                : 'bg-slate-900 text-white'
              : ''
          }`}
        >
          <IdCard className="w-4 h-4 mb-0.5" />
          Karyawan
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('role')}
          className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-extrabold transition-colors ${
            mobileTab === 'role'
              ? isNight
                ? 'bg-red-600 text-white'
                : 'bg-slate-900 text-white'
              : ''
          }`}
        >
          <Shield className="w-4 h-4 mb-0.5" />
          Role & Papan
        </button>
      </nav>

      {/* Personal Sticky Note Editor Modal */}
      <StickyNoteModal
        target={stickyTarget}
        existingNote={stickyTarget ? privateState?.stickyNotes?.[stickyTarget.id] : null}
        onSave={saveStickyNote}
        onClose={() => setStickyTarget(null)}
      />
    </div>
  );
}
