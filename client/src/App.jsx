import React, { useEffect, useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import TopWorkspaceBar from './components/layout/TopWorkspaceBar';
import RoleGuideModal from './components/layout/RoleGuideModal';
import LandingScreen from './components/screens/LandingScreen';
import LobbyScreen from './components/screens/LobbyScreen';
import RoleRevealModal from './components/screens/RoleRevealModal';
import EmailBlastModal from './components/screens/EmailBlastModal';
import GameWorkspace from './components/screens/GameWorkspace';
import GameOverScreen from './components/screens/GameOverScreen';

function ToastStack({ toasts }) {
  if (!toasts?.length) return null;
  return (
    <div className="fixed top-16 right-3 sm:right-5 z-[60] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold shadow-lg border animate-slide-down pointer-events-auto ${
            t.type === 'error'
              ? 'bg-red-600 text-white border-red-700'
              : t.type === 'success'
                ? 'bg-emerald-600 text-white border-emerald-700'
                : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { room, privateState, isNight, secondsLeft, toasts } = useGame();
  const [guideOpen, setGuideOpen] = useState(false);

  // Always scroll to top when switching phases so Game Over banner & Awards are immediately visible
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [room?.phase]);

  return (
    <>
      <ToastStack toasts={toasts} />
      <RoleGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />

      {!room ? (
        <LandingScreen onOpenGuide={() => setGuideOpen(true)} />
      ) : (
        <div
          className={`min-h-screen transition-colors duration-500 ${
            isNight ? 'bg-office-night text-slate-100' : 'bg-office-day text-slate-900'
          }`}
        >
          <TopWorkspaceBar onOpenGuide={() => setGuideOpen(true)} />

          {room.phase === 'LOBBY' && <LobbyScreen />}

          {(room.phase === 'ROLE_REVEAL' ||
            room.phase === 'JAM_LEMBUR' ||
            room.phase === 'EMAIL_BLAST' ||
            room.phase === 'RAPAT_EVALUASI') && <GameWorkspace />}

          {room.phase === 'GAME_OVER' && <GameOverScreen />}

          {room.phase === 'ROLE_REVEAL' && (
            <RoleRevealModal privateState={privateState} secondsLeft={secondsLeft} />
          )}

          {room.phase === 'EMAIL_BLAST' && (
            <EmailBlastModal report={room.morningReport} secondsLeft={secondsLeft} />
          )}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}
