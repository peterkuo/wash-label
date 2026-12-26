'use strict';

// Local-only 1080px PNG reminder card renderer (Canvas 2D) & photo thumbnail helper.
// Zero network calls, zero uploads — everything runs strictly inside the browser.

const CARD_THEMES = {
  danger: {
    bar: '#a63a35',
    badgeBg: '#f9ecea',
    badgeBorder: '#dfb7b2',
    badgeText: '#8c2b27',
    symBg: '#fffaf9',
    symInk: '#8c2b27'
  },
  caution: {
    bar: '#9c6615',
    badgeBg: '#fbf4e4',
    badgeBorder: '#e2cba0',
    badgeText: '#7a4e0c',
    symBg: '#fffdf8',
    symInk: '#5c4319'
  },
  safe: {
    bar: '#2d6247',
    badgeBg: '#ebf3ee',
    badgeBorder: '#b6d0c0',
    badgeText: '#234f38',
    symBg: '#f8fbf9',
    symInk: '#234f38'
  },
  empty: {
    bar: '#6d736e',
    badgeBg: '#efede7',
    badgeBorder: '#d5d2c8',
    badgeText: '#3e453f',
    symBg: '#faf8f3',
    symInk: '#3e453f'
  }
};

function cardRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 4) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const paragraphs = clean.split(/\r?\n/);
  const lines = [];
  for (const para of paragraphs) {
    const chars = Array.from(para);
    let line = '';
    for (const ch of chars) {
      const test = line + ch;
      const isClosingPunct = /[。，、；：！？」』）]/.test(ch);
      if (ctx.measureText(test).width > maxWidth && line && !isClosingPunct) {
        lines.push(line.trimEnd());
        line = ch.trimStart();
        if (lines.length >= maxLines) break;
      } else {
        line = test;
      }
    }
    if (line && lines.length < maxLines) lines.push(line.trimEnd());
    if (lines.length >= maxLines) break;
  }
  return lines;
}

function drawStatusIcon(ctx, level, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = r * 0.14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  if (level === 'danger') {
    const d = r * 0.44;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  } else if (level === 'safe') {
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + r * 0.04);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.36);
    ctx.lineTo(cx + r * 0.44, cy - r * 0.32);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r * 0.46);
    ctx.lineTo(cx, cy + r * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.42, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCoverImage(ctx, img, x, y, w, h, radius) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.save();
  cardRoundRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

// Render a clean 1080px-wide PNG card to the given canvas element.
function renderReminderCard(canvas, options) {
  const {
    lang = 'zh-TW',
    t,
    selected = [],
    verdict,
    nickname = '',
    note = '',
    photoImg = null,
    release = 'v001'
  } = options;

  const isRtl = lang === 'ar';
  const theme = CARD_THEMES[verdict.level] || CARD_THEMES.empty;
  const W = 1080;
  const padX = 72;
  const innerW = W - padX * 2;
  const fontStack = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif';

  // Measure dynamic layout height first.
  const tmpCtx = canvas.getContext('2d');
  tmpCtx.font = `700 48px ${fontStack}`;
  const nickText = nickname.trim() || t.cardDefaultItem;
  const nickLines = wrapTextLines(tmpCtx, nickText, photoImg ? innerW - 220 : innerW, 2);

  tmpCtx.font = `500 30px ${fontStack}`;
  const noteLines = note.trim() ? wrapTextLines(tmpCtx, note.trim(), innerW - 64, 3) : [];

  const tipRows = verdict.tips.map(key => {
    tmpCtx.font = `500 32px ${fontStack}`;
    return wrapTextLines(tmpCtx, t[key], innerW - 96, 2);
  });

  const symPerRow = Math.min(Math.max(selected.length, 1), 4);
  const symRows = selected.length ? Math.ceil(selected.length / symPerRow) : 0;

  let totalH = 0;
  totalH += 22;           // top accent bar
  totalH += 72;           // breathing space
  totalH += 56;           // kicker line
  totalH += 28;
  totalH += Math.max(photoImg ? 184 : 0, nickLines.length * 64 + 12);
  totalH += 36;
  totalH += 216;          // big traffic-light verdict banner
  totalH += 36;
  if (symRows > 0) {
    totalH += 54 + symRows * 190 + (symRows - 1) * 18 + 30;
  }
  if (tipRows.length > 0) {
    totalH += 52;
    for (const lines of tipRows) totalH += lines.length * 46 + 22;
    totalH += 20;
  }
  if (noteLines.length > 0) {
    totalH += 44 + noteLines.length * 44 + 44;
  }
  totalH += 98;           // subtle footer
  totalH = Math.max(totalH, 1080);

  canvas.width = W;
  canvas.height = Math.round(totalH);
  const ctx = canvas.getContext('2d');

  // Linen paper base
  ctx.fillStyle = '#f6f4ef';
  ctx.fillRect(0, 0, W, canvas.height);

  // Inner card surface
  cardRoundRect(ctx, 32, 32, W - 64, canvas.height - 64, 34);
  ctx.fillStyle = '#fffefb';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e1ddd3';
  ctx.stroke();

  // Top semantic color ribbon clipped to card
  ctx.save();
  cardRoundRect(ctx, 32, 32, W - 64, canvas.height - 64, 34);
  ctx.clip();
  ctx.fillStyle = theme.bar;
  ctx.fillRect(32, 32, W - 64, 22);
  ctx.restore();

  let y = 104;
  const textAlign = isRtl ? 'right' : 'left';
  const anchorX = isRtl ? W - padX : padX;

  // Kicker
  ctx.fillStyle = '#5c665f';
  ctx.font = `600 26px ${fontStack}`;
  ctx.textAlign = textAlign;
  ctx.textBaseline = 'top';
  ctx.fillText(t.cardKicker, anchorX, y);
  y += 50;

  // Item nickname + optional thumbnail
  const headerTop = y;
  const thumbSize = 180;
  const textMaxW = photoImg ? innerW - thumbSize - 32 : innerW;
  if (photoImg) {
    const thumbX = isRtl ? padX : W - padX - thumbSize;
    drawCoverImage(ctx, photoImg, thumbX, headerTop, thumbSize, thumbSize, 26);
    ctx.strokeStyle = '#dad6cc';
    ctx.lineWidth = 2;
    cardRoundRect(ctx, thumbX, headerTop, thumbSize, thumbSize, 26);
    ctx.stroke();
  }

  ctx.fillStyle = '#252c27';
  ctx.font = `700 48px ${fontStack}`;
  const fittedNickLines = wrapTextLines(ctx, nickText, textMaxW, 2);
  const nickBlockH = fittedNickLines.length * 64;
  let ny = photoImg ? headerTop + Math.max(0, (thumbSize - nickBlockH) / 2 - 4) : headerTop + 6;
  for (const line of fittedNickLines) {
    ctx.fillText(line, anchorX, ny);
    ny += 64;
  }
  y = headerTop + Math.max(photoImg ? thumbSize : 0, nickBlockH + 12) + 34;

  // Big traffic-light verdict banner
  const bannerH = 216;
  cardRoundRect(ctx, padX, y, innerW, bannerH, 28);
  ctx.fillStyle = theme.badgeBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = theme.badgeBorder;
  ctx.stroke();

  const iconCx = isRtl ? W - padX - 88 : padX + 88;
  drawStatusIcon(ctx, verdict.level, iconCx, y + bannerH / 2, 46, theme.badgeText);

  const vTextX = isRtl ? W - padX - 164 : padX + 164;
  const vMaxW = innerW - 200;
  ctx.fillStyle = theme.badgeText;
  ctx.font = `800 58px ${fontStack}`;
  const headText = t[verdict.headlineKey];
  const headSize = ctx.measureText(headText).width > vMaxW ? 48 : 58;
  ctx.font = `800 ${headSize}px ${fontStack}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(headText, vTextX, y + 84);

  ctx.fillStyle = '#38403a';
  ctx.font = `500 28px ${fontStack}`;
  const subLines = wrapTextLines(ctx, t[verdict.subKey], vMaxW, 2);
  ctx.textBaseline = 'top';
  let sy = y + 132;
  for (const line of subLines) {
    ctx.fillText(line, vTextX, sy);
    sy += 36;
  }
  y += bannerH + 40;

  // Selected ISO/CNS care symbols drawn as crisp vector paths
  if (selected.length > 0) {
    ctx.fillStyle = '#5c665f';
    ctx.font = `600 25px ${fontStack}`;
    ctx.textAlign = textAlign;
    ctx.fillText(t.cardSymbolsLabel, anchorX, y);
    y += 46;

    const gap = 18;
    const cols = Math.min(Math.max(selected.length, 1), 4);
    const tileW = (innerW - gap * (cols - 1)) / cols;
    const tileH = 190;

    selected.forEach((symId, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const colPos = isRtl ? (cols - 1 - c) : c;
      const tx = padX + colPos * (tileW + gap);
      const ty = y + r * (tileH + gap);

      cardRoundRect(ctx, tx, ty, tileW, tileH, 22);
      ctx.fillStyle = symId === 'dry-no' || symId === 'wash-no' ? '#fcf2f0' : '#f7f5f0';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = symId === 'dry-no' || symId === 'wash-no' ? '#e1bbb6' : '#ddd9cf';
      ctx.stroke();

      const symSize = 90;
      const symColor = symId === 'dry-no' || symId === 'wash-no' ? '#8c2b27' : '#252c27';
      drawSymbolOnCanvas(ctx, symId, tx + (tileW - symSize) / 2, ty + 16, symSize, symColor);

      ctx.fillStyle = '#2c342e';
      ctx.font = `600 23px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const label = t.symbols[symId] ? t.symbols[symId].short : symId;
      const shortLines = wrapTextLines(ctx, label, tileW - 18, 2);
      if (shortLines.length >= 2) {
        ctx.fillText(shortLines[0], tx + tileW / 2, ty + 116);
        ctx.fillText(shortLines[1], tx + tileW / 2, ty + 146);
      } else {
        ctx.fillText(shortLines[0] || '', tx + tileW / 2, ty + 126);
      }
    });

    y += symRows * tileH + (symRows - 1) * gap + 38;
  }

  // Plain-language checklist
  if (tipRows.length > 0) {
    ctx.textAlign = textAlign;
    ctx.fillStyle = '#5c665f';
    ctx.font = `600 25px ${fontStack}`;
    ctx.fillText(t.cardTipsLabel, anchorX, y);
    y += 48;

    for (const lines of tipRows) {
      const dotX = isRtl ? W - padX - 18 : padX + 18;
      ctx.fillStyle = theme.bar;
      ctx.beginPath();
      ctx.arc(dotX, y + 20, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#262d28';
      ctx.font = `500 32px ${fontStack}`;
      const tx = isRtl ? W - padX - 46 : padX + 46;
      for (const line of lines) {
        ctx.fillText(line, tx, y);
        y += 46;
      }
      y += 22;
    }
  }

  // Extra family note box
  if (noteLines.length > 0) {
    y += 6;
    const noteBoxH = noteLines.length * 44 + 46;
    cardRoundRect(ctx, padX, y, innerW, noteBoxH, 20);
    ctx.fillStyle = '#f5f2ea';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#dcd7cb';
    ctx.stroke();

    ctx.fillStyle = '#2f3731';
    ctx.font = `500 30px ${fontStack}`;
    ctx.textAlign = textAlign;
    const nx = isRtl ? W - padX - 30 : padX + 30;
    let lny = y + 24;
    for (const line of noteLines) {
      ctx.fillText(line, nx, lny);
      lny += 44;
    }
    y += noteBoxH + 20;
  }

  // Quiet footer
  const footY = canvas.height - 86;
  ctx.strokeStyle = '#e6e2d8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, footY - 18);
  ctx.lineTo(W - padX, footY - 18);
  ctx.stroke();

  ctx.fillStyle = '#68716b';
  ctx.font = `500 24px ${fontStack}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(t.appName, padX, footY);

  ctx.textAlign = 'right';
  ctx.fillText(`${release} · Beta · by TaiOne`, W - padX, footY);
}

// Safely decode and shrink a user-picked garment photo locally (no upload).
function readLocalThumbnail(file, maxSide = 360) {
  return new Promise((resolve, reject) => {
    if (!file || !String(file.type || '').startsWith('image/')) {
      reject(Error('Invalid image'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(Error('Read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(Error('Decode failed'));
      img.onload = () => {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        const ratio = Math.min(1, maxSide / Math.max(iw, ih));
        const cw = Math.max(1, Math.round(iw * ratio));
        const ch = Math.max(1, Math.round(ih * ratio));
        const off = document.createElement('canvas');
        off.width = cw;
        off.height = ch;
        const ctx = off.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        let dataUrl = '';
        try {
          dataUrl = off.toDataURL('image/jpeg', 0.82);
        } catch {
          reject(Error('Encode failed'));
          return;
        }
        const thumbImg = new Image();
        thumbImg.onload = () => resolve({ dataUrl, img: thumbImg });
        thumbImg.onerror = () => reject(Error('Thumb load failed'));
        thumbImg.setAttribute('src', dataUrl);
      };
      img.setAttribute('src', String(reader.result));
    };
    reader.readAsDataURL(file);
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { renderReminderCard, readLocalThumbnail };
}
