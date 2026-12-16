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
import { playSound } from '../lib/sound';

const GameContext = createContext(null);

export function GameProvider({ children }) {
  const [connected, setConnected] = useState(socket.connected);
  const [reconnecting, setReconnecting] = useState(false);
  const [room, setRoom] = useState(null);
  const [privateState, setPrivateState] = useState(null);
  const [playerId, setPlayerId] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [ccBanner, setCcBanner] = useState(null);
  const [muted, setMuted] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const playerIdRef = useRef(null);
  playerIdRef.current = playerId;

  const ccTimeoutRef = useRef(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const lastTickSecRef = useRef(null);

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
        const prevPhase = prevRoom?.phase;

        // Player joined sound in Lobby
        if (
          prevRoom &&
          prevRoom.phase === 'LOBBY' &&
          nextRoom.phase === 'LOBBY' &&
          nextRoom.players.length > prevRoom.players.length
        ) {
          playSound('join', mutedRef.current);
        }

        // Phase transition sounds
        if (prevPhase && prevPhase !== nextRoom.phase) {
          if (nextRoom.phase === 'ROLE_REVEAL') playSound('roleReveal', mutedRef.current);
          if (nextRoom.phase === 'JAM_LEMBUR') playSound('night', mutedRef.current);
          if (nextRoom.phase === 'EMAIL_BLAST') {
            playSound('email', mutedRef.current);
            if (nextRoom.morningReport?.outcomeType === 'RESIGN') {
              setTimeout(() => playSound('stamp', mutedRef.current), 360);
            }
          }
          if (nextRoom.phase === 'RAPAT_EVALUASI') playSound('day', mutedRef.current);
          if (nextRoom.phase === 'GAME_OVER') {
            const didWin = nextRoom.gameOver?.winningPlayerIds?.includes(playerIdRef.current);
            playSound(didWin ? 'win' : 'lose', mutedRef.current);
          }
        }

        // Dramatic stamp thud on DI-SP3 verdict
        if (
          nextRoom.dayVerdict?.type === 'SP3' &&
          prevRoom?.dayVerdict?.eliminatedId !== nextRoom.dayVerdict.eliminatedId
        ) {
          playSound('stamp', mutedRef.current);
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
      if (!msg.isSystem && msg.senderId !== playerIdRef.current) {
        playSound('chat', mutedRef.current);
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
      playSound('cc', mutedRef.current);
      setCcBanner(alert);
      if (ccTimeoutRef.current) clearTimeout(ccTimeoutRef.current);
      ccTimeoutRef.current = setTimeout(() => {
        setCcBanner(null);
      }, 5000);
    };

    const onKicked = (payload) => {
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
      socket.off('room:kicked', onKicked);
      if (ccTimeoutRef.current) clearTimeout(ccTimeoutRef.current);
    };
  }, [attemptReconnect, pushToast]);

  // Synchronized countdown clock + subtle last-5s urgent tick sound
  useEffect(() => {
    if (!room?.phaseEndsAt) {
      setSecondsLeft(0);
      lastTickSecRef.current = null;
      return undefined;
    }
    const tick = () => {
      const serverEstNow = Date.now() + clockOffsetMs;
      const diff = Math.max(0, Math.ceil((room.phaseEndsAt - serverEstNow) / 1000));
      setSecondsLeft(diff);

      if (
        (room.phase === 'JAM_LEMBUR' || room.phase === 'RAPAT_EVALUASI') &&
        diff >= 1 &&
        diff <= 5 &&
        lastTickSecRef.current !== diff
      ) {
        lastTickSecRef.current = diff;
        playSound('tick', mutedRef.current);
      }
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room?.phaseEndsAt, room?.phase, clockOffsetMs]);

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
        playSound('join', mutedRef.current);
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
        playSound('join', mutedRef.current);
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
    await emitWithAck('room:leave');
    clearSession();
    setRoom(null);
    setPrivateState(null);
    setPlayerId(null);
  }, [emitWithAck]);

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
        playSound(res.logEntry ? 'itLog' : 'action', mutedRef.current);
      }
      return res;
    },
    [emitWithAck]
  );

  const markReadyForMorning = useCallback(async () => {
    const res = await emitWithAck('night:ready');
    if (res?.ok) playSound('action', mutedRef.current);
    return res;
  }, [emitWithAck]);

  const saveStickyNote = useCallback(
    async (payload) => {
      const res = await emitWithAck('note:save', payload);
      if (res?.ok) playSound('sticky', mutedRef.current);
      return res;
    },
    [emitWithAck]
  );

  const voteAlumniClue = useCallback(
    async (clueId) => {
      const res = await emitWithAck('alumni:vote_clue', { clueId });
      if (res?.ok) playSound('action', mutedRef.current);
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
      if (res?.ok) playSound('vote', mutedRef.current);
      return res;
    },
    [emitWithAck]
  );

  const sendChat = useCallback(
    (channel, text) => emitWithAck('chat:send', { channel, text }),
    [emitWithAck]
  );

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
    muted,
    setMuted,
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
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
