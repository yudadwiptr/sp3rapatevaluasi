import React from 'react';
import { Skull, Sparkles } from 'lucide-react';
import { ALUMNI_CLUES } from '../../lib/rolesMeta';
import { AlumniClueBadge } from '../icons/GameIcons';

export default function AlumniPanel({ room, privateState, onVoteClue }) {
  const isNight = room?.phase === 'JAM_LEMBUR';
  const myClue = privateState?.myAlumniEmoji;
  const clueVotes = privateState?.alumniEmojiVotes || {};

  const counts = {};
  for (const cid of Object.values(clueVotes)) {
    counts[cid] = (counts[cid] || 0) + 1;
  }

  return (
    <div
      className={`rounded-2xl border p-3.5 space-y-2.5 ${
        isNight
          ? 'bg-purple-950/40 border-purple-700/70 text-purple-100'
          : 'bg-purple-50 border-purple-200 text-purple-950'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-xl bg-purple-600 text-white">
            <Skull className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider">
              Grup Alumni — Office Sabotase
            </div>
            <p className="text-[11px] opacity-80">
              Kamu sudah keluar dari kantor. Pantau permainan & ngobrol di tab{' '}
              <strong>#grup-alumni</strong>!
            </p>
          </div>
        </div>
      </div>

      {isNight ? (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-purple-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Vote 1 Ikon Sinyal Petunjuk untuk Papan Pengumuman Pagi:
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {ALUMNI_CLUES.map((item) => {
              const selected = myClue === item.id;
              const voteCount = counts[item.id] || 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  onClick={() => onVoteClue(item.id)}
                  className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl border transition-all ${
                    selected
                      ? 'bg-purple-600 border-amber-300 text-white scale-105 shadow-md'
                      : 'bg-slate-900/70 border-purple-800/60 hover:bg-purple-900/60'
                  }`}
                >
                  <AlumniClueBadge iconId={item.id} size="sm" dark />
                  <span className="text-[9px] mt-1 font-bold truncate max-w-full opacity-90">
                    {item.label.split(' ')[0]}
                  </span>
                  {voteCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold flex items-center justify-center shadow">
                      {voteCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-xs font-semibold opacity-75">
          Voting Sinyal Petunjuk akan kembali dibuka saat Jam Lembur berikutnya.
        </p>
      )}
    </div>
  );
}
