'use strict';

// ISO 3758 / Taiwan CNS 8148 care symbol catalog, unified SVG generator,
// Canvas 2D vector renderer (for crisp 1080px reminder cards), and verdict engine.

const WASH_CATEGORIES = [
  { id: 'dry', mode: 'single' },
  { id: 'wash', mode: 'single' },
  { id: 'hang', mode: 'hang' },
  { id: 'bleach', mode: 'single' },
  { id: 'finish', mode: 'finish' }
];

const WASH_SYMBOLS = [
  // 1. Tumble drying (most critical, shown first)
  { id: 'dry-no', category: 'dry', group: 'dry' },
  { id: 'dry-low', category: 'dry', group: 'dry' },
  { id: 'dry-normal', category: 'dry', group: 'dry' },
  { id: 'dry-any', category: 'dry', group: 'dry' },

  // 2. Washing & temperature
  { id: 'wash-30-extra', category: 'wash', group: 'wash' },
  { id: 'wash-30-delicate', category: 'wash', group: 'wash' },
  { id: 'wash-30', category: 'wash', group: 'wash' },
  { id: 'wash-40-delicate', category: 'wash', group: 'wash' },
  { id: 'wash-40', category: 'wash', group: 'wash' },
  { id: 'wash-60', category: 'wash', group: 'wash' },
  { id: 'wash-hand', category: 'wash', group: 'wash' },
  { id: 'wash-no', category: 'wash', group: 'wash' },

  // 3. Natural drying (single choice among line/shade/drip/flat/flat-shade; no-wring toggles independently)
  { id: 'hang-line', category: 'hang', group: 'natural' },
  { id: 'hang-shade', category: 'hang', group: 'natural' },
  { id: 'hang-drip', category: 'hang', group: 'natural' },
  { id: 'hang-flat', category: 'hang', group: 'natural' },
  { id: 'hang-flat-shade', category: 'hang', group: 'natural' },
  { id: 'hang-no-wring', category: 'hang', group: 'wring' },

  // 4. Bleaching
  { id: 'bleach-any', category: 'bleach', group: 'bleach' },
  { id: 'bleach-non-chlorine', category: 'bleach', group: 'bleach' },
  { id: 'bleach-no', category: 'bleach', group: 'bleach' },

  // 5. Ironing & professional dry cleaning (separate subgroups)
  { id: 'iron-no', category: 'finish', group: 'iron' },
  { id: 'iron-low', category: 'finish', group: 'iron' },
  { id: 'iron-mid', category: 'finish', group: 'iron' },
  { id: 'iron-high', category: 'finish', group: 'iron' },
  { id: 'dryclean-p', category: 'finish', group: 'dryclean' },
  { id: 'dryclean-no', category: 'finish', group: 'dryclean' }
];

const SYMBOL_MAP = Object.fromEntries(WASH_SYMBOLS.map(item => [item.id, item]));

// Clean, high-contrast line art primitives on a 48x48 viewBox.
function symbolPrimitives(id) {
  const ops = [];
  const line = (x1, y1, x2, y2, w = 2.4) => ops.push({ t: 'l', x1, y1, x2, y2, w });
  const path = (d, w = 2.4) => ops.push({ t: 'p', d, w });
  const rect = (x, y, w, h, rx = 2, sw = 2.4) => ops.push({ t: 'r', x, y, w, h, rx, sw });
  const circle = (cx, cy, r, fill = false, sw = 2.4) => ops.push({ t: 'c', cx, cy, r, fill, sw });
  const text = (x, y, s, size = 12) => ops.push({ t: 't', x, y, s, size });
  const cross = (x1 = 9, y1 = 10, x2 = 39, y2 = 38) => {
    line(x1, y1, x2, y2, 2.6);
    line(x2, y1, x1, y2, 2.6);
  };
  const tub = (underlines = 0) => {
    const yTop = underlines > 0 ? 13 : 16;
    const yBot = underlines > 0 ? 31 : 35;
    path(`M7 ${yTop + 2} Q12 ${yTop - 2} 17 ${yTop + 2} T27 ${yTop + 2} T37 ${yTop + 2} T41 ${yTop + 1}`, 2.1);
    path(`M7 ${yTop} L11 ${yBot} L37 ${yBot} L41 ${yTop}`, 2.4);
    if (underlines >= 1) line(13, 35.5, 35, 35.5, 2.3);
    if (underlines >= 2) line(13, 40, 35, 40, 2.3);
  };
  const iron = (dots = 0) => {
    path('M10 32 L38 32 L36 22 Q34 19 26 19 L14 19 L10 32 Z', 2.4);
    path('M18 19 L19 14 L32 14 Q35 14 35.5 21', 2.3);
    if (dots === 1) circle(24, 26.5, 2.0, true, 0);
    if (dots === 2) { circle(20.5, 26.5, 1.9, true, 0); circle(27.5, 26.5, 1.9, true, 0); }
    if (dots === 3) {
      circle(18.5, 26.5, 1.8, true, 0);
      circle(24, 26.5, 1.8, true, 0);
      circle(29.5, 26.5, 1.8, true, 0);
    }
  };
  const triangle = () => path('M24 10 L40 37 L8 37 Z', 2.4);
  const dryBox = (dots = 0, slash = false) => {
    rect(10, 10, 28, 28, 2.5, 2.4);
    circle(24, 24, 10.5, false, 2.3);
    if (dots === 1) circle(24, 24, 2.2, true, 0);
    if (dots === 2) { circle(20, 24, 2.1, true, 0); circle(28, 24, 2.1, true, 0); }
    if (slash) cross(6, 7, 42, 41);
  };

  switch (id) {
    case 'dry-no': dryBox(0, true); break;
    case 'dry-low': dryBox(1, false); break;
    case 'dry-normal': dryBox(2, false); break;
    case 'dry-any': dryBox(0, false); break;

    case 'wash-30-extra': tub(2); text(24, 28, '30', 11.2); break;
    case 'wash-30-delicate': tub(1); text(24, 28, '30', 11.2); break;
    case 'wash-30': tub(0); text(24, 31.5, '30', 12.2); break;
    case 'wash-40-delicate': tub(1); text(24, 28, '40', 11.2); break;
    case 'wash-40': tub(0); text(24, 31.5, '40', 12.2); break;
    case 'wash-60': tub(0); text(24, 31.5, '60', 12.2); break;
    case 'wash-hand':
      tub(0);
      path('M19 29 L19 18 Q19 15 21.5 15 Q23 15 23.2 18 M23.2 21 L23.2 12 Q23.2 9.5 25.5 9.5 Q27.2 9.5 27.2 12 L27.2 22 M27.2 18 Q27.2 15.5 29.5 15.5 Q31.2 15.5 31.2 18 L31.2 28 Q31.2 31.5 25 31.5 Q19 31.5 19 29', 2.0);
      break;
    case 'wash-no': tub(0); cross(6, 9, 42, 40); break;

    case 'hang-line':
      rect(10, 10, 28, 28, 2.5, 2.4);
      path('M11 11 Q24 23 37 11', 2.2);
      break;
    case 'hang-shade':
      rect(10, 10, 28, 28, 2.5, 2.4);
      path('M11 11 Q24 23 37 11', 2.2);
      line(10, 20, 20, 10, 2.1);
      line(10, 27, 27, 10, 2.1);
      break;
    case 'hang-drip':
      rect(10, 10, 28, 28, 2.5, 2.4);
      line(18, 17, 18, 31, 2.3);
      line(24, 17, 24, 31, 2.3);
      line(30, 17, 30, 31, 2.3);
      break;
    case 'hang-flat':
      rect(10, 10, 28, 28, 2.5, 2.4);
      line(16, 24, 32, 24, 2.6);
      break;
    case 'hang-flat-shade':
      rect(10, 10, 28, 28, 2.5, 2.4);
      line(16, 25, 32, 25, 2.6);
      line(10, 20, 20, 10, 2.1);
      line(10, 27, 27, 10, 2.1);
      break;
    case 'hang-no-wring':
      path('M9 21 Q15 15 24 24 Q33 33 39 27', 2.3);
      path('M9 27 Q15 33 24 24 Q33 15 39 21', 2.3);
      cross(9, 10, 39, 38);
      break;

    case 'bleach-any': triangle(); break;
    case 'bleach-non-chlorine':
      triangle();
      line(18, 37, 28.5, 18.5, 2.2);
      line(25.5, 37, 33, 24, 2.2);
      break;
    case 'bleach-no': triangle(); cross(8, 11, 40, 39); break;

    case 'iron-no': iron(0); cross(9, 10, 39, 37); break;
    case 'iron-low': iron(1); break;
    case 'iron-mid': iron(2); break;
    case 'iron-high': iron(3); break;

    case 'dryclean-p':
      circle(24, 24, 14, false, 2.4);
      text(24, 30, 'P', 16);
      break;
    case 'dryclean-no':
      circle(24, 24, 14, false, 2.4);
      cross(8, 9, 40, 39);
      break;
    default:
      rect(10, 10, 28, 28, 3, 2);
  }
  return ops;
}

function escapeXml(str) {
  return String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function symbolSvg(id, className = 'sym-svg') {
  const parts = symbolPrimitives(id).map(op => {
    if (op.t === 'l') {
      return `<line x1="${op.x1}" y1="${op.y1}" x2="${op.x2}" y2="${op.y2}" stroke="currentColor" stroke-width="${op.w}" stroke-linecap="round"/>`;
    }
    if (op.t === 'p') {
      return `<path d="${op.d}" fill="none" stroke="currentColor" stroke-width="${op.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (op.t === 'r') {
      return `<rect x="${op.x}" y="${op.y}" width="${op.w}" height="${op.h}" rx="${op.rx}" fill="none" stroke="currentColor" stroke-width="${op.sw}"/>`;
    }
    if (op.t === 'c') {
      return op.fill
        ? `<circle cx="${op.cx}" cy="${op.cy}" r="${op.r}" fill="currentColor"/>`
        : `<circle cx="${op.cx}" cy="${op.cy}" r="${op.r}" fill="none" stroke="currentColor" stroke-width="${op.sw}"/>`;
    }
    if (op.t === 't') {
      return `<text x="${op.x}" y="${op.y}" text-anchor="middle" fill="currentColor" font-size="${op.size}" font-weight="700" font-family="system-ui,-apple-system,sans-serif">${escapeXml(op.s)}</text>`;
    }
    return '';
  }).join('');
  return `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${parts}</svg>`;
}

// Parse simple SVG path commands used by symbolPrimitives (M, L, Q, T, Z) onto Canvas 2D.
function traceSvgPath(ctx, d) {
  const tokens = d.match(/[MLQTZmlqtz]|-?\d+(?:\.\d+)?/g) || [];
  let i = 0, cmd = '', cx = 0, cy = 0, lastCtrlX = 0, lastCtrlY = 0, prevCmd = '';
  const num = () => Number(tokens[i++]);
  ctx.beginPath();
  while (i < tokens.length) {
    if (/^[MLQTZmlqtz]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === 'M') {
      cx = num(); cy = num();
      ctx.moveTo(cx, cy);
      prevCmd = 'M';
      cmd = 'L';
    } else if (cmd === 'L') {
      cx = num(); cy = num();
      ctx.lineTo(cx, cy);
      prevCmd = 'L';
    } else if (cmd === 'Q') {
      const qx = num(), qy = num();
      cx = num(); cy = num();
      ctx.quadraticCurveTo(qx, qy, cx, cy);
      lastCtrlX = qx; lastCtrlY = qy;
      prevCmd = 'Q';
    } else if (cmd === 'T') {
      const qx = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cx - lastCtrlX : cx;
      const qy = prevCmd === 'Q' || prevCmd === 'T' ? 2 * cy - lastCtrlY : cy;
      cx = num(); cy = num();
      ctx.quadraticCurveTo(qx, qy, cx, cy);
      lastCtrlX = qx; lastCtrlY = qy;
      prevCmd = 'T';
    } else if (cmd === 'Z' || cmd === 'z') {
      ctx.closePath();
      prevCmd = 'Z';
    } else {
      break;
    }
  }
}

function drawSymbolOnCanvas(ctx, id, x, y, size, color) {
  const scale = size / 48;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const op of symbolPrimitives(id)) {
    if (op.t === 'l') {
      ctx.lineWidth = op.w;
      ctx.beginPath();
      ctx.moveTo(op.x1, op.y1);
      ctx.lineTo(op.x2, op.y2);
      ctx.stroke();
    } else if (op.t === 'p') {
      ctx.lineWidth = op.w;
      traceSvgPath(ctx, op.d);
      ctx.stroke();
    } else if (op.t === 'r') {
      ctx.lineWidth = op.sw;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(op.x, op.y, op.w, op.h, op.rx);
      else ctx.rect(op.x, op.y, op.w, op.h);
      ctx.stroke();
    } else if (op.t === 'c') {
      ctx.beginPath();
      ctx.arc(op.cx, op.cy, op.r, 0, Math.PI * 2);
      if (op.fill) ctx.fill();
      else { ctx.lineWidth = op.sw; ctx.stroke(); }
    } else if (op.t === 't') {
      ctx.font = `700 ${op.size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(op.s, op.x, op.y);
    }
  }
  ctx.restore();
}

function toggleSymbolSelection(selectedList, symbolId) {
  const sym = SYMBOL_MAP[symbolId];
  if (!sym) return [...selectedList];
  const current = new Set(selectedList);
  if (current.has(symbolId)) {
    current.delete(symbolId);
  } else {
    for (const id of [...current]) {
      const other = SYMBOL_MAP[id];
      if (!other) { current.delete(id); continue; }
      if (other.group === sym.group) current.delete(id);
    }
    current.add(symbolId);
  }
  // Return ordered by catalog sequence for stable display & card layout.
  return WASH_SYMBOLS.map(s => s.id).filter(id => current.has(id));
}

function evaluateCare(selectedList) {
  const set = new Set(selectedList.filter(id => SYMBOL_MAP[id]));
  const count = set.size;
  if (count === 0) {
    return {
      level: 'empty',
      headlineKey: 'verdictEmptyTitle',
      subKey: 'verdictEmptySub',
      conflict: false,
      tips: []
    };
  }

  const hasDryNo = set.has('dry-no');
  const hasDryLow = set.has('dry-low');
  const hasDryNormal = set.has('dry-normal');
  const hasDryAny = set.has('dry-any');
  const hasWashNo = set.has('wash-no');
  const hasWashHand = set.has('wash-hand');
  const hasWashDelicate = set.has('wash-30-extra') || set.has('wash-30-delicate') || set.has('wash-40-delicate');
  const hasFlat = set.has('hang-flat') || set.has('hang-flat-shade');
  const hasNoWring = set.has('hang-no-wring');
  const hasDrycleanOnly = hasWashNo && set.has('dryclean-p');

  const conflict = hasWashNo && (hasDryLow || hasDryNormal || hasDryAny);

  let level = 'caution';
  let headlineKey = 'verdictUnknownTitle';
  let subKey = 'verdictUnknownSub';

  if (conflict) {
    level = 'danger';
    headlineKey = 'verdictConflictTitle';
    subKey = 'verdictConflictSub';
  } else if (hasDryNo) {
    level = 'danger';
    headlineKey = 'verdictNoDryTitle';
    subKey = hasWashNo ? 'verdictNoDryNoWashSub' : 'verdictNoDrySub';
  } else if (hasWashNo) {
    level = 'danger';
    headlineKey = 'verdictNoWashTitle';
    subKey = hasDrycleanOnly ? 'verdictDrycleanOnlySub' : 'verdictNoWashSub';
  } else if (hasDryLow) {
    level = 'caution';
    headlineKey = 'verdictLowDryTitle';
    subKey = (hasWashHand || hasWashDelicate || hasFlat || hasNoWring) ? 'verdictLowDryCarefulSub' : 'verdictLowDrySub';
  } else if (hasDryNormal || hasDryAny) {
    if (hasWashHand || hasWashDelicate || hasFlat || hasNoWring) {
      level = 'caution';
      headlineKey = 'verdictDryCheckTitle';
      subKey = 'verdictDryCheckSub';
    } else {
      level = 'safe';
      headlineKey = hasDryAny ? 'verdictAnyDryTitle' : 'verdictNormalDryTitle';
      subKey = 'verdictSafeDrySub';
    }
  } else {
    // No drying symbol selected yet: derive practical caution from other tags.
    if (hasFlat || hasNoWring || hasWashHand || set.has('wash-30-extra')) {
      level = 'caution';
      headlineKey = 'verdictLikelyNoDryTitle';
      subKey = 'verdictLikelyNoDrySub';
    } else {
      level = 'caution';
      headlineKey = 'verdictUnknownTitle';
      subKey = 'verdictUnknownSub';
    }
  }

  // Build concise, practical plain-language action tips (ordered by importance).
  const tips = [];
  if (hasDryNo) tips.push('tipDryNo');
  else if (hasDryLow) tips.push('tipDryLow');
  else if (hasDryNormal) tips.push('tipDryNormal');
  else if (hasDryAny) tips.push('tipDryAny');
  else tips.push('tipDryMissing');

  if (hasWashNo) tips.push('tipWashNo');
  else if (hasWashHand) tips.push('tipWashHand');
  else if (set.has('wash-30-extra')) tips.push('tipWash30Extra');
  else if (set.has('wash-30-delicate')) tips.push('tipWash30Delicate');
  else if (set.has('wash-30')) tips.push('tipWash30');
  else if (set.has('wash-40-delicate')) tips.push('tipWash40Delicate');
  else if (set.has('wash-40')) tips.push('tipWash40');
  else if (set.has('wash-60')) tips.push('tipWash60');

  if (set.has('hang-flat-shade')) tips.push('tipHangFlatShade');
  else if (set.has('hang-flat')) tips.push('tipHangFlat');
  else if (set.has('hang-drip')) tips.push('tipHangDrip');
  else if (set.has('hang-shade')) tips.push('tipHangShade');
  else if (set.has('hang-line')) tips.push('tipHangLine');
  if (hasNoWring) tips.push('tipNoWring');

  if (set.has('bleach-no')) tips.push('tipBleachNo');
  else if (set.has('bleach-non-chlorine')) tips.push('tipBleachOxygen');
  else if (set.has('bleach-any')) tips.push('tipBleachAny');

  if (set.has('iron-no')) tips.push('tipIronNo');
  else if (set.has('iron-low')) tips.push('tipIronLow');
  else if (set.has('iron-mid')) tips.push('tipIronMid');
  else if (set.has('iron-high')) tips.push('tipIronHigh');

  if (set.has('dryclean-p')) tips.push('tipDrycleanP');
  else if (set.has('dryclean-no')) tips.push('tipDrycleanNo');

  return { level, headlineKey, subKey, conflict, tips };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { WASH_CATEGORIES, WASH_SYMBOLS, SYMBOL_MAP, symbolSvg, drawSymbolOnCanvas, toggleSymbolSelection, evaluateCare };
}
