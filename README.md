# Bukan Penjilat — Office Sabotase Party Game

Game multiplayer social deduction real-time bertema budak korporat & sabotase kantor. Built by [yumastudio.digital](https://yumastudio.digital/).

## Tech Stack
- **Backend (`/server`):** Node.js, Express, Socket.io (CORS configured)
- **Frontend (`/client`):** React (Vite), Tailwind CSS, Lucide React

## Cara Menjalankan Secara Lokal

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Jalankan Backend & Frontend (Development)
Buka 2 terminal terpisah:

**Terminal 1 (Server — port 3001):**
```bash
npm run dev:server
```

**Terminal 2 (Client — port 5173):**
```bash
npm run dev:client
```

Lalu buka `http://localhost:5173` di browser!
> **Tips Testing Solo:** Buat ruangan baru lalu klik **"Tambah Bot"** hingga 5–10 karyawan dan langsung tekan **"Mulai Rapat"**.

### 3. Mode Production (Single Server)
```bash
npm run build:client
npm run start:server
```
Server Express akan otomatis menyajikan frontend dari `client/dist` di `http://localhost:3001`.

### 4. Deploy Terpisah (Backend Render/Railway + Frontend Vercel/Netlify)
- **Server (`/server`):** Set environment variable `PORT` dan `CLIENT_ORIGIN=https://domain-frontend-kamu.vercel.app`
- **Client (`/client`):** Set environment variable `VITE_SERVER_URL=https://domain-backend-kamu.onrender.com`

## Verifikasi Otomatis
```bash
npm run test:server
```
