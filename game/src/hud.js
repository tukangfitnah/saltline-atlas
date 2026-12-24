// The atlas furniture: task card, compass, minimap, the full parchment
// map, the courier journal and the title screen. The map matches the
// world because both are drawn from the same tables.

import { WORLD, AVENUES, STREETS, DISTRICTS, LANDMARKS, COUNTERS, CENSUS, counterById } from './world-data.js';
import { riverCenterX, coastX } from './world-gen.js';
import { describeTask } from './quests.js';
import { view } from './render.js';

const INK = '#20313d', PAPER = '#f4ead5', ACCENT = '#c8553d', GOLD = '#ffb747';

function panel(ctx, x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(16,34,43,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(244,234,213,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}
function text(ctx, str, x, y, size = 15, color = PAPER, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function bar(ctx, x, y, w, ratio, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 9, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(9, w * Math.max(0, Math.min(1, ratio))), 9, 5); ctx.fill();
}

export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60) % 24, m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawMinimap(ctx, state) {
  const w = 252, h = 184, x = view.w - w - 18, y = 18;
  panel(ctx, x - 6, y - 6, w + 12, h + 34, 0.9);
  const sx = (wx) => x + (wx / WORLD.w) * w;
  const sy = (wy) => y + (wy / WORLD.h) * h;
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    ctx.fillRect(sx(d.x), sy(d.y), (d.w / WORLD.w) * w, (d.h / WORLD.h) * h);
  }
  ctx.fillStyle = '#3d7ea6';
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD.h; wy += 80) {
    if (wy === 0) ctx.moveTo(sx(coastX(wy)), sy(wy)); else ctx.lineTo(sx(coastX(wy)), sy(wy));
  }
  ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4a8ab0'; ctx.lineWidth = 5;
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD.h; wy += 80) {
    if (wy === 0) ctx.moveTo(sx(riverCenterX(wy)), sy(wy)); else ctx.lineTo(sx(riverCenterX(wy)), sy(wy));
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(93,96,102,0.85)'; ctx.lineWidth = 3;
  for (const ax of AVENUES) { ctx.beginPath(); ctx.moveTo(sx(ax), y); ctx.lineTo(sx(ax), y + h); ctx.stroke(); }
  for (const sy2 of STREETS) { ctx.beginPath(); ctx.moveTo(x, sy(sy2)); ctx.lineTo(x + w, sy(sy2)); ctx.stroke(); }
  if (state.route) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
    ctx.beginPath();
    state.route.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(sx(pt.x), sy(pt.y)); else ctx.lineTo(sx(pt.x), sy(pt.y));
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const l of LANDMARKS) {
    ctx.fillStyle = state.stamps.has(l.id) ? GOLD : '#fff7e0';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 3.4, 0, 6.29); ctx.fill();
  }
  if (state.waypoint) {
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath(); ctx.arc(sx(state.waypoint.x), sy(state.waypoint.y), 5, 0, 6.29); ctx.fill();
  }
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = ACCENT;
  ctx.beginPath(); ctx.arc(px, py, 6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(px, py, 6, 0, 6.29); ctx.stroke();
  text(ctx, `ATLAS · ${state.district.name}`, x + 2, y + h + 16, 13, PAPER, 700);
  text(ctx, 'M map', x + w - 2, y + h + 16, 12, '#cfe3ee', 600, 'right');
}

export function drawHud(ctx, state) {
  // Compass strip.
  const cw = 430, cx = view.w / 2 - cw / 2;
  panel(ctx, cx, 14, cw, 34, 0.72);
  const heading = state.riding ? state.riding.angle : state.player.angle;
  const dirs = [['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4],
    ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4]];
  for (const [name, ang] of dirs) {
    let diff = ang - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    const x = view.w / 2 + diff * 150;
    text(ctx, name, x, 31, name.length === 1 ? 17 : 13, name === 'N' ? GOLD : PAPER, 700, 'center');
  }
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(view.w / 2, 50); ctx.lineTo(view.w / 2 - 6, 40); ctx.lineTo(view.w / 2 + 6, 40); ctx.closePath(); ctx.fill();

  // Task card.
  panel(ctx, 18, 18, 392, state.task ? 132 : 96, 0.9);
  text(ctx, 'SALTLINE ATLAS', 36, 40, 19, GOLD, 800);
  text(ctx, `${state.coins} salt-coins · ${state.stamps.size}/${CENSUS.landmarks} stamps · ${state.shellsFound}/${CENSUS.shells} shells`, 36, 64, 13.5, '#cfe3ee');
  if (state.task) {
    const d = describeTask(state.task);
    const leg = state.carrying ? `Deliver to ${d.drop}` : `Collect from ${d.pickup}`;
    text(ctx, d.title, 36, 90, 14.5, PAPER, 700);
    text(ctx, leg, 36, 112, 13.5, '#ffe9a8');
    text(ctx, `${d.meta} · ${Math.round(state.targetDistance)} m to go`, 36, 133, 12.5, '#cfe3ee');
  } else {
    text(ctx, 'No parcel aboard. Press T for the task board,', 36, 90, 14, PAPER);
    text(ctx, 'or walk to any PARCELS counter and press E.', 36, 110, 14, PAPER);
  }

  drawMinimap(ctx, state);

  // Body and machine gauges.
  panel(ctx, 18, view.h - 104, 300, 86, 0.85);
  text(ctx, state.riding ? state.riding.name : 'On foot', 36, view.h - 82, 15, PAPER, 700);
  text(ctx, `${Math.round(state.speedKmh)} km/h`, 300, view.h - 82, 15, GOLD, 700, 'right');
  text(ctx, 'Stamina', 36, view.h - 58, 12.5, '#cfe3ee');
  bar(ctx, 104, view.h - 62, 196, state.stamina / 100, '#7fb069');
  if (state.riding && state.riding.fuel !== null) {
    text(ctx, 'Fuel', 36, view.h - 36, 12.5, '#cfe3ee');
    bar(ctx, 104, view.h - 40, 196, state.riding.fuel / 100, state.riding.fuel < 22 ? ACCENT : GOLD);
  } else {
    text(ctx, state.riding ? 'Legs are the engine. Shift to hurry.' : 'Shift run · E ride / talk · H bell', 36, view.h - 36, 12.5, '#cfe3ee');
  }

  // Sky and district.
  panel(ctx, view.w - 318, view.h - 104, 300, 86, 0.85);
  text(ctx, `${clockLabel(state.clockMinutes)} · ${state.sky}`, view.w - 36, view.h - 82, 15, PAPER, 700, 'right');
  text(ctx, state.district.name, view.w - 36, view.h - 58, 14, GOLD, 700, 'right');
  text(ctx, state.district.note, view.w - 36, view.h - 36, 11.5, '#cfe3ee', 600, 'right');

  if (state.prompt) {
    const w = ctx.measureText(state.prompt).width;
    ctx.font = '700 16px Georgia, serif';
    const pw = ctx.measureText(state.prompt).width + 44;
    panel(ctx, view.w / 2 - pw / 2, view.h - 158, pw, 40, 0.92);
    text(ctx, state.prompt, view.w / 2, view.h - 138, 16, '#ffe9a8', 700, 'center');
    void w;
  }
  if (state.toast && state.toastUntil > state.time) {
    ctx.font = '700 19px Georgia, serif';
    const pw = ctx.measureText(state.toast).width + 52;
    panel(ctx, view.w / 2 - pw / 2, 66, pw, 44, 0.92);
    text(ctx, state.toast, view.w / 2, 88, 19, PAPER, 700, 'center');
  }
  if (state.banner && state.bannerUntil > state.time) {
    const a = Math.min(1, (state.bannerUntil - state.time) / 0.8);
    ctx.globalAlpha = a;
    text(ctx, state.banner, view.w / 2, 168, 44, '#fff7e0', 800, 'center');
    ctx.globalAlpha = 1;
  }
  text(ctx, 'WASD move · mouse look / click waypoint on map · M atlas · T tasks · J journal · H bell/horn · N mute', view.w / 2, view.h - 14, 12, 'rgba(244,234,213,0.75)', 600, 'center');
}

export function drawFullMap(ctx, state) {
  ctx.fillStyle = 'rgba(10,24,32,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  const mx = 70, my = 46, mw = view.w - 140, mh = view.h - 130;
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 18); ctx.fill();
  ctx.strokeStyle = '#9a7b4f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(mx + 10, my + 10, mw - 20, mh - 20, 12); ctx.stroke();
  const sx = (wx) => mx + 26 + (wx / WORLD.w) * (mw - 52);
  const sy = (wy) => my + 26 + (wy / WORLD.h) * (mh - 52);
  state.mapTransform = { sx, sy };
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.ground;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(sx(d.x), sy(d.y), (d.w / WORLD.w) * (mw - 52), (d.h / WORLD.h) * (mh - 52));
    ctx.globalAlpha = 1;
    const labelAt = { hills: [650, 90], fields: [440, 560], oldtown: [1290, 470], market: [1290, 1290], harbor: [2050, 560], gardens: [440, 1680] }[d.id];
    text(ctx, d.name.toUpperCase(), sx(labelAt[0]), sy(labelAt[1]), 15, INK, 800, 'center');
  }
  ctx.fillStyle = '#7db6d4';
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD.h; wy += 60) {
    if (wy === 0) ctx.moveTo(sx(coastX(wy)), sy(wy)); else ctx.lineTo(sx(coastX(wy)), sy(wy));
  }
  ctx.lineTo(mx + mw - 26, my + mh - 26); ctx.lineTo(mx + mw - 26, my + 26); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7db6d4'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD.h; wy += 60) {
    if (wy === 0) ctx.moveTo(sx(riverCenterX(wy)), sy(wy)); else ctx.lineTo(sx(riverCenterX(wy)), sy(wy));
  }
  ctx.stroke();
  ctx.strokeStyle = '#8a8378'; ctx.lineWidth = 7;
  for (const ax of AVENUES) { ctx.beginPath(); ctx.moveTo(sx(ax), sy(0)); ctx.lineTo(sx(ax), sy(WORLD.h)); ctx.stroke(); }
  for (const sy2 of STREETS) { ctx.beginPath(); ctx.moveTo(sx(0), sy(sy2)); ctx.lineTo(sx(WORLD.w), sy(sy2)); ctx.stroke(); }
  if (state.route) {
    ctx.strokeStyle = ACCENT; ctx.lineWidth = 4.5; ctx.setLineDash([11, 7]);
    ctx.beginPath();
    state.route.points.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(sx(pt.x), sy(pt.y)); else ctx.lineTo(sx(pt.x), sy(pt.y));
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const c of COUNTERS) {
    ctx.fillStyle = c.hue;
    ctx.beginPath(); ctx.arc(sx(c.x), sy(c.y), 4.6, 0, 6.29); ctx.fill();
  }
  for (const l of LANDMARKS) {
    const stamped = state.stamps.has(l.id);
    ctx.fillStyle = stamped ? ACCENT : '#fff7e0';
    ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), 10, 0, 6.29); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, stamped ? '✦' : '·', sx(l.x), sy(l.y) + 1, 13, stamped ? '#fff7e0' : INK, 800, 'center');
    text(ctx, l.name, sx(l.x), sy(l.y) - 19, 11.5, INK, 700, 'center');
  }
  if (state.waypoint) {
    ctx.fillStyle = '#2e7db0';
    ctx.beginPath(); ctx.arc(sx(state.waypoint.x), sy(state.waypoint.y), 8, 0, 6.29); ctx.fill();
    text(ctx, 'waypoint', sx(state.waypoint.x), sy(state.waypoint.y) - 18, 12, INK, 700, 'center');
  }
  const px = sx(state.player.x), py = sy(state.player.y);
  ctx.fillStyle = ACCENT;
  ctx.beginPath(); ctx.arc(px, py, 10, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'YOU — the courier', px, py + 26, 13, INK, 800, 'center');
  text(ctx, 'THE SALTLINE ATLAS', view.w / 2, my + mh + 30, 24, GOLD, 800, 'center');
  text(ctx, 'Click anywhere to set a waypoint · M or Esc to fold the map', view.w / 2, my + mh + 58, 14, PAPER, 600, 'center');
}

export function drawBoard(ctx, state) {
  ctx.fillStyle = 'rgba(10,24,32,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 470, 92, 940, 500, 0.96);
  text(ctx, 'COURIER TASK BOARD', view.w / 2, 136, 30, GOLD, 800, 'center');
  text(ctx, `${CENSUS.tasks} tasks in the book · ${state.tasksDone} delivered · nearest three to you`, view.w / 2, 168, 15, '#cfe3ee', 600, 'center');
  state.board.forEach((task, i) => {
    const y = 226 + i * 118;
    const d = describeTask(task);
    ctx.fillStyle = i === state.boardIndex ? 'rgba(255,183,71,0.20)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(view.w / 2 - 430, y - 44, 860, 104, 14); ctx.fill();
    if (i === state.boardIndex) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(view.w / 2 - 430, y - 44, 860, 104, 14); ctx.stroke();
    }
    text(ctx, `${i + 1}. ${d.title}`, view.w / 2 - 402, y - 18, 18, PAPER, 800);
    text(ctx, `Collect: ${d.pickup}`, view.w / 2 - 402, y + 10, 14.5, '#ffe9a8');
    text(ctx, `Deliver: ${d.drop} · ${d.meta}`, view.w / 2 - 402, y + 34, 14, '#cfe3ee');
  });
  text(ctx, '↑ ↓ choose · Enter or 1-3 take the task · T / Esc close', view.w / 2, 562, 14.5, PAPER, 600, 'center');
}

export function drawJournal(ctx, state) {
  ctx.fillStyle = 'rgba(10,24,32,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 470, 70, 940, 560, 0.96);
  text(ctx, 'COURIER JOURNAL', view.w / 2, 112, 30, GOLD, 800, 'center');
  text(ctx, `${state.coins} salt-coins earned · ${state.tasksDone}/${CENSUS.tasks} tasks · ${state.distanceKm.toFixed(1)} km travelled`, view.w / 2, 144, 15, '#cfe3ee', 600, 'center');
  text(ctx, 'LANDMARK STAMPS', view.w / 2 - 420, 188, 16, GOLD, 800);
  LANDMARKS.forEach((l, i) => {
    const col = i % 3, row = (i / 3) | 0;
    const x = view.w / 2 - 420 + col * 300, y = 222 + row * 44;
    const got = state.stamps.has(l.id);
    ctx.fillStyle = got ? ACCENT : 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.arc(x + 16, y, 16, 0, 6.29); ctx.fill();
    text(ctx, got ? l.stamp : '··', x + 16, y + 1, 12, got ? '#fff7e0' : '#8aa4b5', 800, 'center');
    text(ctx, l.name, x + 42, y, 13.5, got ? PAPER : '#8aa4b5', 600);
  });
  text(ctx, 'DISTRICT REPUTATION', view.w / 2 - 420, 508, 16, GOLD, 800);
  DISTRICTS.forEach((d, i) => {
    const x = view.w / 2 - 420 + (i % 3) * 300, y = 542 + ((i / 3) | 0) * 40;
    text(ctx, d.name, x, y, 13.5, PAPER, 700);
    bar(ctx, x + 150, y - 5, 120, Math.min(1, (state.reputation[d.id] || 0) / 8), GOLD);
  });
  text(ctx, 'J or Esc to close the journal', view.w / 2, 612, 14, PAPER, 600, 'center');
}

export function drawTitle(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(16,34,43,0.25)');
  grad.addColorStop(1, 'rgba(16,34,43,0.78)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  text(ctx, 'SALTLINE ATLAS', view.w / 2, 150, 76, '#fff7e0', 800, 'center');
  text(ctx, 'an open-world courier atlas', view.w / 2, 206, 26, GOLD, 700, 'center');
  text(ctx, `${CENSUS.districts} districts · ${CENSUS.tasks} courier tasks · ${CENSUS.landmarks} landmarks · ${CENSUS.vehicles} vehicles · ${CENSUS.skies} skies`,
    view.w / 2, 252, 19, PAPER, 600, 'center');
  panel(ctx, view.w / 2 - 380, 300, 760, 216, 0.88);
  const lines = [
    'You are the new courier of Saltline, a harbour city of six districts.',
    'Collect parcels, follow the Route Ribbon, stamp every landmark,',
    'and cross the whole atlas on foot, by bicycle, scooter or pickup.',
    '',
    'WASD walk / drive · Shift run · E ride, talk, collect, deliver',
    'M atlas map · T task board · J journal · H bell / horn · mouse wheel zoom',
  ];
  lines.forEach((line, i) => text(ctx, line, view.w / 2, 342 + i * 30, 17, i < 3 ? PAPER : '#cfe3ee', 600, 'center'));
  const pulse = 0.72 + Math.sin(state.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press Enter or click to start your first delivery', view.w / 2, 580, 24, GOLD, 800, 'center');
  ctx.globalAlpha = 1;
  void counterById;
}
