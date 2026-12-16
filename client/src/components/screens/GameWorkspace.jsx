import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Coffee,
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
  } = useGame();

  const [mobileTab, setMobileTab] = useState('board'); // 'board' | 'role' | 'chat'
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

  const getNightCardProps = (target) => {
    if (!isNight || !isAlive || target.status !== 'ALIVE') return {};

    if (myRole === 'PENJILAT') {
      if (penjilatPartnerSet.has(target.id) || target.id === me.id) return {};
      const selected = privateState?.nightActionSelection?.targetId === target.id;
      return {
        nightActionLabel: selected ? 'Target Terpilih' : 'Sabotase',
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
        nightActionLabel: selected ? 'Log Dicek' : submitted ? 'Selesai' : 'Cek Log IT',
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
          ? 'Baru di-Backup'
          : selected
            ? 'Di-Backup'
            : 'Backup Aman',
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
            ? 'Dibandingkan'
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
    <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-3 pb-24 lg:pb-4 space-y-3">
      {/* Live "CC ke Bos" Real-time Dramatic Banner */}
      {ccBanner && (
        <div className="rounded-2xl bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white px-4 py-2.5 shadow-xl shadow-red-600/30 flex items-center justify-center gap-2.5 animate-slide-down">
          <span className="p-1.5 rounded-xl bg-white/20">
            <Megaphone className="w-4 h-4 animate-bounce" />
          </span>
          <div className="text-sm font-black tracking-tight text-center">
            CC KE BOS! {ccBanner.message}
          </div>
        </div>
      )}

      {/* Dramatic SP3 Day Verdict Banner */}
      {room.dayVerdict && (
        <div
          className={`rounded-2xl px-4 py-3 border-2 shadow-lg flex items-center justify-center gap-2.5 text-center animate-slide-down ${
            room.dayVerdict.type === 'SP3'
              ? 'bg-red-50 border-red-500 text-red-950'
              : 'bg-slate-100 border-slate-300 text-slate-900'
          }`}
        >
          <Gavel className="w-5 h-5 text-red-600 shrink-0" />
          <span className="text-sm sm:text-base font-black">{room.dayVerdict.message}</span>
        </div>
      )}

      {/* Main 3-Column Corporate Workspace (Wider Center for 4-Col Zero-Scroll Cards) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* LEFT COLUMN: Private Role + Office Bulletin Board */}
        <aside
          className={`lg:col-span-3 xl:col-span-3 space-y-3 ${
            mobileTab === 'role' ? 'block' : 'hidden lg:block'
          }`}
        >
          <MyRoleCard privateState={privateState} isNight={isNight} />

          {/* Office Bulletin Board */}
          <div
            className={`rounded-2xl border p-3 space-y-2.5 ${
              isNight
                ? 'bg-slate-900/90 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900 shadow-sm'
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
                    ? 'bg-purple-950/50 border-purple-800/70'
                    : 'bg-purple-50 border-purple-200'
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
                    ? 'bg-indigo-950/50 border-indigo-700/70 text-indigo-200'
                    : 'bg-indigo-50 border-indigo-200 text-indigo-950'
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
              <div className="pt-1 space-y-1">
                <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-60">
                  Log CC ke Bos Terakhir
                </div>
                {room.ccHistory
                  .slice(-3)
                  .reverse()
                  .map((cc) => (
                    <div
                      key={cc.id}
                      className={`text-[11px] font-semibold px-2 py-1 rounded-lg flex items-center gap-1.5 ${
                        isNight ? 'bg-slate-800 text-rose-300' : 'bg-rose-50 text-rose-800'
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

        {/* CENTER COLUMN: Compact Action Bar + 4-Col Employee ID Card Grid */}
        <section
          className={`lg:col-span-6 xl:col-span-6 space-y-3 ${
            mobileTab === 'board' ? 'block' : 'hidden lg:block'
          }`}
        >
          {!isAlive && (
            <AlumniPanel
              room={room}
              privateState={privateState}
              onVoteClue={voteAlumniClue}
            />
          )}

          {isNight && isAlive && (
            <NightActionPanel
              room={room}
              privateState={privateState}
              magangDraft={magangDraft}
              onConfirmMagang={handleConfirmMagang}
              onClearMagang={() => setMagangDraft([])}
              onMarkReady={markReadyForMorning}
            />
          )}

          {room.phase === 'RAPAT_EVALUASI' && isAlive && (
            <div className="rounded-2xl bg-white border border-slate-200 shadow-sm px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-indigo-50 text-indigo-600">
                  <Gavel className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    Voting SP3 Rapat Evaluasi ({votedCount}/{aliveCount} suara)
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">
                    Pilih karyawan untuk di-SP3, atau tekan <strong>CC Bos</strong>!
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => submitDayVote('SKIP')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-colors ${
                  myDayVote === 'SKIP'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
              >
                <Ban className="w-3.5 h-3.5" />
                {myDayVote === 'SKIP' ? 'Abstain Dipilih' : 'Tunda SP3 / Skip'}
                {skipVoteCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-white/20 text-[10px]">
                    {skipVoteCount}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Compact 4-Column Employee ID Cards Board (Fits 8 players in 1 desktop screen!) */}
          <div>
            <div className="flex items-center justify-between mb-1.5 px-1">
              <h2
                className={`text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${
                  isNight ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                <Users className="w-4 h-4" />
                Meja Karyawan ({aliveCount} Aktif / {room.players.length} Total)
              </h2>
              <span
                className={`text-[11px] font-semibold inline-flex items-center gap-1 ${
                  isNight ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isNight ? (
                  <>
                    <Moon className="w-3.5 h-3.5 text-red-400" /> Lampu kantor redup
                  </>
                ) : (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-500" /> Diskusi terbuka
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {room.players.map((p) => {
                const nightProps = getNightCardProps(p);
                return (
                  <EmployeeIdCard
                    key={p.id}
                    player={p}
                    compact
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
          </div>
        </section>

        {/* RIGHT COLUMN: Slack-style Multi-channel Chat */}
        <aside
          className={`lg:col-span-3 xl:col-span-3 ${mobileTab === 'chat' ? 'block' : 'hidden lg:block'}`}
        >
          <ChatPanel />
        </aside>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t backdrop-blur-md px-3 py-2 grid grid-cols-3 gap-2 ${
          isNight
            ? 'bg-slate-950/95 border-slate-800 text-slate-300'
            : 'bg-white/95 border-slate-200 text-slate-600'
        }`}
      >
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
          Chat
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
