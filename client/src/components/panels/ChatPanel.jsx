import React, { useEffect, useRef, useState } from 'react';
import { Hash, Lock, Send, Skull, ShieldAlert } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { SystemTagIcon } from '../icons/GameIcons';

export default function ChatPanel({ compact = false }) {
  const { room, privateState, me, isNight, sendChat } = useGame();
  const [activeTab, setActiveTab] = useState('public');
  const [text, setText] = useState('');
  const bottomRef = useRef(null);

  const isEliminated = me && me.status !== 'ALIVE';
  const isPenjilat = privateState?.role === 'PENJILAT';

  // Auto-switch tab contextually when entering Night (Penjilat) or becoming Alumni
  useEffect(() => {
    if (isEliminated && activeTab === 'penjilat') {
      setActiveTab('alumni');
    } else if (isEliminated && room?.phase === 'JAM_LEMBUR') {
      setActiveTab('alumni');
    } else if (!isEliminated && isPenjilat && room?.phase === 'JAM_LEMBUR') {
      setActiveTab('penjilat');
    } else if (!isEliminated && room?.phase === 'RAPAT_EVALUASI' && activeTab === 'penjilat') {
      setActiveTab('public');
    }
  }, [room?.phase, isEliminated, isPenjilat]);

  const messages =
    activeTab === 'penjilat'
      ? privateState?.penjilatMessages || []
      : activeTab === 'alumni'
        ? privateState?.alumniMessages || []
        : room?.publicMessages || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeTab]);

  if (!room) return null;

  const canSend = (() => {
    if (activeTab === 'public') {
      if (room.phase === 'JAM_LEMBUR') return false;
      if (isEliminated && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER') return false;
      return true;
    }
    if (activeTab === 'penjilat') {
      return isPenjilat && !isEliminated && room.phase === 'JAM_LEMBUR';
    }
    if (activeTab === 'alumni') {
      return Boolean(isEliminated);
    }
    return false;
  })();

  const disabledHint = (() => {
    if (activeTab === 'public' && room.phase === 'JAM_LEMBUR') {
      return 'Chat #rapat-evaluasi dikunci selama Jam Lembur.';
    }
    if (activeTab === 'public' && isEliminated) {
      return 'Kamu sudah di Grup Alumni. Pindah ke tab #grup-alumni untuk chat!';
    }
    if (activeTab === 'penjilat' && room.phase !== 'JAM_LEMBUR') {
      return 'Chat rahasia Penjilat hanya dibuka saat Jam Lembur.';
    }
    return 'Chat tidak tersedia saat ini.';
  })();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || !canSend) return;
    setText('');
    await sendChat(activeTab, clean);
  };

  return (
    <div
      className={`flex flex-col rounded-2xl border overflow-hidden transition-colors ${
        compact ? 'h-[62vh]' : 'h-[460px] lg:h-[calc(100vh-11rem)]'
      } ${
        isNight
          ? 'bg-slate-900/95 border-slate-800 text-slate-100'
          : 'bg-white border-slate-200 text-slate-900 shadow-sm'
      }`}
    >
      {/* Slack-style Channel Tabs */}
      <div
        className={`flex items-center gap-1 p-2 border-b overflow-x-auto shrink-0 ${
          isNight ? 'border-slate-800 bg-slate-950/70' : 'border-slate-100 bg-slate-50'
        }`}
      >
        <button
          type="button"
          onClick={() => setActiveTab('public')}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
            activeTab === 'public'
              ? isNight
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-900 text-white'
              : isNight
                ? 'text-slate-400 hover:bg-slate-800'
                : 'text-slate-600 hover:bg-slate-200/70'
          }`}
        >
          <Hash className="w-3.5 h-3.5" />
          rapat-evaluasi
        </button>

        {isPenjilat && (
          <button
            type="button"
            onClick={() => setActiveTab('penjilat')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
              activeTab === 'penjilat'
                ? 'bg-red-600 text-white shadow'
                : isNight
                  ? 'text-red-400 hover:bg-red-950/60'
                  : 'text-red-600 hover:bg-red-50'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            penjilat-rahasia
          </button>
        )}

        {isEliminated && (
          <button
            type="button"
            onClick={() => setActiveTab('alumni')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
              activeTab === 'alumni'
                ? 'bg-purple-600 text-white shadow'
                : isNight
                  ? 'text-purple-300 hover:bg-purple-950/60'
                  : 'text-purple-700 hover:bg-purple-50'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            grup-alumni
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 opacity-60">
            <Hash className="w-8 h-8 mb-2 opacity-40" />
            <p className="text-xs font-semibold">
              {activeTab === 'penjilat'
                ? 'Channel rahasia sesama Penjilat. Sepakati 1 target sabotase malam ini!'
                : activeTab === 'alumni'
                  ? 'Selamat datang di Grup Alumni! Diskusi santai & vote emoji petunjuk di sini.'
                  : 'Belum ada pesan di #rapat-evaluasi. Mulai diskusi kerja!'}
            </p>
          </div>
        ) : (
          messages.map((m) => {
            if (m.isSystem) {
              return (
                <div
                  key={m.id}
                  className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border leading-snug flex items-start gap-1.5 ${
                    isNight
                      ? 'bg-slate-800/80 border-slate-700 text-amber-200'
                      : 'bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  <SystemTagIcon tag={m.tag} />
                  <span>{m.text}</span>
                </div>
              );
            }
            const mine = m.senderId === me?.id;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <span
                  className={`text-[10px] font-bold mb-0.5 px-1 ${
                    isNight ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {m.senderName}
                </span>
                <div
                  className={`max-w-[88%] rounded-2xl px-3 py-1.5 text-xs font-medium leading-relaxed break-words ${
                    mine
                      ? activeTab === 'penjilat'
                        ? 'bg-red-600 text-white rounded-br-sm'
                        : activeTab === 'alumni'
                          ? 'bg-purple-600 text-white rounded-br-sm'
                          : 'bg-indigo-600 text-white rounded-br-sm'
                      : isNight
                        ? 'bg-slate-800 text-slate-100 rounded-bl-sm'
                        : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className={`p-2.5 border-t shrink-0 ${
          isNight ? 'border-slate-800 bg-slate-950/80' : 'border-slate-100 bg-slate-50'
        }`}
      >
        {canSend ? (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={260}
              placeholder={
                activeTab === 'penjilat'
                  ? 'Bisikkan rencana sabotase...'
                  : activeTab === 'alumni'
                    ? 'Kirim pesan ke Grup Alumni...'
                    : 'Ketik argumen di #rapat-evaluasi...'
              }
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-medium border focus:outline-none focus:ring-2 ${
                isNight
                  ? 'bg-slate-900 border-slate-700 text-white placeholder:text-slate-500 focus:ring-red-500/40'
                  : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:ring-indigo-500/30'
              }`}
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className={`p-2 rounded-xl text-white transition-colors disabled:opacity-40 ${
                activeTab === 'penjilat'
                  ? 'bg-red-600 hover:bg-red-700'
                  : activeTab === 'alumni'
                    ? 'bg-purple-600 hover:bg-purple-700'
                    : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div
            className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-[11px] font-bold ${
              isNight ? 'bg-slate-900 text-slate-400' : 'bg-slate-200/70 text-slate-500'
            }`}
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>{disabledHint}</span>
          </div>
        )}
      </form>
    </div>
  );
}
