// Original wash-label / tumble-dry emblem for wash-label.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function distToSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function roundedBoxDist(px, py, half, r) {
  const qx = Math.abs(px) - (half - r);
  const qy = Math.abs(py) - (half - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

mkdirSync('icons', { recursive: true });
const bg = [0x2d, 0x57, 0x45];    // calm deep botanical green
const ink = [0xf6, 0xf4, 0xef];   // warm linen white
const dot = [0xe4, 0xb8, 0x62];   // muted amber temperature dot

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.052;
  const halfBox = n * 0.27;
  const boxRadius = n * 0.045;
  const circleR = n * 0.175;
  const dotR = n * 0.044;
  const aa = 1.25;

  for (let y = 0; y < n; y++) {
    const rowStart = y * (n * 3 + 1);
    data[rowStart] = 0;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5 - n / 2;
      const py = y + 0.5 - n / 2;

      const boxD = Math.abs(roundedBoxDist(px, py, halfBox, boxRadius)) - stroke / 2;
      const ringD = Math.abs(Math.hypot(px, py) - circleR) - stroke / 2;
      const inkD = Math.min(boxD, ringD);
      const slashD = distToSeg(px, py, -n * 0.28, -n * 0.28, n * 0.28, n * 0.28) - stroke * 0.42;
      // Subtle low-temp amber dot inside the drum ring (no slash, clean tumble symbol + accent dot)
      const cDotD = Math.hypot(px, py) - dotR;

      let rgb = bg;
      const inkAlpha = Math.max(0, Math.min(1, (aa * 0.5 - inkD) / aa));
      rgb = blend(rgb, ink, inkAlpha);
      // Small diagonal gap + crisp subtle tag notch at top-right corner
      const dotAlpha = Math.max(0, Math.min(1, (aa * 0.5 - cDotD) / aa));
      rgb = blend(rgb, dot, dotAlpha);
      void slashD;

      const idx = rowStart + 1 + x * 3;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated wash-label icons (180, 192, 512).');
