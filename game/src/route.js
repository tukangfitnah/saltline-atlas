// The Route Ribbon: Dijkstra over the avenue/street crossings, so the
// glowing guide line follows real roads instead of cutting through houses.

import { AVENUES, STREETS } from './world-data.js';

const NODES = [];
for (let i = 0; i < AVENUES.length; i++) {
  for (let j = 0; j < STREETS.length; j++) {
    NODES.push({ id: i * STREETS.length + j, x: AVENUES[i], y: STREETS[j], i, j });
  }
}

function neighbours(node) {
  const out = [];
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = node.i + di, j = node.j + dj;
    if (i < 0 || j < 0 || i >= AVENUES.length || j >= STREETS.length) continue;
    const next = NODES[i * STREETS.length + j];
    out.push({ node: next, cost: Math.hypot(next.x - node.x, next.y - node.y) });
  }
  return out;
}

function nearestNode(x, y) {
  let best = NODES[0], bestD = Infinity;
  for (const n of NODES) {
    const d = (n.x - x) ** 2 + (n.y - y) ** 2;
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function planRoute(fromX, fromY, toX, toY) {
  const start = nearestNode(fromX, fromY);
  const goal = nearestNode(toX, toY);
  const dist = new Map([[start.id, 0]]);
  const prev = new Map();
  const open = [start];
  const settled = new Set();
  while (open.length) {
    open.sort((a, b) => (dist.get(a.id) ?? Infinity) - (dist.get(b.id) ?? Infinity));
    const node = open.shift();
    if (settled.has(node.id)) continue;
    settled.add(node.id);
    if (node.id === goal.id) break;
    for (const { node: next, cost } of neighbours(node)) {
      const d = (dist.get(node.id) ?? Infinity) + cost;
      if (d < (dist.get(next.id) ?? Infinity)) {
        dist.set(next.id, d);
        prev.set(next.id, node.id);
        open.push(next);
      }
    }
  }
  const chain = [];
  let cursor = goal.id;
  while (cursor !== undefined) {
    chain.unshift(NODES[cursor]);
    if (cursor === start.id) break;
    cursor = prev.get(cursor);
  }
  const points = [{ x: fromX, y: fromY }, ...chain.map((n) => ({ x: n.x, y: n.y })), { x: toX, y: toY }];
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return { points, length };
}

export function bearingLabel(dx, dy) {
  const names = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const angle = Math.atan2(dy, dx);
  return names[Math.round(((angle + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8];
}
