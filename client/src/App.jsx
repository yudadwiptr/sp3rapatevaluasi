import React, { useEffect, useRef, useState } from 'react';
import { GameProvider, useGame } from './context/GameContext';
import TopWorkspaceBar from './components/layout/TopWorkspaceBar';
import RoleGuideModal from './components/layout/RoleGuideModal';
import LoadingSplash from './components/layout/LoadingSplash';
import ConfirmLeaveModal from './components/layout/ConfirmLeaveModal';
import OfficeSceneBackdrop from './components/layout/OfficeSceneBackdrop';
import SmoothModalPresence from './components/layout/SmoothModalPresence';
import LandingScreen from './components/screens/LandingScreen';
import LobbyScreen from './components/screens/LobbyScreen';
import RoleRevealModal from './components/screens/RoleRevealModal';
import EmailBlastModal from './components/screens/EmailBlastModal';
import LastWordsModal from './components/screens/LastWordsModal';
import GameWorkspace from './components/screens/GameWorkspace';
import GameOverScreen from './components/screens/GameOverScreen';
import { FloatingReactionsOverlay } from './components/panels/MeetingReactions';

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
  const {
    room,
    privateState,
    me,
    playerId,
    isNight,
    secondsLeft,
    toasts,
    floatingReactions,
    reconnecting,
    leaveRoom,
    submitLastWords,
    sendReaction,
  } = useGame();
  const [guideOpen, setGuideOpen] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [booting, setBooting] = useState(true);

  // Cache last modal payloads so fade-out transitions never flicker empty content
  const lastReportRef = useRef(null);
  const lastWordsRef = useRef(null);
  if (room?.morningReport) lastReportRef.current = room.morningReport;
  if (room?.lastWordsState) lastWordsRef.current = room.lastWordsState;

  const isMidGame = Boolean(
    room && room.phase !== 'LOBBY' && room.phase !== 'GAME_OVER'
  );

  // Warn user with browser confirmation dialog if closing/refreshing tab while in a room
  useEffect(() => {
    if (!room) return undefined;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [Boolean(room)]);

  const handleConfirmLeave = async () => {
    setLeaveModalOpen(false);
    await leaveRoom();
  };

  // Smooth branded initial loading splash while preloading key artwork
  useEffect(() => {
    const preloadUrls = [
      '/assets/ui/logo-bukan-penjilat.png',
      '/assets/bg/siang.jpg',
      '/assets/bg/malam.jpg',
    ];
    preloadUrls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const minDelay = setTimeout(() => {
      setBooting(false);
    }, 1250);
    return () => clearTimeout(minDelay);
  }, []);

  // Always scroll to top when switching phases so Game Over banner & Awards are immediately visible
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [room?.phase]);

  return (
    <>
      <LoadingSplash visible={booting || reconnecting} />
      <FloatingReactionsOverlay reactions={floatingReactions} />
      <ToastStack toasts={toasts} />
      <RoleGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      <ConfirmLeaveModal
        open={leaveModalOpen}
        isMidGame={isMidGame}
        isNight={isNight}
        onCancel={() => setLeaveModalOpen(false)}
        onConfirm={handleConfirmLeave}
      />

      {!room ? (
        <LandingScreen onOpenGuide={() => setGuideOpen(true)} />
      ) : (
        <div
          className={`min-h-screen relative transition-colors duration-700 ease-in-out ${
            isNight ? 'text-slate-100' : 'text-slate-900'
          }`}
        >
          {/* GPU-Composited 60fps Day/Night Crossfade Office Background */}
          <OfficeSceneBackdrop
            isNight={isNight}
            urgentNight={isNight && secondsLeft > 0 && secondsLeft <= 10}
          />

          {/* Main Foreground Content Layer */}
          <div className="relative z-10 min-h-screen flex flex-col">
            <TopWorkspaceBar
              onOpenGuide={() => setGuideOpen(true)}
              onRequestLeave={() => setLeaveModalOpen(true)}
            />

            {room.phase === 'LOBBY' && <LobbyScreen />}

            {(room.phase === 'ROLE_REVEAL' ||
              room.phase === 'JAM_LEMBUR' ||
              room.phase === 'EMAIL_BLAST' ||
              room.phase === 'RAPAT_EVALUASI' ||
              room.phase === 'LAST_WORDS') && <GameWorkspace />}

            {room.phase === 'GAME_OVER' && (
              <GameOverScreen onRequestLeave={() => setLeaveModalOpen(true)} />
            )}
          </div>

          {/* Smooth Fade-In / Fade-Out Timed Overlays */}
          <SmoothModalPresence show={room.phase === 'ROLE_REVEAL'} duration={350}>
            <RoleRevealModal privateState={privateState} secondsLeft={secondsLeft} />
          </SmoothModalPresence>

          <SmoothModalPresence show={room.phase === 'EMAIL_BLAST'} duration={350}>
            <EmailBlastModal
              report={room.morningReport || lastReportRef.current}
              players={room.players}
              secondsLeft={secondsLeft}
              totalSeconds={room.phaseDuration || 8}
            />
          </SmoothModalPresence>

          <SmoothModalPresence show={room.phase === 'LAST_WORDS'} duration={350}>
            <LastWordsModal
              lastWordsState={room.lastWordsState || lastWordsRef.current}
              meId={me?.id || playerId}
              secondsLeft={secondsLeft}
              totalSeconds={room.phaseDuration || 10}
              onSubmitLastWords={submitLastWords}
              onReact={sendReaction}
            />
          </SmoothModalPresence>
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
