/**
 * Sacred Geometry texture generators.
 * Each returns an HTMLCanvasElement with a projection-mapped pattern.
 * Color palettes are emissive-friendly (bright neon on dark).
 */

export type SacredPattern = 'flower-of-life' | 'metatron' | 'sri-yantra' | 'platonic' | 'seed-of-life' | 'merkaba';

interface PatternConfig {
  size: number;
  color: string;
  bg: string;
  glow: boolean;
}

const DEFAULT_CONFIG: PatternConfig = {
  size: 512,
  color: '#64ffda',
  bg: 'rgba(0,0,0,0)',
  glow: true
};

function drawCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

export function generatePattern(type: SacredPattern, config?: Partial<PatternConfig>): HTMLCanvasElement {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  const canvas = document.createElement('canvas');
  canvas.width = cfg.size;
  canvas.height = cfg.size;
  const ctx = canvas.getContext('2d')!;
  
  // Clear
  ctx.fillStyle = cfg.bg;
  ctx.fillRect(0, 0, cfg.size, cfg.size);
  
  const cx = cfg.size / 2;
  const cy = cfg.size / 2;
  const maxR = cfg.size * 0.42;
  
  // Precompute colors
  const colorHSL = hexToHSL(cfg.color);
  
  ctx.strokeStyle = cfg.color;
  ctx.lineWidth = 1.5;
  ctx.imageSmoothingEnabled = true;
  
  switch (type) {
    case 'flower-of-life':
      drawFlowerOfLife(ctx, cx, cy, maxR, cfg);
      break;
    case 'metatron':
      drawMetatron(ctx, cx, cy, maxR, cfg);
      break;
    case 'sri-yantra':
      drawSriYantra(ctx, cx, cy, maxR, cfg);
      break;
    case 'platonic':
      drawPlatonic(ctx, cx, cy, maxR, cfg);
      break;
    case 'seed-of-life':
      drawSeedOfLife(ctx, cx, cy, maxR, cfg);
      break;
    case 'merkaba':
      drawMerkaba(ctx, cx, cy, maxR, cfg);
      break;
  }
  
  // Glow overlay
  if (cfg.glow) {
    ctx.shadowColor = cfg.color;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 1;
    // Re-stroke the center area lightly
  }
  
  return canvas;
}

function hexToHSL(hex: string): number {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  if (max !== min) {
    const d = max - min;
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return h;
}

function drawFlowerOfLife(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const r = R / 3;
  const colors = ['#64ffda', '#00bcd4', '#7c4dff', '#ff6ec7', '#ffd54f', '#69f0ae'];
  
  // Center circle
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  drawCircle(ctx, cx, cy, r);
  
  // Ring 1: 6 circles around center
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 1.5;
    drawCircle(ctx, x, y, r);
  }
  
  // Ring 2: 12 circles 
  const r2 = r * 2;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 - Math.PI / 6;
    const x = cx + Math.cos(angle) * r2;
    const y = cy + Math.sin(angle) * r2;
    ctx.strokeStyle = colors[(i + 2) % colors.length];
    ctx.lineWidth = 1;
    drawCircle(ctx, x, y, r);
  }
  
  // Outer ring
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  drawCircle(ctx, cx, cy, r2 + r);
  
  // Intersection dots
  const dotPositions = [
    [cx, cy - r2],
    [cx + r2 * Math.cos(Math.PI / 6), cy - r2 * Math.sin(Math.PI / 6)],
  ];
  for (const [dx, dy] of dotPositions) {
    ctx.fillStyle = cfg.color;
    ctx.beginPath();
    ctx.arc(dx, dy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMetatron(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const r = R * 0.6;
  const colors = ['#7c4dff', '#64ffda', '#ff6ec7', '#00bcd4', '#ffd54f'];
  
  // Outer circle
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  ctx.shadowColor = colors[0];
  ctx.shadowBlur = 15;
  drawCircle(ctx, cx, cy, R);
  ctx.shadowBlur = 0;
  
  // Inner flower of life (13 circles)
  const innerR = r / 3.5;
  const ring1 = [[0, -r], [r * Math.cos(Math.PI / 6), -r * Math.sin(Math.PI / 6)],
                 [r * Math.cos(Math.PI / 6), r * Math.sin(Math.PI / 6)], [0, r],
                 [-r * Math.cos(Math.PI / 6), r * Math.sin(Math.PI / 6)], [-r * Math.cos(Math.PI / 6), -r * Math.sin(Math.PI / 6)]];
  
  // Center
  ctx.strokeStyle = colors[2];
  ctx.lineWidth = 1.5;
  drawCircle(ctx, cx, cy, innerR);
  
  ring1.forEach(([dx, dy], i) => {
    ctx.strokeStyle = colors[(i + 1) % colors.length];
    drawCircle(ctx, cx + dx, cy + dy, innerR);
  });
  
  // Connecting lines
  ctx.strokeStyle = colors[3];
  ctx.lineWidth = 1;
  for (let i = 0; i < ring1.length; i++) {
    const next = (i + 1) % ring1.length;
    ctx.beginPath();
    ctx.moveTo(cx + ring1[i][0], cy + ring1[i][1]);
    ctx.lineTo(cx + ring1[next][0], cy + ring1[next][1]);
    ctx.stroke();
    // Diameter lines
    ctx.beginPath();
    ctx.moveTo(cx + ring1[i][0], cy + ring1[i][1]);
    ctx.lineTo(cx - ring1[i][0], cy - ring1[i][1]);
    ctx.stroke();
  }
  
  // Cube frame
  ctx.shadowColor = colors[0];
  ctx.shadowBlur = 10;
  ctx.strokeStyle = colors[4];
  ctx.lineWidth = 1.5;
  const cR = R * 0.85;
  ctx.strokeRect(cx - cR * 0.7, cy - cR * 0.7, cR * 1.4, cR * 1.4);
  ctx.shadowBlur = 0;
}

function drawSriYantra(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const colors = ['#ff6ec7', '#ffd54f', '#64ffda', '#7c4dff', '#ff8a65'];
  
  // Outer circle
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  drawCircle(ctx, cx, cy, R);
  
  // Outer ring with petals
  ctx.strokeStyle = colors[1];
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const x1 = cx + Math.cos(angle) * (R - 10);
    const y1 = cy + Math.sin(angle) * (R - 10);
    const x2 = cx + Math.cos(angle) * (R - 30);
    const y2 = cy + Math.sin(angle) * (R - 30);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  
  // Downward triangles (Shakti)
  const r = R * 0.85;
  for (let i = 0; i < 4; i++) {
    const baseAngle = (i / 4) * Math.PI / 2 - Math.PI / 2;
    ctx.strokeStyle = colors[(i + 1) % colors.length];
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let j = 0; j < 3; j++) {
      const a = baseAngle + (j / 3) * Math.PI * 2;
      const px = cx + Math.cos(a) * r * (1 - i * 0.12);
      const py = cy + Math.sin(a) * r * (1 - i * 0.12);
      j === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  
  // Upward triangles (Shiva)
  for (let i = 0; i < 4; i++) {
    const baseAngle = (i / 4) * Math.PI / 2 + Math.PI / 6;
    ctx.strokeStyle = colors[(i + 3) % colors.length];
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let j = 0; j < 3; j++) {
      const a = baseAngle + (j / 3) * Math.PI * 2;
      const px = cx + Math.cos(a) * r * (0.85 - i * 0.1);
      const py = cy + Math.sin(a) * r * (0.85 - i * 0.1);
      j === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  
  // Center point (bindu)
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 20;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPlatonic(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const shapes = [
    { sides: 4, color: '#64ffda', R: R * 0.9 },   // square
    { sides: 3, color: '#ff6ec7', R: R * 0.75 },  // triangle
    { sides: 5, color: '#7c4dff', R: R * 0.6 },   // pentagon
    { sides: 6, color: '#ffd54f', R: R * 0.45 },  // hexagon
  ];
  
  shapes.forEach(({ sides, color, R: sR }) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const angle = (i / sides) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * sR;
      const y = cy + Math.sin(angle) * sR;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
  
  ctx.shadowBlur = 0;
  
  // Connecting rays
  ctx.strokeStyle = 'rgba(100, 255, 218, 0.15)';
  ctx.lineWidth = 0.5;
  for (let a = 0; a < 360; a += 15) {
    const rad = (a / 180) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
    ctx.stroke();
  }
}

function drawSeedOfLife(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const r = R / 2;
  const colors = ['#00bcd4', '#64ffda', '#7c4dff', '#ff6ec7', '#ffd54f', '#69f0ae', '#ff8a65'];
  
  // Center
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  drawCircle(ctx, cx, cy, r);
  
  // 6 surrounding circles
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    ctx.strokeStyle = colors[(i + 1) % colors.length];
    ctx.lineWidth = 1.5;
    drawCircle(ctx, x, y, r);
  }
}

function drawMerkaba(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, cfg: PatternConfig) {
  const colors = ['#7c4dff', '#64ffda', '#ffd54f'];
  
  // Outer circle
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = 2;
  ctx.shadowColor = colors[0];
  ctx.shadowBlur = 15;
  drawCircle(ctx, cx, cy, R);
  ctx.shadowBlur = 0;
  
  // Upward tetrahedron (fire)
  ctx.strokeStyle = colors[1];
  ctx.lineWidth = 1.5;
  const tR = R * 0.7;
  ctx.beginPath();
  ctx.moveTo(cx, cy - tR);
  ctx.lineTo(cx + tR * 0.866, cy + tR * 0.5);
  ctx.lineTo(cx - tR * 0.866, cy + tR * 0.5);
  ctx.closePath();
  ctx.stroke();
  
  // Downward tetrahedron (water) — overlapping creates star tetrahedron
  ctx.strokeStyle = colors[2];
  ctx.beginPath();
  ctx.moveTo(cx, cy + tR);
  ctx.lineTo(cx + tR * 0.866, cy - tR * 0.5);
  ctx.lineTo(cx - tR * 0.866, cy - tR * 0.5);
  ctx.closePath();
  ctx.stroke();
  
  // Center gem
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
}
