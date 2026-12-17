import { ROLES_META } from '../lib/rolesMeta';

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let linesDrawn = 0;
  let currY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      linesDrawn += 1;
      if (linesDrawn >= maxLines) {
        const clipped = `${line.slice(0, Math.max(0, line.length - 3))}...`;
        ctx.fillText(clipped, x, currY);
        return currY + lineHeight;
      }
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
    currY += lineHeight;
  }
  return currY;
}

/**
 * Generates a high-resolution 1080x1350 (4:5 IG Story / WhatsApp shareable)
 * "Surat Paklaring & Laporan Akhir Rapat" PNG image and triggers download.
 */
export async function downloadPaklaringReport(room) {
  if (!room?.gameOver) return false;

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const [logoImg, stampImg] = await Promise.all([
    loadImage('/assets/ui/logo-bukan-penjilat.png'),
    loadImage('/assets/ui/stamp-sp3.png'),
  ]);

  const { winnerTeam, winnerTitle, winnerSubtitle, awards = [] } = room.gameOver;

  // 1. Background corporate office paper + subtle blueprint grid
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer executive document frame
  drawRoundedRect(ctx, 32, 32, W - 64, H - 64, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#CBD5E1';
  ctx.stroke();

  // 2. Top Document Header: Logo + Official Document Title
  if (logoImg) {
    const logoH = 148;
    const logoW = (logoImg.width / logoImg.height) * logoH;
    ctx.drawImage(logoImg, 64, 56, logoW, logoH);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#4F46E5';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('SURAT PAKLARING & LAPORAN AKHIR', W - 68, 98);

  ctx.fillStyle = '#0F172A';
  ctx.font = '900 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('HASIL RAPAT EVALUASI', W - 68, 138);

  ctx.fillStyle = '#64748B';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  const codeFmt = room.code.split('').join('-');
  ctx.fillText(
    `RUANG ${codeFmt}  •  ${room.players.length} KARYAWAN  •  ${room.day || 1} HARI`,
    W - 68,
    172
  );
  ctx.textAlign = 'left';

  // 3. Grand Winner Banner Card
  const bannerY = 224;
  const bannerH = 212;
  drawRoundedRect(ctx, 64, bannerY, W - 128, bannerH, 26);

  const grad = ctx.createLinearGradient(64, bannerY, W - 64, bannerY + bannerH);
  if (winnerTeam === 'SABOTASE') {
    grad.addColorStop(0, '#991B1B');
    grad.addColorStop(0.55, '#BE123C');
    grad.addColorStop(1, '#0F172A');
  } else if (winnerTeam === 'NETRAL') {
    grad.addColorStop(0, '#D97706');
    grad.addColorStop(0.55, '#F59E0B');
    grad.addColorStop(1, '#EA580C');
  } else {
    grad.addColorStop(0, '#3730A3');
    grad.addColorStop(0.55, '#1D4ED8');
    grad.addColorStop(1, '#047857');
  }
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle diagonal watermark stamp inside banner
  if (stampImg) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.translate(W - 190, bannerY + 110);
    ctx.rotate(-0.18);
    ctx.drawImage(stampImg, -120, -60, 240, 120);
    ctx.restore();
  }

  // Pill tag
  drawRoundedRect(ctx, 96, bannerY + 26, 250, 34, 17);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 15px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('KEPUTUSAN FINAL HRD', 118, bannerY + 49);

  // Winner Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 36px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(winnerTitle, 96, bannerY + 108, W - 210);

  // Winner Subtitle
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  wrapText(ctx, winnerSubtitle, 96, bannerY + 144, W - 230, 28, 2);

  // 4. End-Game Awards (2x2 Grid)
  const awardsTitleY = 478;
  ctx.fillStyle = '#334155';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PENGHARGAAN TAHUNAN HRD (END-GAME AWARDS)', 66, awardsTitleY);

  const cardGap = 20;
  const cardW = (W - 128 - cardGap) / 2;
  const cardH = 160;
  const awardsStartY = awardsTitleY + 20;

  const awardAccents = {
    tumbal_proyek: { bg: '#FFF1F2', border: '#FECDD3', title: '#BE123C' },
    tukang_fitnah: { bg: '#FFF7ED', border: '#FED7AA', title: '#C2410C' },
    detektif_pantry: { bg: '#F0F9FF', border: '#BAE6FD', title: '#0369A1' },
    karyawan_ghaib: { bg: '#FAF5FF', border: '#E9D5FF', title: '#7E22CE' },
  };

  awards.slice(0, 4).forEach((aw, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 64 + col * (cardW + cardGap);
    const cy = awardsStartY + row * (cardH + cardGap);
    const style = awardAccents[aw.id] || { bg: '#F8FAFC', border: '#E2E8F0', title: '#4F46E5' };

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 20);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = style.border;
    ctx.stroke();

    ctx.fillStyle = style.title;
    ctx.font = '800 14px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(aw.title.toUpperCase(), cx + 22, cy + 34);

    ctx.fillStyle = '#0F172A';
    ctx.font = '900 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(aw.winnerName, cx + 22, cy + 68, cardW - 44);

    if (aw.winnerRole && ROLES_META[aw.winnerRole]) {
      const roleName = ROLES_META[aw.winnerRole].name;
      ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
      const rw = ctx.measureText(roleName).width + 20;
      drawRoundedRect(ctx, cx + 22, cy + 80, rw, 24, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = style.border;
      ctx.stroke();
      ctx.fillStyle = style.title;
      ctx.fillText(roleName, cx + 32, cy + 97);
    }

    ctx.fillStyle = '#475569';
    ctx.font = '600 15px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapText(ctx, aw.reason, cx + 22, cy + 128, cardW - 44, 20, 2);
  });

  // 5. Full Employee Role Reveal Roster (2 columns, up to 10 players)
  const rosterTitleY = awardsStartY + cardH * 2 + cardGap + 42;
  ctx.fillStyle = '#334155';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('BONGKAR IDENTITAS SELURUH KARYAWAN', 66, rosterTitleY);

  const rowH = 56;
  const rowGap = 12;
  const rosterStartY = rosterTitleY + 18;
  const colW = (W - 128 - 18) / 2;

  room.players.slice(0, 10).forEach((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = 64 + col * (colW + 18);
    const ry = rosterStartY + row * (rowH + rowGap);
    const roleMeta = p.role ? ROLES_META[p.role] : null;
    const isSabotase = p.team === 'SABOTASE';
    const isNetral = p.team === 'NETRAL';

    drawRoundedRect(ctx, rx, ry, colW, rowH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = isSabotase ? '#FCA5A5' : isNetral ? '#FCD34D' : '#CBD5E1';
    ctx.stroke();

    // Left color accent bar
    drawRoundedRect(ctx, rx + 8, ry + 10, 6, rowH - 20, 3);
    ctx.fillStyle = isSabotase ? '#DC2626' : isNetral ? '#F59E0B' : '#2563EB';
    ctx.fill();

    // Player Name (+ Win Streak badge if >= 2x!)
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
    const streakSuffix = (p.winStreak || 0) >= 2 ? `  (${p.winStreak}x Streak)` : '';
    ctx.fillText(`${p.name}${streakSuffix}`, rx + 26, ry + 26, colW - 155);

    // Role Label
    ctx.fillStyle = isSabotase ? '#B91C1C' : isNetral ? '#B45309' : '#1D4ED8';
    ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(roleMeta ? `${roleMeta.name} (${roleMeta.teamLabel})` : '-', rx + 26, ry + 45, colW - 155);

    // Right Status Pill (SELAMAT / DI-SP3 / RESIGN)
    const statusLabel =
      p.status === 'ALIVE' ? 'SELAMAT' : p.eliminatedReason === 'SP3' ? 'DI-SP3' : 'RESIGN';
    const pillW = 92;
    const pillX = rx + colW - pillW - 12;
    drawRoundedRect(ctx, pillX, ry + 14, pillW, 28, 10);
    ctx.fillStyle =
      p.status === 'ALIVE' ? '#DCFCE7' : p.eliminatedReason === 'SP3' ? '#FEE2E2' : '#FEF3C7';
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle =
      p.status === 'ALIVE' ? '#15803D' : p.eliminatedReason === 'SP3' ? '#B91C1C' : '#B45309';
    ctx.font = '900 12px "JetBrains Mono", monospace';
    ctx.fillText(statusLabel, pillX + pillW / 2, ry + 32);
    ctx.textAlign = 'left';
  });

  // 6. Footer Branding
  const footerY = H - 62;
  ctx.fillStyle = '#64748B';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Main bareng teman di bukanpenjilat.vercel.app', 68, footerY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#4F46E5';
  ctx.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Built by yumastudio.digital', W - 68, footerY);
  ctx.textAlign = 'left';

  // Trigger clean PNG download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `surat-paklaring-bukan-penjilat-${room.code}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return true;
}
