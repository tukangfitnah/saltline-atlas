// Oblique top-down renderer: extruded houses with lit windows, named
// landmarks on the horizon of every street, a courier you can read at a
// glance, and weather that changes the light over the whole atlas.

import { WORLD, AVENUES, STREETS, ROAD_HALF, DISTRICTS, LANDMARKS, COUNTERS } from './world-data.js';
import { riverCenterX, coastX } from './world-gen.js';

export const view = { camX: 1280, camY: 1460, zoom: 1, w: 1280, h: 720 };
export const SQUASH = 0.84;

export function project(x, y, lift = 0) {
  return {
    x: (x - view.camX) * view.zoom + view.w / 2,
    y: (y - view.camY) * view.zoom * SQUASH + view.h / 2 - lift * view.zoom,
  };
}
function visible(x, y, pad = 160) {
  const p = project(x, y);
  return p.x > -pad && p.x < view.w + pad && p.y > -pad - 160 && p.y < view.h + pad;
}
function rect(ctx, x, y, w, h, fill) {
  const a = project(x, y), b = project(x + w, y + h);
  ctx.fillStyle = fill;
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
}
function shadow(ctx, x, y, rx, ry) {
  const p = project(x, y);
  ctx.fillStyle = 'rgba(24,38,30,0.28)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * view.zoom, ry * view.zoom, 0, 0, 6.29); ctx.fill();
}
function label(ctx, x, y, text, lift = 0, bg = 'rgba(16,34,43,0.78)', fg = '#f4ead5') {
  const p = project(x, y, lift);
  ctx.font = `600 ${Math.max(11, 13 * view.zoom)}px Georgia, serif`;
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 12, w, 24, 12); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, p.x, p.y + 1);
}

function drawGround(ctx, state) {
  ctx.fillStyle = '#5d8a6d';
  ctx.fillRect(0, 0, view.w, view.h);
  for (const d of DISTRICTS) rect(ctx, d.x, d.y, d.w, d.h, d.ground);
  // Mown stripes and plaza paving give each district a readable grain.
  ctx.save();
  ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff';
  for (let x = 0; x < WORLD.w; x += 120) {
    const a = project(x, 0), b = project(x + 60, WORLD.h);
    if (b.x > 0 && a.x < view.w) ctx.fillRect(a.x, 0, b.x - a.x, view.h);
  }
  ctx.restore();
  for (const f of state.city.fields) {
    if (!visible(f.x, f.y, 220)) continue;
    rect(ctx, f.x, f.y, f.w, f.h, f.kind === 'sunflower' ? '#d9b93e' : '#8aa84f');
    const p = project(f.x, f.y);
    ctx.fillStyle = f.kind === 'sunflower' ? '#f2d24b' : '#a8c46a';
    for (let i = 0; i < 26; i++) {
      const fx = p.x + ((i * 37) % Math.max(10, f.w * view.zoom));
      const fy = p.y + ((i * 23) % Math.max(10, f.h * view.zoom * SQUASH));
      ctx.beginPath(); ctx.arc(fx, fy, 3.2 * view.zoom, 0, 6.29); ctx.fill();
    }
  }
  rect(ctx, 1080, 1320, 400, 280, '#e3d0a8'); // depot plaza
  rect(ctx, 1960, 1340, 340, 260, '#d8c9a8'); // ferris plaza
  rect(ctx, 1080, 640, 400, 240, '#dfcfae');  // clock square
}

function drawWater(ctx, state) {
  const t = state.time;
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath();
  let started = false;
  for (let y = 0; y <= WORLD.h; y += 60) {
    const p = project(coastX(y), y);
    if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
  }
  const br = project(WORLD.w + 400, WORLD.h), tr = project(WORLD.w + 400, 0);
  ctx.lineTo(br.x, br.y); ctx.lineTo(tr.x, tr.y); ctx.closePath(); ctx.fill();
  // River with two bridges where streets cross it.
  ctx.strokeStyle = '#4a8ab0'; ctx.lineCap = 'round';
  ctx.lineWidth = 88 * view.zoom;
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 50) {
    const p = project(riverCenterX(y), y);
    if (y === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  // Moving sparkle so water reads as water even in a still screenshot.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const y = (i * 173 + t * 26) % WORLD.h;
    const x = i % 3 === 0 ? riverCenterX(y) + ((i * 29) % 50) - 25 : coastX(y) + 30 + ((i * 41) % 150);
    if (!visible(x, y, 60)) continue;
    const p = project(x, y);
    ctx.beginPath(); ctx.moveTo(p.x - 12 * view.zoom, p.y); ctx.lineTo(p.x + 12 * view.zoom, p.y); ctx.stroke();
  }
  for (const sy of [600, 1280]) {
    rect(ctx, riverCenterX(sy) - 90, sy - ROAD_HALF, 180, ROAD_HALF * 2, '#9a8a76');
    rect(ctx, riverCenterX(sy) - 90, sy - ROAD_HALF, 180, 7, '#c8553d');
    rect(ctx, riverCenterX(sy) - 90, sy + ROAD_HALF - 7, 180, 7, '#c8553d');
  }
  // Sandy shore line.
  ctx.strokeStyle = '#ecd9a8'; ctx.lineWidth = 16 * view.zoom;
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 60) {
    const p = project(coastX(y) - 8, y);
    if (y === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
}

function drawRoads(ctx) {
  for (const ax of AVENUES) {
    rect(ctx, ax - ROAD_HALF - 9, 0, (ROAD_HALF + 9) * 2, WORLD.h, '#d8c9a8');
    rect(ctx, ax - ROAD_HALF, 0, ROAD_HALF * 2, WORLD.h, '#5d6066');
  }
  for (const sy of STREETS) {
    rect(ctx, 0, sy - ROAD_HALF - 9, WORLD.w, (ROAD_HALF + 9) * 2, '#d8c9a8');
    rect(ctx, 0, sy - ROAD_HALF, WORLD.w, ROAD_HALF * 2, '#5d6066');
  }
  ctx.fillStyle = '#f4ead5';
  for (const ax of AVENUES) {
    for (let y = 30; y < WORLD.h; y += 64) {
      if (visible(ax, y, 40)) rect(ctx, ax - 2.5, y, 5, 30, '#f4ead5');
    }
  }
  for (const sy of STREETS) {
    for (let x = 30; x < WORLD.w - 160; x += 64) {
      if (visible(x, sy, 40)) rect(ctx, x, sy - 2.5, 30, 5, '#f4ead5');
    }
  }
  // Crosswalks at every crossing.
  ctx.globalAlpha = 0.75;
  for (const ax of AVENUES) for (const sy of STREETS) {
    if (!visible(ax, sy, 90)) continue;
    for (let i = -2; i <= 2; i++) {
      rect(ctx, ax + i * 13 - 4, sy - ROAD_HALF - 16, 8, 12, '#ffffff');
      rect(ctx, ax + i * 13 - 4, sy + ROAD_HALF + 4, 8, 12, '#ffffff');
    }
  }
  ctx.globalAlpha = 1;
}

export function drawRouteRibbon(ctx, state) {
  const route = state.route;
  if (!route || route.points.length < 2) return;
  const pulse = 0.75 + Math.sin(state.time * 4) * 0.25;
  for (const [width, style] of [[13, 'rgba(16,34,43,0.35)'], [8, `rgba(255,183,71,${pulse})`]]) {
    ctx.strokeStyle = style; ctx.lineWidth = width * view.zoom;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash(width === 8 ? [16 * view.zoom, 11 * view.zoom] : []);
    ctx.lineDashOffset = -state.time * 46 * view.zoom;
    ctx.beginPath();
    route.points.forEach((pt, i) => {
      const p = project(pt.x, pt.y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const target = route.points[route.points.length - 1];
  const p = project(target.x, target.y);
  const bob = Math.sin(state.time * 3.2) * 6;
  ctx.fillStyle = '#c8553d';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 34 * view.zoom + bob);
  ctx.lineTo(p.x - 13 * view.zoom, p.y - 62 * view.zoom + bob);
  ctx.lineTo(p.x + 13 * view.zoom, p.y - 62 * view.zoom + bob);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y - 68 * view.zoom + bob, 15 * view.zoom, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.arc(p.x, p.y - 68 * view.zoom + bob, 6.5 * view.zoom, 0, 6.29); ctx.fill();
}

function drawBuilding(ctx, b, state) {
  const z = view.zoom;
  shadow(ctx, b.x + b.w / 2 + 8, b.y + b.h, b.w * 0.55, 12);
  const bl = project(b.x, b.y + b.h), br = project(b.x + b.w, b.y + b.h);
  const tl = project(b.x, b.y + b.h, b.tall), tr = project(b.x + b.w, b.y + b.h, b.tall);
  const back = project(b.x, b.y, b.tall), backR = project(b.x + b.w, b.y, b.tall);
  // South wall with windows that light up as the sky darkens.
  ctx.fillStyle = b.wall;
  ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(tl.x, tl.y); ctx.closePath(); ctx.fill();
  const cols = Math.max(2, Math.floor(b.w / 24)), rows = Math.max(1, Math.floor(b.tall / 30));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const wx = bl.x + ((i + 0.5) / cols) * (br.x - bl.x);
      const wy = bl.y - ((j + 0.62) / (rows + 0.4)) * b.tall * z;
      const lit = ((b.litSeed + i * 13 + j * 29) % 10) < 3 + state.darkness * 6;
      ctx.fillStyle = lit ? '#ffd97a' : 'rgba(61,90,110,0.75)';
      ctx.fillRect(wx - 5 * z, wy - 7 * z, 10 * z, 13 * z);
    }
  }
  // Roof slab with a ridge, so rooftops read from above.
  ctx.fillStyle = b.roof;
  ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(backR.x, backR.y); ctx.lineTo(back.x, back.y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo((tl.x + back.x) / 2, (tl.y + back.y) / 2);
  ctx.lineTo((tr.x + backR.x) / 2, (tr.y + backR.y) / 2);
  ctx.stroke();
  if (b.awning) {
    ctx.fillStyle = b.awning;
    ctx.beginPath();
    ctx.moveTo(bl.x - 3 * z, bl.y - 16 * z); ctx.lineTo(br.x + 3 * z, br.y - 16 * z);
    ctx.lineTo(br.x + 8 * z, bl.y - 2 * z); ctx.lineTo(bl.x - 8 * z, bl.y - 2 * z);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i++) {
      const ax = bl.x + ((i + 0.5) / 5) * (br.x - bl.x);
      ctx.fillRect(ax - 3 * z, bl.y - 15 * z, 6 * z, 12 * z);
    }
  }
}

function drawTree(ctx, t, state) {
  const z = view.zoom;
  shadow(ctx, t.x + 5, t.y + 4, t.r * 0.9, t.r * 0.34);
  const p = project(t.x, t.y);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(p.x - 3 * z, p.y - 16 * z, 6 * z, 16 * z);
  if (t.pine) {
    ctx.fillStyle = '#2f6d4a';
    for (let i = 0; i < 3; i++) {
      const w = (t.r - i * 5) * z, top = p.y - (34 + i * 20) * z;
      ctx.beginPath(); ctx.moveTo(p.x, top); ctx.lineTo(p.x - w, top + 30 * z); ctx.lineTo(p.x + w, top + 30 * z); ctx.closePath(); ctx.fill();
    }
  } else {
    const sway = Math.sin(state.time * 1.4 + t.x * 0.05) * 1.6 * z;
    ctx.fillStyle = t.hue < 0.22 ? '#d98a4a' : t.hue < 0.4 ? '#c9a83e' : '#4e8a4a';
    for (const [ox, oy, r] of [[0, -34, 1], [-0.62, -24, 0.72], [0.62, -24, 0.72], [0, -48, 0.78]]) {
      ctx.beginPath(); ctx.arc(p.x + ox * t.r * z + sway, p.y + oy * z, r * t.r * z, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(p.x - t.r * 0.3 * z + sway, p.y - 44 * z, t.r * 0.42 * z, 0, 6.29); ctx.fill();
  }
}

function drawStall(ctx, s) {
  const z = view.zoom, p = project(s.x, s.y);
  shadow(ctx, s.x + 4, s.y + 10, 30, 9);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(p.x - 24 * z, p.y - 18 * z, 48 * z, 20 * z);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = ['#e8553d', '#f2b84b', '#7fb069', '#c84d7a', '#e09f3e', '#9a5db0'][(i + ((s.seed * 7) | 0)) % 6];
    ctx.beginPath(); ctx.arc(p.x - 18 * z + i * 7.4 * z, p.y - 20 * z, 4.6 * z, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = s.color;
  ctx.beginPath();
  ctx.moveTo(p.x - 30 * z, p.y - 26 * z); ctx.lineTo(p.x + 30 * z, p.y - 26 * z);
  ctx.lineTo(p.x + 24 * z, p.y - 44 * z); ctx.lineTo(p.x - 24 * z, p.y - 44 * z);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 4; i++) ctx.fillRect(p.x - 24 * z + i * 13 * z, p.y - 43 * z, 6 * z, 16 * z);
}

export function drawPerson(ctx, x, y, opts) {
  const { coat, skin, phase, moving, facing = 1, parcel = false, cap = null, scale = 1 } = opts;
  const z = view.zoom * scale, p = project(x, y);
  shadow(ctx, x + 3, y + 3, 13 * scale, 5 * scale);
  const swing = moving ? Math.sin(phase) * 9 * z : 0;
  const bob = moving ? Math.abs(Math.sin(phase)) * 3 * z : Math.sin(phase * 0.4) * 0.8 * z;
  ctx.strokeStyle = '#33404d'; ctx.lineWidth = 6.5 * z; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 22 * z - bob); ctx.lineTo(p.x + swing, p.y - 1 * z); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 22 * z - bob); ctx.lineTo(p.x - swing, p.y - 1 * z); ctx.stroke();
  // Coat body.
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.roundRect(p.x - 10 * z, p.y - 46 * z - bob, 20 * z, 27 * z, 8 * z); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(p.x - 10 * z, p.y - 30 * z - bob, 20 * z, 3.4 * z);
  // Arms.
  ctx.strokeStyle = coat; ctx.lineWidth = 6 * z;
  ctx.beginPath(); ctx.moveTo(p.x - 9 * z, p.y - 42 * z - bob); ctx.lineTo(p.x - 14 * z - swing * 0.7, p.y - 24 * z - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 9 * z, p.y - 42 * z - bob); ctx.lineTo(p.x + 14 * z + swing * 0.7, p.y - 24 * z - bob); ctx.stroke();
  if (parcel) {
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(p.x - 13 * z, p.y - 58 * z - bob, 26 * z, 17 * z);
    ctx.strokeStyle = '#8a5d2e'; ctx.lineWidth = 2 * z;
    ctx.strokeRect(p.x - 13 * z, p.y - 58 * z - bob, 26 * z, 17 * z);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 58 * z - bob); ctx.lineTo(p.x, p.y - 41 * z - bob); ctx.stroke();
  }
  // Head, hair or courier cap.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(p.x, p.y - 56 * z - bob, 10.5 * z, 0, 6.29); ctx.fill();
  if (cap) {
    ctx.fillStyle = cap;
    ctx.beginPath(); ctx.arc(p.x, p.y - 59 * z - bob, 11 * z, Math.PI, 0); ctx.fill();
    ctx.fillRect(p.x + (facing > 0 ? 2 : -16) * z, p.y - 60 * z - bob, 14 * z, 4 * z);
  } else {
    ctx.fillStyle = '#4a3220';
    ctx.beginPath(); ctx.arc(p.x, p.y - 60 * z - bob, 10.5 * z, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }
  ctx.fillStyle = '#26313b';
  ctx.beginPath(); ctx.arc(p.x + facing * 4.4 * z, p.y - 55 * z - bob, 1.7 * z, 0, 6.29); ctx.fill();
}

export function drawVehicle(ctx, v, state, isPlayer) {
  const z = view.zoom, p = project(v.x, v.y);
  const ang = Math.atan2(Math.sin(v.angle) * SQUASH, Math.cos(v.angle));
  const len = (v.id === 'pickup' ? 74 : v.id === 'scooter' ? 46 : 42) * z;
  const wid = (v.id === 'pickup' ? 36 : 20) * z;
  shadow(ctx, v.x + 6, v.y + 8, len / z * 0.52, wid / z * 0.6);
  ctx.save();
  ctx.translate(p.x, p.y - 8 * z);
  ctx.rotate(ang);
  if (v.id === 'bicycle') {
    ctx.strokeStyle = '#26313b'; ctx.lineWidth = 4.4 * z;
    for (const wx of [-len / 2, len / 2]) {
      ctx.beginPath(); ctx.arc(wx, 0, 11 * z, 0, 6.29); ctx.stroke();
    }
    ctx.strokeStyle = v.color; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(-4 * z, -13 * z); ctx.lineTo(len / 2 - 4 * z, -11 * z); ctx.lineTo(len / 2, 0);
    ctx.moveTo(-4 * z, -13 * z); ctx.lineTo(2 * z, 0); ctx.lineTo(len / 2 - 4 * z, -11 * z); ctx.stroke();
    ctx.fillStyle = '#c98a4b';
    ctx.fillRect(len / 2 - 2 * z, -20 * z, 17 * z, 13 * z);
  } else {
    ctx.fillStyle = '#1d262e';
    for (const [wx, wy] of [[-len * 0.34, -wid / 2], [len * 0.34, -wid / 2], [-len * 0.34, wid / 2], [len * 0.34, wid / 2]]) {
      ctx.beginPath(); ctx.roundRect(wx - 9 * z, wy - 5 * z, 18 * z, 10 * z, 4 * z); ctx.fill();
    }
    ctx.fillStyle = v.color;
    ctx.beginPath(); ctx.roundRect(-len / 2, -wid / 2, len, wid, 12 * z); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.roundRect(-len / 2 + 4 * z, -wid / 2 + 3 * z, len - 8 * z, wid * 0.3, 8 * z); ctx.fill();
    if (v.id === 'pickup') {
      ctx.fillStyle = '#bfe0ea';
      ctx.beginPath(); ctx.roundRect(-len * 0.06, -wid * 0.38, len * 0.3, wid * 0.76, 7 * z); ctx.fill();
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(-len * 0.46, -wid * 0.38, len * 0.32, wid * 0.76);
      ctx.fillStyle = '#c98a4b';
      ctx.fillRect(-len * 0.42, -wid * 0.26, 20 * z, 16 * z);
      ctx.fillRect(-len * 0.42, wid * 0.02, 20 * z, 16 * z);
    } else {
      ctx.fillStyle = '#33404d';
      ctx.beginPath(); ctx.roundRect(-len * 0.24, -wid * 0.34, len * 0.42, wid * 0.68, 8 * z); ctx.fill();
      ctx.fillStyle = '#c98a4b';
      ctx.fillRect(-len * 0.5, -wid * 0.4, 16 * z, 15 * z);
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(len / 2 - 3 * z, -wid * 0.3, 4.4 * z, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(len / 2 - 3 * z, wid * 0.3, 4.4 * z, 0, 6.29); ctx.fill();
  }
  ctx.restore();
  if (isPlayer && state.darkness > 0.25 && v.id !== 'bicycle') {
    const tip = project(v.x + Math.cos(v.angle) * 190, v.y + Math.sin(v.angle) * 190);
    const grad = ctx.createRadialGradient(p.x, p.y, 10, tip.x, tip.y, 210 * z);
    grad.addColorStop(0, 'rgba(255,233,168,0.34)');
    grad.addColorStop(1, 'rgba(255,233,168,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(tip.x - Math.sin(ang) * 66 * z, tip.y + Math.cos(ang) * 66 * z);
    ctx.lineTo(tip.x + Math.sin(ang) * 66 * z, tip.y - Math.cos(ang) * 66 * z);
    ctx.closePath(); ctx.fill();
  }
}

function drawLandmark(ctx, l, state) {
  const z = view.zoom, p = project(l.x, l.y), t = state.time;
  shadow(ctx, l.x + 10, l.y + 8, 52, 15);
  ctx.lineCap = 'round';
  switch (l.kind) {
    case 'lighthouse': {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 ? '#c8553d' : '#f4ead5';
        const w = (30 - i * 3.4) * z, y0 = p.y - i * 34 * z;
        ctx.fillRect(p.x - w / 2, y0 - 34 * z, w, 34 * z);
      }
      ctx.fillStyle = '#33404d';
      ctx.beginPath(); ctx.moveTo(p.x - 20 * z, p.y - 170 * z); ctx.lineTo(p.x, p.y - 196 * z); ctx.lineTo(p.x + 20 * z, p.y - 170 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(p.x, p.y - 162 * z, 11 * z, 0, 6.29); ctx.fill();
      if (state.darkness > 0.18) {
        const a = t * 0.55;
        const grad = ctx.createRadialGradient(p.x, p.y - 162 * z, 8, p.x + Math.cos(a) * 420 * z, p.y - 162 * z + Math.sin(a) * 130 * z, 430 * z);
        grad.addColorStop(0, 'rgba(255,233,168,0.5)'); grad.addColorStop(1, 'rgba(255,233,168,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 162 * z);
        ctx.lineTo(p.x + Math.cos(a - 0.14) * 430 * z, p.y - 162 * z + Math.sin(a - 0.14) * 150 * z);
        ctx.lineTo(p.x + Math.cos(a + 0.14) * 430 * z, p.y - 162 * z + Math.sin(a + 0.14) * 150 * z);
        ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'clocktower': {
      ctx.fillStyle = '#e6d3ae'; ctx.fillRect(p.x - 24 * z, p.y - 168 * z, 48 * z, 168 * z);
      ctx.fillStyle = '#8a5d4f';
      for (let i = 0; i < 6; i++) ctx.fillRect(p.x - 24 * z, p.y - (i * 28 + 26) * z, 48 * z, 4 * z);
      ctx.fillStyle = '#3d6ea6';
      ctx.beginPath(); ctx.moveTo(p.x - 32 * z, p.y - 168 * z); ctx.lineTo(p.x, p.y - 214 * z); ctx.lineTo(p.x + 32 * z, p.y - 168 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.arc(p.x, p.y - 142 * z, 21 * z, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#33404d'; ctx.lineWidth = 3 * z;
      const mins = state.clockMinutes;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 142 * z);
      ctx.lineTo(p.x + Math.sin(mins / 60 * 6.28) * 15 * z, p.y - 142 * z - Math.cos(mins / 60 * 6.28) * 15 * z); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 142 * z);
      ctx.lineTo(p.x + Math.sin(mins / 720 * 6.28) * 10 * z, p.y - 142 * z - Math.cos(mins / 720 * 6.28) * 10 * z); ctx.stroke();
      break;
    }
    case 'ferris': {
      const cy = p.y - 128 * z, r = 104 * z, rot = t * 0.16;
      ctx.strokeStyle = '#5d4a7a'; ctx.lineWidth = 7 * z;
      ctx.beginPath(); ctx.moveTo(p.x - 52 * z, p.y); ctx.lineTo(p.x, cy); ctx.lineTo(p.x + 52 * z, p.y); ctx.stroke();
      ctx.strokeStyle = '#e8e3f5'; ctx.lineWidth = 5 * z;
      ctx.beginPath(); ctx.arc(p.x, cy, r, 0, 6.29); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, cy, r * 0.62, 0, 6.29); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = rot + i * Math.PI / 6;
        const gx = p.x + Math.cos(a) * r, gy = cy + Math.sin(a) * r;
        ctx.strokeStyle = 'rgba(232,227,245,0.8)'; ctx.lineWidth = 2.4 * z;
        ctx.beginPath(); ctx.moveTo(p.x, cy); ctx.lineTo(gx, gy); ctx.stroke();
        ctx.fillStyle = ['#c84d7a', '#e09f3e', '#3d8a6d', '#3d6ea6'][i % 4];
        ctx.beginPath(); ctx.roundRect(gx - 13 * z, gy - 2 * z, 26 * z, 20 * z, 6 * z); ctx.fill();
        ctx.fillStyle = '#fff7e0'; ctx.fillRect(gx - 8 * z, gy + 2 * z, 16 * z, 8 * z);
      }
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(p.x, cy, 12 * z, 0, 6.29); ctx.fill();
      break;
    }
    case 'dome': {
      ctx.fillStyle = '#efe0c0'; ctx.fillRect(p.x - 62 * z, p.y - 74 * z, 124 * z, 74 * z);
      ctx.fillStyle = '#3d8a8a';
      ctx.beginPath(); ctx.arc(p.x, p.y - 74 * z, 52 * z, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#2f6d6d';
      ctx.beginPath(); ctx.arc(p.x, p.y - 74 * z, 34 * z, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8c95b'; ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 126 * z); ctx.lineTo(p.x, p.y - 152 * z); ctx.stroke();
      ctx.beginPath(); ctx.arc(p.x, p.y - 158 * z, 7 * z, 0, 6.29); ctx.stroke();
      ctx.fillStyle = '#ffd97a';
      for (let i = -2; i <= 2; i++) ctx.fillRect(p.x + i * 24 * z - 6 * z, p.y - 52 * z, 12 * z, 30 * z);
      break;
    }
    case 'windmill': {
      ctx.fillStyle = '#f0e2c4';
      ctx.beginPath(); ctx.moveTo(p.x - 30 * z, p.y); ctx.lineTo(p.x - 17 * z, p.y - 118 * z);
      ctx.lineTo(p.x + 17 * z, p.y - 118 * z); ctx.lineTo(p.x + 30 * z, p.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(p.x - 22 * z, p.y - 118 * z); ctx.lineTo(p.x, p.y - 146 * z); ctx.lineTo(p.x + 22 * z, p.y - 118 * z); ctx.closePath(); ctx.fill();
      const rot = t * 0.7;
      ctx.strokeStyle = '#f4ead5'; ctx.lineWidth = 7 * z;
      for (let i = 0; i < 4; i++) {
        const a = rot + i * Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 112 * z);
        ctx.lineTo(p.x + Math.cos(a) * 66 * z, p.y - 112 * z + Math.sin(a) * 66 * z); ctx.stroke();
      }
      ctx.fillStyle = '#8a5d2e'; ctx.beginPath(); ctx.arc(p.x, p.y - 112 * z, 8 * z, 0, 6.29); ctx.fill();
      break;
    }
    case 'observatory': {
      ctx.fillStyle = '#dfe6ee'; ctx.fillRect(p.x - 52 * z, p.y - 58 * z, 104 * z, 58 * z);
      ctx.fillStyle = '#8aa4bd';
      ctx.beginPath(); ctx.arc(p.x, p.y - 58 * z, 50 * z, Math.PI, 0); ctx.fill();
      ctx.save(); ctx.translate(p.x + 18 * z, p.y - 96 * z); ctx.rotate(-0.62);
      ctx.fillStyle = '#33404d'; ctx.fillRect(-9 * z, -58 * z, 18 * z, 66 * z);
      ctx.fillStyle = '#bfe0ea'; ctx.fillRect(-9 * z, -58 * z, 18 * z, 10 * z);
      ctx.restore();
      break;
    }
    case 'keep': {
      ctx.fillStyle = '#9a938a'; ctx.fillRect(p.x - 56 * z, p.y - 104 * z, 112 * z, 104 * z);
      for (const ox of [-56, 34]) {
        ctx.fillStyle = '#8a8378'; ctx.fillRect(p.x + ox * z, p.y - 138 * z, 24 * z, 138 * z);
        ctx.fillStyle = '#a63d40';
        ctx.beginPath(); ctx.moveTo(p.x + (ox - 4) * z, p.y - 138 * z); ctx.lineTo(p.x + (ox + 12) * z, p.y - 168 * z);
        ctx.lineTo(p.x + (ox + 28) * z, p.y - 138 * z); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#c8553d';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 150 * z); ctx.lineTo(p.x + 34 * z, p.y - 140 * z); ctx.lineTo(p.x, p.y - 130 * z); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5d5548'; ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 104 * z); ctx.lineTo(p.x, p.y - 152 * z); ctx.stroke();
      ctx.fillStyle = '#ffd97a';
      for (let i = 0; i < 4; i++) ctx.fillRect(p.x - 40 * z + i * 24 * z, p.y - 76 * z, 11 * z, 18 * z);
      break;
    }
    case 'station': case 'library': case 'depot': {
      const wide = l.kind === 'station' ? 150 : 126;
      ctx.fillStyle = l.kind === 'depot' ? '#e8b98a' : '#efe0c0';
      ctx.fillRect(p.x - wide / 2 * z, p.y - 66 * z, wide * z, 66 * z);
      ctx.fillStyle = l.kind === 'depot' ? '#c8553d' : '#5d7a8a';
      ctx.beginPath(); ctx.moveTo(p.x - (wide / 2 + 12) * z, p.y - 66 * z); ctx.lineTo(p.x, p.y - 104 * z);
      ctx.lineTo(p.x + (wide / 2 + 12) * z, p.y - 66 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e0';
      ctx.beginPath(); ctx.roundRect(p.x - 52 * z, p.y - 58 * z, 104 * z, 22 * z, 5 * z); ctx.fill();
      ctx.fillStyle = '#33404d'; ctx.font = `700 ${15 * z}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(l.kind === 'depot' ? 'COURIER DEPOT' : l.kind === 'station' ? 'SALTLINE STATION' : 'ATLAS LIBRARY', p.x, p.y - 46 * z);
      ctx.fillStyle = '#ffd97a';
      for (let i = -2; i <= 2; i++) ctx.fillRect(p.x + i * 26 * z - 7 * z, p.y - 28 * z, 14 * z, 22 * z);
      break;
    }
    case 'glasshouse': {
      ctx.fillStyle = 'rgba(150,220,200,0.55)';
      ctx.beginPath(); ctx.arc(p.x, p.y - 6 * z, 74 * z, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#e8f5ee'; ctx.lineWidth = 3 * z;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.arc(p.x, p.y - 6 * z, Math.abs(i) * 20 * z + 12 * z, Math.PI, 0); ctx.stroke();
      }
      ctx.fillStyle = '#2f7d4a';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath(); ctx.arc(p.x - 56 * z + i * 14 * z, p.y - 12 * z, 11 * z, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'shrine': {
      ctx.fillStyle = '#b04d4d';
      ctx.fillRect(p.x - 58 * z, p.y - 104 * z, 14 * z, 104 * z);
      ctx.fillRect(p.x + 44 * z, p.y - 104 * z, 14 * z, 104 * z);
      ctx.fillRect(p.x - 76 * z, p.y - 122 * z, 152 * z, 16 * z);
      ctx.fillRect(p.x - 62 * z, p.y - 92 * z, 124 * z, 11 * z);
      ctx.strokeStyle = '#e8c95b'; ctx.lineWidth = 3 * z;
      for (let i = 0; i < 5; i++) {
        const bx = p.x - 44 * z + i * 22 * z;
        ctx.beginPath(); ctx.moveTo(bx, p.y - 81 * z); ctx.lineTo(bx, p.y - 58 * z); ctx.stroke();
        ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(bx, p.y - 52 * z, 6 * z, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'watertower': {
      ctx.strokeStyle = '#6d7a86'; ctx.lineWidth = 7 * z;
      for (const ox of [-34, 34]) {
        ctx.beginPath(); ctx.moveTo(p.x + ox * z, p.y); ctx.lineTo(p.x + ox * 0.55 * z, p.y - 104 * z); ctx.stroke();
      }
      ctx.fillStyle = '#7a9ab0';
      ctx.beginPath(); ctx.roundRect(p.x - 48 * z, p.y - 152 * z, 96 * z, 54 * z, 16 * z); ctx.fill();
      ctx.fillStyle = '#5d7a8a';
      ctx.beginPath(); ctx.moveTo(p.x - 52 * z, p.y - 152 * z); ctx.lineTo(p.x, p.y - 182 * z); ctx.lineTo(p.x + 52 * z, p.y - 152 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff7e0'; ctx.font = `700 ${17 * z}px Georgia, serif`;
      ctx.textAlign = 'center'; ctx.fillText('SALTLINE', p.x, p.y - 122 * z);
      break;
    }
    case 'crane': {
      for (const ox of [-70, 60]) {
        ctx.strokeStyle = '#c96f2e'; ctx.lineWidth = 8 * z;
        ctx.beginPath(); ctx.moveTo(p.x + ox * z, p.y); ctx.lineTo(p.x + ox * z, p.y - 150 * z);
        ctx.lineTo(p.x + (ox + 96) * z, p.y - 150 * z); ctx.stroke();
        ctx.lineWidth = 3 * z;
        const drop = 62 + Math.sin(t * 0.6 + ox) * 16;
        ctx.beginPath(); ctx.moveTo(p.x + (ox + 82) * z, p.y - 150 * z);
        ctx.lineTo(p.x + (ox + 82) * z, p.y - (150 - drop) * z); ctx.stroke();
        ctx.fillStyle = ox < 0 ? '#3d6ea6' : '#c8553d';
        ctx.fillRect(p.x + (ox + 56) * z, p.y - (150 - drop) * z, 52 * z, 24 * z);
      }
      break;
    }
    case 'pier': {
      ctx.fillStyle = '#8a6238';
      ctx.fillRect(p.x - 20 * z, p.y - 14 * z, 190 * z, 26 * z);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#6d4a2a'; ctx.fillRect(p.x + i * 34 * z, p.y + 10 * z, 7 * z, 26 * z);
        ctx.fillStyle = '#ffd97a';
        ctx.beginPath(); ctx.arc(p.x + 12 * z + i * 34 * z, p.y - 34 * z, 6 * z, 0, 6.29); ctx.fill();
        ctx.strokeStyle = '#33404d'; ctx.lineWidth = 3 * z;
        ctx.beginPath(); ctx.moveTo(p.x + 12 * z + i * 34 * z, p.y - 28 * z); ctx.lineTo(p.x + 12 * z + i * 34 * z, p.y - 12 * z); ctx.stroke();
      }
      break;
    }
    case 'arch': {
      ctx.fillStyle = '#c98a5b';
      ctx.beginPath();
      ctx.moveTo(p.x - 84 * z, p.y); ctx.lineTo(p.x - 52 * z, p.y - 108 * z);
      ctx.quadraticCurveTo(p.x, p.y - 148 * z, p.x + 52 * z, p.y - 108 * z);
      ctx.lineTo(p.x + 84 * z, p.y); ctx.lineTo(p.x + 40 * z, p.y);
      ctx.quadraticCurveTo(p.x, p.y - 84 * z, p.x - 40 * z, p.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.ellipse(p.x - 30 * z, p.y - 112 * z, 34 * z, 12 * z, -0.4, 0, 6.29); ctx.fill();
      break;
    }
    case 'solar': {
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < 5; i++) {
          const px = p.x - 92 * z + i * 46 * z, py = p.y - r * 30 * z;
          ctx.fillStyle = '#2e5d8a';
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 38 * z, py - 8 * z);
          ctx.lineTo(px + 38 * z, py - 30 * z); ctx.lineTo(px, py - 22 * z); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(180,220,255,0.75)'; ctx.lineWidth = 1.6 * z;
          ctx.beginPath(); ctx.moveTo(px + 12 * z, py - 3 * z); ctx.lineTo(px + 12 * z, py - 25 * z); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(px + 25 * z, py - 5 * z); ctx.lineTo(px + 25 * z, py - 28 * z); ctx.stroke();
        }
      }
      break;
    }
    case 'balloon': {
      const bob = Math.sin(t * 0.7) * 10 * z, by = p.y - 150 * z + bob;
      const stripes = ['#c8553d', '#e09f3e', '#f4ead5', '#3d8a6d', '#3d6ea6'];
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = stripes[i];
        ctx.beginPath();
        ctx.ellipse(p.x, by, (58 - Math.abs(i - 2) * 13) * z, 66 * z, 0, 0, 6.29);
        ctx.fill();
      }
      ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 2.6 * z;
      ctx.beginPath(); ctx.moveTo(p.x - 26 * z, by + 52 * z); ctx.lineTo(p.x - 15 * z, by + 92 * z); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(p.x + 26 * z, by + 52 * z); ctx.lineTo(p.x + 15 * z, by + 92 * z); ctx.stroke();
      ctx.fillStyle = '#8a6238'; ctx.fillRect(p.x - 17 * z, by + 92 * z, 34 * z, 24 * z);
      break;
    }
    default: break;
  }
  const near = Math.hypot(l.x - state.player.x, l.y - state.player.y) < 640;
  if (near || view.zoom > 0.8) {
    const stamped = state.stamps.has(l.id);
    label(ctx, l.x, l.y, `${stamped ? '✦ ' : ''}${l.name}`, l.kind === 'ferris' ? 252 : 208);
  }
}

function drawCounter(ctx, c, state) {
  if (!visible(c.x, c.y, 120)) return;
  const p = project(c.x, c.y), z = view.zoom;
  const isTarget = state.targetCounterId === c.id;
  if (isTarget) {
    ctx.strokeStyle = `rgba(255,183,71,${0.65 + Math.sin(state.time * 5) * 0.3})`;
    ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 44 * z, 18 * z, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = c.hue;
  ctx.beginPath(); ctx.roundRect(p.x - 30 * z, p.y - 30 * z, 60 * z, 30 * z, 6 * z); ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.roundRect(p.x - 34 * z, p.y - 44 * z, 68 * z, 16 * z, 7 * z); ctx.fill();
  ctx.fillStyle = '#33404d'; ctx.font = `700 ${10.5 * z}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PARCELS', p.x, p.y - 35 * z);
  drawPerson(ctx, c.x + 40, c.y + 6, {
    coat: c.hue, skin: '#d99e6a', phase: state.time * 2 + c.x, moving: false, scale: 0.92,
  });
}

function drawTraffic(ctx, state) {
  for (const car of state.city.traffic) {
    const x = car.vertical ? car.lane + car.dir * 17 : car.pos;
    const y = car.vertical ? car.pos : car.lane + car.dir * 17;
    if (!visible(x, y, 120)) continue;
    const angle = car.vertical ? (car.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (car.dir > 0 ? 0 : Math.PI);
    drawVehicle(ctx, { id: car.truck ? 'pickup' : 'scooter', x, y, angle, color: car.color }, state, false);
  }
  for (const boat of state.city.boats) {
    const y = boat.t * WORLD.h;
    const x = boat.sea ? coastX(y) + 190 : riverCenterX(y) + (boat.dir > 0 ? 16 : -16);
    if (!visible(x, y, 140)) continue;
    const p = project(x, y), z = view.zoom;
    ctx.fillStyle = boat.color;
    ctx.beginPath();
    ctx.moveTo(p.x - 34 * z, p.y); ctx.lineTo(p.x + 34 * z, p.y); ctx.lineTo(p.x + 20 * z, p.y + 16 * z);
    ctx.lineTo(p.x - 20 * z, p.y + 16 * z); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6d4a2a'; ctx.lineWidth = 3.4 * z;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 52 * z); ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 52 * z); ctx.lineTo(p.x + 30 * z, p.y - 6 * z); ctx.lineTo(p.x, p.y - 6 * z); ctx.closePath(); ctx.fill();
  }
}

export function drawWorld(ctx, state) {
  drawGround(ctx, state);
  drawWater(ctx, state);
  drawRoads(ctx);
  drawRouteRibbon(ctx, state);
  for (const shell of state.city.shells) {
    if (shell.taken || !visible(shell.x, shell.y, 60)) continue;
    const p = project(shell.x, shell.y), z = view.zoom;
    const glow = 0.6 + Math.sin(state.time * 3 + shell.x) * 0.4;
    ctx.fillStyle = `rgba(255,214,150,${glow})`;
    ctx.beginPath(); ctx.arc(p.x, p.y - 6 * z, 9 * z, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#c98a6d'; ctx.lineWidth = 2 * z;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 6 * z); ctx.lineTo(p.x + i * 4.4 * z, p.y - 14 * z); ctx.stroke();
    }
  }

  const drawables = [];
  for (const b of state.city.buildings) if (visible(b.x + b.w / 2, b.y + b.h, 200)) drawables.push({ y: b.y + b.h, draw: () => drawBuilding(ctx, b, state) });
  for (const s of state.city.stalls) if (visible(s.x, s.y, 120)) drawables.push({ y: s.y + 12, draw: () => drawStall(ctx, s) });
  for (const t of state.city.trees) if (visible(t.x, t.y, 120)) drawables.push({ y: t.y, draw: () => drawTree(ctx, t, state) });
  for (const l of LANDMARKS) if (visible(l.x, l.y, 330)) drawables.push({ y: l.y + 14, draw: () => drawLandmark(ctx, l, state) });
  for (const c of COUNTERS) drawables.push({ y: c.y + 8, draw: () => drawCounter(ctx, c, state) });
  for (const w of state.city.walkers) {
    if (!visible(w.x, w.y, 80)) continue;
    drawables.push({
      y: w.y,
      draw: () => drawPerson(ctx, w.x, w.y, {
        coat: w.coat, skin: w.skin, phase: w.phase, moving: w.wait <= 0,
        facing: w.tx >= w.x ? 1 : -1, scale: 0.94,
      }),
    });
  }
  drawables.push({ y: 0, draw: () => drawTraffic(ctx, state), traffic: true });
  for (const v of state.vehicles) {
    if (state.riding === v) continue;
    drawables.push({ y: v.y + 6, draw: () => drawVehicle(ctx, v, state, false) });
  }
  const pl = state.player;
  drawables.push({
    y: pl.y + 10,
    draw: () => {
      if (state.riding) {
        drawVehicle(ctx, state.riding, state, true);
        drawPerson(ctx, pl.x, pl.y - 6, {
          coat: '#c8553d', skin: '#d99e6a', phase: pl.phase, moving: false,
          facing: Math.cos(state.riding.angle) >= 0 ? 1 : -1,
          parcel: !!state.carrying, cap: '#e09f3e', scale: 0.96,
        });
      } else {
        drawPerson(ctx, pl.x, pl.y, {
          coat: '#c8553d', skin: '#d99e6a', phase: pl.phase, moving: pl.moving,
          facing: pl.facing, parcel: !!state.carrying, cap: '#e09f3e', scale: 1.08,
        });
      }
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Birds and drifting cloud shadows sell the scale of the sky.
  ctx.strokeStyle = 'rgba(38,49,59,0.75)'; ctx.lineWidth = 2.4;
  for (const bird of state.city.birds) {
    if (!visible(bird.x, bird.y, 60)) continue;
    const p = project(bird.x, bird.y, 240);
    const flap = Math.sin(state.time * 9 + bird.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(p.x - 11, p.y + flap); ctx.quadraticCurveTo(p.x - 4, p.y - 4, p.x, p.y);
    ctx.quadraticCurveTo(p.x + 4, p.y - 4, p.x + 11, p.y + flap);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30,50,60,0.10)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 613 + state.time * 14) % (WORLD.w + 500)) - 250;
    const cy = (i * 397) % WORLD.h;
    if (!visible(cx, cy, 320)) continue;
    const p = project(cx, cy);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 190 * view.zoom, 62 * view.zoom, 0, 0, 6.29); ctx.fill();
  }
}

export function drawSkyAndWeather(ctx, state) {
  const { darkness, weather } = state;
  if (darkness > 0.02) {
    ctx.fillStyle = `rgba(18,26,58,${darkness * 0.52})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  if (state.golden > 0.02) {
    ctx.fillStyle = `rgba(255,150,70,${state.golden * 0.16})`;
    ctx.fillRect(0, 0, view.w, view.h);
  }
  // Lamp glow punches through the dusk.
  if (darkness > 0.12) {
    for (const lamp of state.city.lamps) {
      if (!visible(lamp.x, lamp.y, 90)) continue;
      const p = project(lamp.x, lamp.y);
      const grad = ctx.createRadialGradient(p.x, p.y - 34 * view.zoom, 2, p.x, p.y - 34 * view.zoom, 62 * view.zoom);
      grad.addColorStop(0, `rgba(255,217,122,${0.5 * darkness})`);
      grad.addColorStop(1, 'rgba(255,217,122,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y - 34 * view.zoom, 62 * view.zoom, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd97a';
      ctx.beginPath(); ctx.arc(p.x, p.y - 34 * view.zoom, 4.4 * view.zoom, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#33404d'; ctx.lineWidth = 3 * view.zoom;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 32 * view.zoom); ctx.stroke();
    }
  }
  if (weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 240; i++) {
      const x = (i * 167 + state.time * 330) % view.w;
      const y = (i * 271 + state.time * 720) % view.h;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,100,130,0.16)';
    ctx.fillRect(0, 0, view.w, view.h);
  } else if (weather === 'fog') {
    for (let i = 0; i < 7; i++) {
      const y = ((i * 149 + state.time * 12) % (view.h + 160)) - 80;
      const grad = ctx.createLinearGradient(0, y - 70, 0, y + 70);
      grad.addColorStop(0, 'rgba(235,242,245,0)');
      grad.addColorStop(0.5, 'rgba(235,242,245,0.34)');
      grad.addColorStop(1, 'rgba(235,242,245,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 70, view.w, 140);
    }
  } else if (weather === 'cloud') {
    ctx.fillStyle = 'rgba(90,110,125,0.10)';
    ctx.fillRect(0, 0, view.w, view.h);
  }
  // Soft vignette keeps the eye on the courier.
  const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,24,32,0.30)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, view.w, view.h);
}
