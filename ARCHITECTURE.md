# SP3: Rapat Evaluasi — Arsitektur & Struktur Proyek

## 1. Struktur File Monorepo

```text
sp3rapatevaluasi/
├── package.json                     # Root workspace scripts (dev, build, install:all)
├── ARCHITECTURE.md                  # Dokumen struktur file & state machine
├── public/                          # Raw source asset sheets (aset1.jpeg, aset2.jpeg)
├── server/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── index.js                 # Express + Socket.io HTTP server, CORS, healthcheck
│       ├── constants/
│       │   └── gameConfig.js        # Roles, balancing table (5–10p), timers, events, emojis, bots
│       ├── engine/
│       │   ├── roomManager.js       # CRUD room, 4-letter code gen, reconnect, host transfer
│       │   ├── gameEngine.js        # Authoritative state machine, night/day resolvers, win checks
│       │   ├── botController.js     # AI behavior for bots (night actions, day chat, CC ke Bos, voting)
│       │   └── awardsCalculator.js  # Telemetry aggregation & End-Game Awards generator
│       └── sockets/
│           └── registerHandlers.js  # Socket.io event routing & strict anti-cheat payload emitters
└── client/
    ├── package.json
    ├── index.html                   # Favicon & title setup
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env.example
    ├── public/
    │   └── assets/
    │       ├── roles/               # 6 extracted portraits from aset1 + anak-magang.svg
    │       └── ui/                  # Extracted logo-main.png, stamp-sp3.png, favicon.png
    └── src/
        ├── main.jsx
        ├── App.jsx                  # Root phase router + dynamic Day/Night theme wrapper
        ├── index.css                # Tailwind layers, custom stamp animations, corporate grid
        ├── lib/
        │   ├── socket.js            # Socket.io singleton client
        │   ├── storage.js           # localStorage persistence for auto-reconnect
        │   └── rolesMeta.js         # Client-side static role descriptions, assets, avatars
        ├── context/
        │   └── GameContext.jsx      # Unified socket state, reconnect flow, actions & toasts
        └── components/
            ├── layout/
            │   ├── TopWorkspaceBar.jsx   # Slack/HRD header, room code, timer, event banner
            │   └── RoleGuideModal.jsx    # Reference modal for all 7 roles & balancing rules
            ├── cards/
            │   ├── EmployeeIdCard.jsx    # Lanyard ID card, avatars, DI-SP3/RESIGN stamps, sticky notes
            │   └── MyRoleCard.jsx        # Private role card with hide/show privacy cover
            ├── screens/
            │   ├── LandingScreen.jsx     # Main logo, Create Room / Join Room with avatar picker
            │   ├── LobbyScreen.jsx       # A-B-C-D room code, Tambah Bot, role composition preview
            │   ├── RoleRevealModal.jsx   # 8s dramatic private role reveal overlay
            │   ├── EmailBlastModal.jsx   # 8s HRD Email Notification morning briefing
            │   ├── GameWorkspace.jsx     # Main Day/Night responsive Slack/Trello board
            │   └── GameOverScreen.jsx    # Winner banner, full role reveal & End-Game Awards
            └── panels/
                ├── NightActionPanel.jsx  # Role-specific Jam Lembur interactive panel
                ├── DayActionBar.jsx      # Voting summary, abstain button & CC ke Bos log
                ├── ChatPanel.jsx         # Tabbed chat (#rapat-evaluasi, #penjilat, #grup-alumni)
                └── AlumniPanel.jsx       # Eliminated player controls & clue emoji voting
```

## 2. Server-Side State Machine

```text
  [LOBBY]
     │ (Host clicks Start, 5–10 players)
     ▼
  [ROLE_REVEAL] ──── 8s auto-timer ────┐
                                       ▼
  ┌──────────────────────────────► [JAM_LEMBUR] (Night - 30s)
  │                                  • Roll 25% daily Random Event
  │                                  • Penjilat chat + sabotage vote
  │                                  • Anak IT log check (blocked if SERVER_DOWN)
  │                                  • Mentor Baik backup
  │                                  • Anak Magang 2-player faction compare
  │                                  • Karyawan Teladan private "Curiga" sticky notes
  │                                  • Grup Alumni chat + clue emoji vote
  │                                    │ (Timer ends or all active actions locked)
  │                                    ▼
  │                                [EMAIL_BLAST] (Morning - 8s)
  │                                  • HRD email popup: Resign / Backup Aman
  │                                  • Gosip Pantry / Sidak Direksi / Alumni Emoji
  │                                    │
  │                    ┌───(Sabotase >= Jujur?)───► [GAME_OVER]
  │                    │ (No)
  │                    ▼
  │                                [RAPAT_EVALUASI] (Day - 90s / 30s if Sidak Direksi)
  │                                  • Public chat + "CC ke Bos" real-time alerts
  │                                  • Voting SP3 (strict majority/plurality > skip)
  │                                    │
  │                    ┌───(Incar Pesangon DI-SP3?)──► [GAME_OVER] (Incar Pesangon Wins)
  │                    ├───(Penjilat == 0?)──────────► [GAME_OVER] (Kubu Jujur Wins)
  │                    ├───(Penjilat >= Jujur?)──────► [GAME_OVER] (Kubu Sabotase Wins)
  └───────(Game continues)─────────────┘
```

## 3. Security & Anti-Cheat Model

- **Public Room State (`room:state`):** Broadcast to room; strips `role`, `team`, `nightActions`, and private notes while `phase !== 'GAME_OVER'`.
- **Private Player State (`player:private`):** Sent strictly via `io.to(player.socketId).emit(...)`. Contains only the player's own role, investigation log history, sticky notes, active night action confirmation, and (only for Penjilat / Buzzer Kantor) Penjilat teammate IDs.
- **Channel Isolation:** `#penjilat-rahasia` and `#grup-alumni` messages are emitted exclusively to authorized alive Penjilat sockets and eliminated player sockets respectively.
- **Auto-Reconnect:** `playerId` + `roomCode` persisted in `localStorage`; server rebinds socket ID seamlessly without dropping the player from an active match.
