# Custom Audio Files (Optional)

Folder ini digunakan oleh `client/src/utils/soundManager.js` dengan sistem **hybrid audio**.
Jika file `.mp3` di bawah ini ditaruh di folder ini (`client/public/sounds/`), game akan otomatis memutar file MP3 tersebut. Jika belum ada, game otomatis memakai suara sintetis Web Audio API tanpa error 404.

## Daftar File SFX
- `stamp.mp3` — Stempel berat DI-SP3 / RESIGN
- `email-blast.mp3` — Notifikasi Email Blast HRD pagi
- `cc-bos.mp3` — Alert tajam CC ke Bos
- `role-reveal.mp3` — Swipe kartu akses saat ROLE_REVEAL
- `tick.mp3` — Detak jam 10 detik terakhir Jam Lembur & Rapat Evaluasi
- `event-alert.mp3` — Notifikasi dramatis/glitch saat Random Event Kantor aktif
- `chat-pop.mp3` — Pop halus pesan baru di chat rapat / alumni
- `win-jujur.mp3` — Chime kemenangan Kubu Jujur
- `win-sabotase.mp3` — Nada dramatis/gelap kemenangan Kubu Sabotase
- `win-pesangon.mp3` — Suara mesin kasir (cha-ching!) kemenangan Incar Pesangon

## Daftar File BGM / Ambience (Volume 0.12 - 0.15)
- `bgm-night.mp3` — Ambience kantor malam (JAM_LEMBUR)
- `bgm-day.mp3` — Ambience kantor siang santai (RAPAT_EVALUASI)
