import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { socket } from '../lib/socket';
import { clearSession, loadSession, saveSession } from '../lib/storage';
import { soundManager } from '../utils/soundManager';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [connected, setConnected] = useState(socket.connected);
  const [reconnecting, setReconnecting] = useState(false);
  const [room, setRoom] = useState(null);
  const [privateState, setPrivateState] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [ccBanner, setCcBanner] = useState(null);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [audioState, setAudioState] = useState(() => soundManager.getState());
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const playerIdRef = useRef(null);
  playerIdRef.current = playerId;

  const ccTimeoutRef = useRef(null);
  const lastTickKeyRef = useRef(null);
  const lastEventSoundKeyRef = useRef(null);
  const delayedSoundTimersRef = useRef([]);

  const clearDelayedSounds = useCallback(() => {
    for (const t of delayedSoundTimersRef.current) {
      clearTimeout(t);
    }
    delayedSoundTimersRef.current = [];
  }, []);

  const scheduleSound = useCallback((key, delayMs) => {
    const id = setTimeout(() => {
      soundManager.play(key);
    }, delayMs);
    delayedSoundTimersRef.current.push(id);
  }, []);

  // Subscribe to soundManager state (isMuted, isBgmMuted, volumes persisted in localStorage)
  useEffect(() => {
    return soundManager.subscribe(setAudioState);
  }, []);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const attemptReconnect = useCallback(() => {
    const saved = loadSession();
    if (!saved) return;
    setReconnecting(true);
    socket.emit(
      'room:reconnect',
      { roomCode: saved.roomCode, playerId: saved.playerId },
      (res) => {
        setReconnecting(false);
        if (res?.ok) {
          setPlayerId(res.playerId);
          saveSession({
            roomCode: res.roomCode,
            playerId: res.playerId,
            playerName: res.playerName,
          });
          pushToast(`Tersambung kembali ke ruangan ${res.roomCode}!`, 'success');
        } else {
          clearSession();
        }
      }
    );
  }, [pushToast]);

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      attemptReconnect();
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onRoomState = (nextRoom) => {
      if (nextRoom?.serverNow) {
        setClockOffsetMs(nextRoom.serverNow - Date.now());
      }

      setRoom((prevRoom) => {
        // Initial room join or reconnect hydration: do NOT burst transition SFX
        if (!prevRoom) {
          if (nextRoom.activeEvent) {
            lastEventSoundKeyRef.current = `${nextRoom.day}_${nextRoom.activeEvent.type}`;
          }
          return nextRoom;
        }

        const prevPhase = prevRoom.phase;

        // 1. Player joined in Lobby
        if (
          prevPhase === 'LOBBY' &&
          nextRoom.phase === 'LOBBY' &&
          nextRoom.players.length > prevRoom.players.length
        ) {
          soundManager.play('join');
        }

        // 2. Phase transitions (cancel any pending delayed SFX from prior phase to prevent overlap)
        if (prevPhase !== nextRoom.phase) {
          clearDelayedSounds();

          if (nextRoom.phase === 'ROLE_REVEAL') {
            soundManager.play('roleReveal');
          } else if (nextRoom.phase === 'JAM_LEMBUR') {
            if (nextRoom.activeEvent?.type === 'SERVER_DOWN') {
              const evKey = `${nextRoom.day}_SERVER_DOWN`;
              if (lastEventSoundKeyRef.current !== evKey) {
                lastEventSoundKeyRef.current = evKey;
                scheduleSound('eventAlert', 260);
              }
            }
          } else if (nextRoom.phase === 'EMAIL_BLAST') {
            soundManager.play('emailBlast');

            if (nextRoom.morningReport?.outcomeType === 'RESIGN') {
              scheduleSound('stamp', 380);
            }

            if (nextRoom.morningReport?.event) {
              const evType = nextRoom.morningReport.event.type;
              const evKey = `${nextRoom.day}_${evType}`;
              if (lastEventSoundKeyRef.current !== evKey) {
                lastEventSoundKeyRef.current = evKey;
                const delay = nextRoom.morningReport.outcomeType === 'RESIGN' ? 820 : 480;
                scheduleSound('eventAlert', delay);
              }
            }
          } else if (nextRoom.phase === 'RAPAT_EVALUASI') {
            soundManager.play('dayBell');
          } else if (nextRoom.phase === 'LAST_WORDS') {
            soundManager.play('stamp');
          } else if (nextRoom.phase === 'GAME_OVER') {
            const winnerTeam = nextRoom.gameOver?.winnerTeam;
            if (winnerTeam === 'JUJUR') {
              soundManager.play('winJujur');
            } else if (winnerTeam === 'SABOTASE') {
              soundManager.play('winSabotase');
            } else if (winnerTeam === 'NETRAL') {
              soundManager.play('winPesangon');
            }
          }
        }

        // 3. Dramatic rubber stamp thud when a player gets DI-SP3 (non-LAST_WORDS fallback)
        if (
          nextRoom.phase !== 'LAST_WORDS' &&
          nextRoom.dayVerdict?.type === 'SP3' &&
          prevRoom.dayVerdict?.eliminatedId !== nextRoom.dayVerdict.eliminatedId
        ) {
          soundManager.play('stamp');
        }

        // 3b. Royal commissioner fanfare when Anak Bos cancels their own SP3!
        if (
          nextRoom.dayVerdict?.type === 'NEPO_SAVED' &&
          prevRoom.dayVerdict?.savedId !== nextRoom.dayVerdict.savedId
        ) {
          soundManager.play('nepoSaved');
        }

        // 4. Dramatic quote reveal sound when Last Words are submitted
        if (
          nextRoom.phase === 'LAST_WORDS' &&
          nextRoom.lastWordsState?.submitted &&
          !prevRoom.lastWordsState?.submitted
        ) {
          soundManager.play('lastWords');
        }

        return nextRoom;
      });
    };

    const onPrivateState = (nextPrivate) => {
      setPrivateState(nextPrivate);
      if (nextPrivate?.playerId) {
        setPlayerId(nextPrivate.playerId);
      }
    };

    const onChatMessage = (msg) => {
      if (msg.isAnonymous) {
        soundManager.play('suratKaleng');
      } else if (!msg.isSystem && msg.senderId !== playerIdRef.current) {
        soundManager.play('chatPop');
      }

      if (msg.channel === 'public') {
        setRoom((prev) => {
          if (!prev) return prev;
          if (prev.publicMessages?.some((m) => m.id === msg.id)) return prev;
          return {
            ...prev,
            publicMessages: [...(prev.publicMessages || []).slice(-79), msg],
          };
        });
      } else if (msg.channel === 'penjilat') {
        setPrivateState((prev) => {
          if (!prev) return prev;
          if (prev.penjilatMessages?.some((m) => m.id === msg.id)) return prev;
          return {
            ...prev,
            penjilatMessages: [...(prev.penjilatMessages || []).slice(-59), msg],
          };
        });
      } else if (msg.channel === 'alumni') {
        setPrivateState((prev) => {
          if (!prev) return prev;
          if (prev.alumniMessages?.some((m) => m.id === msg.id)) return prev;
          return {
            ...prev,
            alumniMessages: [...(prev.alumniMessages || []).slice(-59), msg],
          };
        });
      }
    };

    const onCcAlert = (alert) => {
      soundManager.play('ccBos');
      setCcBanner(alert);
      if (ccTimeoutRef.current) clearTimeout(ccTimeoutRef.current);
      ccTimeoutRef.current = setTimeout(() => {
        setCcBanner(null);
      }, 5000);
    };

    const onReaction = (rx) => {
      soundManager.play('reaction');
      setFloatingReactions((prev) => [...prev.slice(-18), rx]);
      setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((item) => item.id !== rx.id));
      }, 3100);
    };

    const onKicked = (payload) => {
      clearDelayedSounds();
      soundManager.setBgm(null);
      clearSession();
      setRoom(null);
      setPrivateState(null);
      setPlayerId(null);
      pushToast(payload?.reason || 'Kamu dikeluarkan dari ruangan.', 'error');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('player:private', onPrivateState);
    socket.on('chat:message', onChatMessage);
    socket.on('game:cc_alert', onCcAlert);
    socket.on('game:reaction', onReaction);
    socket.on('room:kicked', onKicked);

    if (socket.connected) {
      attemptReconnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('player:private', onPrivateState);
      socket.off('chat:message', onChatMessage);
      socket.off('game:cc_alert', onCcAlert);
      socket.off('game:reaction', onReaction);
      socket.off('room:kicked', onKicked);
      if (ccTimeoutRef.current) clearTimeout(ccTimeoutRef.current);
      clearDelayedSounds();
    };
  }, [attemptReconnect, pushToast, clearDelayedSounds, scheduleSound]);

  // Synchronize dynamic phase Ambience / BGM with smooth fade-in / fade-out (zero overlap)
  useEffect(() => {
    if (!room) {
      soundManager.setBgm(null);
      return;
    }
    if (room.phase === 'JAM_LEMBUR') {
      soundManager.setBgm('night');
    } else if (room.phase === 'RAPAT_EVALUASI') {
      soundManager.setBgm('day');
    } else {
      soundManager.setBgm(null);
    }
  }, [room?.phase, Boolean(room)]);

  // Stop BGM cleanly on unmount
  useEffect(() => {
    return () => {
      soundManager.setBgm(null);
    };
  }, []);

  // Synchronized countdown clock + soft clock tick every second during LAST 10 SECONDS
  useEffect(() => {
    if (!room?.phaseEndsAt) {
      setSecondsLeft(0);
      lastTickKeyRef.current = null;
      return undefined;
    }
    const tick = () => {
      const serverEstNow = Date.now() + clockOffsetMs;
      const diff = Math.max(0, Math.ceil((room.phaseEndsAt - serverEstNow) / 1000));
      setSecondsLeft(diff);

      if (
        (room.phase === 'JAM_LEMBUR' || room.phase === 'RAPAT_EVALUASI') &&
        !room.dayVerdict &&
        diff >= 1 &&
        diff <= 10
      ) {
        const key = `${room.day}_${room.phase}_${diff}`;
        if (lastTickKeyRef.current !== key) {
          lastTickKeyRef.current = key;
          soundManager.play('tick');
        }
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room?.phaseEndsAt, room?.phase, room?.day, room?.dayVerdict, clockOffsetMs]);

  const emitWithAck = useCallback(
    (event, payload = {}) =>
      new Promise((resolve) => {
        socket.emit(event, payload, (res) => {
          if (res && !res.ok && res.error) {
            pushToast(res.error, 'error');
          }
          resolve(res || { ok: false, error: 'Tidak ada respons dari server.' });
        });
      }),
    [pushToast]
  );

  const createRoom = useCallback(
    async ({ playerName, avatarId, department }) => {
      const res = await emitWithAck('room:create', { playerName, avatarId, department });
      if (res.ok) {
        soundManager.play('join');
        setPlayerId(res.playerId);
        saveSession({
          roomCode: res.roomCode,
          playerId: res.playerId,
          playerName: res.playerName,
        });
      }
      return res;
    },
    [emitWithAck]
  );

  const joinRoom = useCallback(
    async ({ roomCode, playerName, avatarId, department }) => {
      const res = await emitWithAck('room:join', {
        roomCode,
        playerName,
        avatarId,
        department,
      });
      if (res.ok) {
        soundManager.play('join');
        setPlayerId(res.playerId);
        saveSession({
          roomCode: res.roomCode,
          playerId: res.playerId,
          playerName: res.playerName,
        });
      }
      return res;
    },
    [emitWithAck]
  );

  const leaveRoom = useCallback(async () => {
    clearDelayedSounds();
    soundManager.setBgm(null);
    await emitWithAck('room:leave');
    clearSession();
    setRoom(null);
    setPrivateState(null);
    setPlayerId(null);
  }, [emitWithAck, clearDelayedSounds]);

  const addBot = useCallback(() => emitWithAck('room:add_bot'), [emitWithAck]);
  const kickPlayer = useCallback(
    (targetPlayerId) => emitWithAck('room:kick', { targetPlayerId }),
    [emitWithAck]
  );
  const startGame = useCallback(() => emitWithAck('game:start'), [emitWithAck]);
  const resetToLobby = useCallback(() => emitWithAck('game:reset'), [emitWithAck]);
  const rematchGame = useCallback(() => emitWithAck('game:rematch'), [emitWithAck]);

  const submitNightAction = useCallback(
    async (payload) => {
      const res = await emitWithAck('night:action', payload);
      if (res?.ok) {
        soundManager.play(res.logEntry ? 'itLog' : 'action');
      }
      return res;
    },
    [emitWithAck]
  );

  const markReadyForMorning = useCallback(async () => {
    const res = await emitWithAck('night:ready');
    if (res?.ok) soundManager.play('action');
    return res;
  }, [emitWithAck]);

  const saveStickyNote = useCallback(
    async (payload) => {
      const res = await emitWithAck('note:save', payload);
      if (res?.ok) soundManager.play('sticky');
      return res;
    },
    [emitWithAck]
  );

  const voteAlumniClue = useCallback(
    async (clueId) => {
      const res = await emitWithAck('alumni:vote_clue', { clueId });
      if (res?.ok) soundManager.play('action');
      return res;
    },
    [emitWithAck]
  );

  const triggerCcKeBos = useCallback(
    (targetId) => emitWithAck('day:cc_bos', { targetId }),
    [emitWithAck]
  );

  const submitDayVote = useCallback(
    async (targetId) => {
      const res = await emitWithAck('day:vote', { targetId });
      if (res?.ok) soundManager.play('vote');
      return res;
    },
    [emitWithAck]
  );

  const sendChat = useCallback(
    (channel, text) => emitWithAck('chat:send', { channel, text }),
    [emitWithAck]
  );

  const sendSuratKaleng = useCallback(
    (text) => emitWithAck('chat:surat_kaleng', { text }),
    [emitWithAck]
  );

  const sendReaction = useCallback(
    (reactionId) => emitWithAck('day:reaction', { reactionId }),
    [emitWithAck]
  );

  const submitLastWords = useCallback(
    (text) => emitWithAck('last_words:submit', { text }),
    [emitWithAck]
  );

  const toggleMute = useCallback(() => soundManager.toggleMute(), []);
  const toggleBgmMute = useCallback(() => soundManager.toggleBgmMute(), []);
  const setSfxVolume = useCallback((v) => soundManager.setSfxVolume(v), []);
  const setBgmVolume = useCallback((v) => soundManager.setBgmVolume(v), []);

  const me = useMemo(() => {
    if (!room || !playerId) return null;
    return room.players.find((p) => p.id === playerId) || null;
  }, [room, playerId]);

  const isNight = room?.phase === 'JAM_LEMBUR';

  const value = {
    connected,
    reconnecting,
    room,
    privateState,
    playerId,
    me,
    isNight,
    secondsLeft,
    toasts,
    ccBanner,
    floatingReactions,
    muted: audioState.isMuted,
    audioState,
    toggleMute,
    toggleBgmMute,
    setSfxVolume,
    setBgmVolume,
    pushToast,
    createRoom,
    joinRoom,
    leaveRoom,
    addBot,
    kickPlayer,
    startGame,
    resetToLobby,
    rematchGame,
    submitNightAction,
    markReadyForMorning,
    saveStickyNote,
    voteAlumniClue,
    triggerCcKeBos,
    submitDayVote,
    sendChat,
    sendSuratKaleng,
    sendReaction,
    submitLastWords,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
