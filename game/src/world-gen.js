// Seeded generation of the lived-in city: houses with lit windows, market
// stalls, trees, lamps, pedestrians, traffic, boats and tide shells.
// The same seed always builds the same Saltline, so screenshots are honest.

import { WORLD, AVENUES, STREETS, ROAD_HALF, LANDMARKS, COUNTERS, districtAt } from './world-data.js';

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ROOFS = ['#b5523c', '#c96f4a', '#8a5d4f', '#5d7a8a', '#a63d40', '#d98a5b', '#4f6d8a'];
const WALLS = ['#f2e3c6', '#ecd9b8', '#e6cfa8', '#f4ead5', '#dfc9a8', '#e8d8c0'];
const AWNINGS = ['#c8553d', '#e09f3e', '#3d8a6d', '#3d6ea6', '#c84d7a', '#7a5d8a'];
const COATS = ['#c8553d', '#3d6ea6', '#e09f3e', '#4f8a6d', '#7a5d8a', '#d96c9a', '#5d7a8a', '#a63d40'];

export function riverCenterX(y) { return 1980 + Math.sin(y / 420) * 70; }
export function coastX(y) { return 2420 + Math.sin(y / 520 + 1.2) * 60; }

function nearRoad(x, y, pad) {
  for (const ax of AVENUES) if (Math.abs(x - ax) < ROAD_HALF + pad) return true;
  for (const sy of STREETS) if (Math.abs(y - sy) < ROAD_HALF + pad) return true;
  return false;
}

function clearOfLandmarks(x, y, pad) {
  for (const l of LANDMARKS) {
    if (Math.abs(x - l.x) < pad && Math.abs(y - l.y) < pad) return false;
  }
  for (const c of COUNTERS) {
    if (Math.abs(x - c.x) < 46 && Math.abs(y - c.y) < 46) return false;
  }
  return true;
}

export function generateCity(seed = 20261224) {
  const rng = makeRng(seed);
  const buildings = [], trees = [], lamps = [], stalls = [], fields = [], solids = [];

  // Sunflower and crop rows in the west, glass rows in the south.
  for (let i = 0; i < 26; i++) {
    const x = 60 + rng() * 720, y = 480 + rng() * 1080;
    if (!nearRoad(x, y, 26) && clearOfLandmarks(x, y, 110)) {
      fields.push({ x, y, w: 90 + rng() * 130, h: 60 + rng() * 90, kind: rng() < 0.55 ? 'sunflower' : 'crop' });
    }
  }

  // Houses fill the blocks between avenues and streets, denser in Old Town.
  for (let gx = 0; gx < AVENUES.length - 1; gx++) {
    for (let gy = 0; gy < STREETS.length - 1; gy++) {
      const x0 = AVENUES[gx] + ROAD_HALF + 14, x1 = AVENUES[gx + 1] - ROAD_HALF - 14;
      const y0 = STREETS[gy] + ROAD_HALF + 14, y1 = STREETS[gy + 1] - ROAD_HALF - 14;
      const mid = districtAt((x0 + x1) / 2, (y0 + y1) / 2);
      const density = mid.id === 'oldtown' ? 0.92 : mid.id === 'market' ? 0.8
        : mid.id === 'harbor' ? 0.62 : 0.34;
      const cols = 3, rows = 3;
      for (let cx = 0; cx < cols; cx++) {
        for (let cy = 0; cy < rows; cy++) {
          if (rng() > density) continue;
          const w = 58 + rng() * 42, h = 48 + rng() * 36;
          const x = x0 + ((x1 - x0) / cols) * (cx + 0.5) - w / 2 + (rng() - 0.5) * 14;
          const y = y0 + ((y1 - y0) / rows) * (cy + 0.5) - h / 2 + (rng() - 0.5) * 12;
          if (x > coastX(y) - 130 || Math.abs(x - riverCenterX(y)) < 92) continue;
          if (!clearOfLandmarks(x + w / 2, y + h / 2, 118)) continue;
          const tall = mid.id === 'oldtown' ? 44 + rng() * 58 : 30 + rng() * 40;
          const b = {
            x, y, w, h, tall, wall: WALLS[(rng() * WALLS.length) | 0],
            roof: ROOFS[(rng() * ROOFS.length) | 0],
            awning: rng() < 0.42 ? AWNINGS[(rng() * AWNINGS.length) | 0] : null,
            litSeed: rng() * 1000, district: mid.id,
          };
          buildings.push(b);
          solids.push({ x: b.x, y: b.y, w: b.w, h: b.h });
        }
      }
    }
  }

  // Market stalls crowd the rows around the depot plaza.
  for (let i = 0; i < 34; i++) {
    const x = 930 + rng() * 680, y = 1300 + rng() * 470;
    if (nearRoad(x, y, 8) || !clearOfLandmarks(x, y, 74)) continue;
    stalls.push({ x, y, color: AWNINGS[(rng() * AWNINGS.length) | 0], seed: rng() * 10 });
    solids.push({ x: x - 22, y: y - 14, w: 44, h: 28 });
  }

  for (let i = 0; i < 420; i++) {
    const x = 40 + rng() * (WORLD.w - 80), y = 40 + rng() * (WORLD.h - 80);
    if (nearRoad(x, y, 6) || x > coastX(y) - 40 || Math.abs(x - riverCenterX(y)) < 66) continue;
    if (!clearOfLandmarks(x, y, 52)) continue;
    trees.push({ x, y, r: 15 + rng() * 15, hue: rng(), pine: y < 430 && rng() < 0.7 });
  }

  for (const ax of AVENUES) for (let y = 120; y < WORLD.h - 60; y += 190) lamps.push({ x: ax - ROAD_HALF - 8, y });
  for (const sy of STREETS) for (let x = 120; x < WORLD.w - 140; x += 210) lamps.push({ x, y: sy - ROAD_HALF - 8 });

  // Pedestrians keep to plazas and counters; traffic keeps to its lane.
  const walkers = [];
  for (let i = 0; i < 64; i++) {
    const c = COUNTERS[(rng() * COUNTERS.length) | 0];
    walkers.push({
      x: c.x + (rng() - 0.5) * 260, y: c.y + (rng() - 0.5) * 200,
      tx: 0, ty: 0, wait: rng() * 3, coat: COATS[(rng() * COATS.length) | 0],
      skin: ['#f2c79b', '#d99e6a', '#a66a42', '#7a4a2e'][(rng() * 4) | 0],
      phase: rng() * 6.28, speed: 34 + rng() * 26, home: c,
    });
  }
  const traffic = [];
  for (let i = 0; i < 26; i++) {
    const vertical = rng() < 0.5;
    traffic.push({
      vertical,
      lane: vertical ? AVENUES[(rng() * AVENUES.length) | 0] : STREETS[(rng() * STREETS.length) | 0],
      pos: rng() * (vertical ? WORLD.h : WORLD.w),
      dir: rng() < 0.5 ? 1 : -1, speed: 120 + rng() * 90,
      color: COATS[(rng() * COATS.length) | 0], truck: rng() < 0.24,
    });
  }
  const boats = [];
  for (let i = 0; i < 7; i++) {
    boats.push({ t: rng(), speed: 0.008 + rng() * 0.008, dir: i % 2 ? 1 : -1,
      color: COATS[(rng() * COATS.length) | 0], sea: i > 4 });
  }
  const shells = [];
  for (let i = 0; i < 24; i++) {
    const y = 120 + rng() * (WORLD.h - 240);
    shells.push({ x: coastX(y) - 26 - rng() * 60, y, taken: false, hue: rng() });
  }
  const birds = [];
  for (let i = 0; i < 22; i++) birds.push({ x: rng() * WORLD.w, y: rng() * 700, phase: rng() * 6.28, speed: 26 + rng() * 30 });

  for (const l of LANDMARKS) {
    if (l.kind !== 'pier' && l.kind !== 'arch') solids.push({ x: l.x - 34, y: l.y - 26, w: 68, h: 52 });
  }

  return { buildings, trees, lamps, stalls, fields, solids, walkers, traffic, boats, shells, birds };
}

export function collide(solids, x, y, r) {
  let px = x, py = y;
  for (const s of solids) {
    const nx = Math.max(s.x, Math.min(px, s.x + s.w));
    const ny = Math.max(s.y, Math.min(py, s.y + s.h));
    const dx = px - nx, dy = py - ny, d2 = dx * dx + dy * dy;
    if (d2 < r * r && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      px = nx + (dx / d) * r; py = ny + (dy / d) * r;
    } else if (d2 <= 0.0001) {
      px = s.x - r;
    }
  }
  return { x: px, y: py };
}

export function onRoad(x, y) {
  for (const ax of AVENUES) if (Math.abs(x - ax) < ROAD_HALF) return true;
  for (const sy of STREETS) if (Math.abs(y - sy) < ROAD_HALF) return true;
  return false;
}

export function inWater(x, y) {
  return x > coastX(y) || Math.abs(x - riverCenterX(y)) < 44;
}
