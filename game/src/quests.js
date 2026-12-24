// Forty-eight courier tasks: every counter sends two parcels across the
// atlas. Pay grows with distance; fragile and express work pays a premium
// and punishes rough driving, so route choice is a real decision.

import { COUNTERS, PARCELS, counterById } from './world-data.js';
import { makeRng } from './world-gen.js';
import { planRoute } from './route.js';

export function buildTaskBook(seed = 48151623) {
  const rng = makeRng(seed);
  const tasks = [];
  for (let i = 0; i < 48; i++) {
    const from = COUNTERS[i % COUNTERS.length];
    let to = COUNTERS[(rng() * COUNTERS.length) | 0];
    if (to.id === from.id) to = COUNTERS[(i + 7) % COUNTERS.length];
    const route = planRoute(from.x, from.y, to.x, to.y);
    const kind = i % 6 === 5 ? 'express' : i % 6 === 3 ? 'fragile' : 'standard';
    const base = 14 + Math.round(route.length / 55);
    tasks.push({
      id: i + 1, from: from.id, to: to.id, parcel: PARCELS[i % PARCELS.length],
      kind, routeLength: Math.round(route.length),
      pay: kind === 'express' ? Math.round(base * 1.8) : kind === 'fragile' ? Math.round(base * 1.5) : base,
      parSeconds: Math.round(route.length / (kind === 'express' ? 300 : 190)) + 25,
      done: false,
    });
  }
  return tasks;
}

export function describeTask(task) {
  const from = counterById(task.from), to = counterById(task.to);
  return {
    title: `${task.kind === 'express' ? 'Express' : task.kind === 'fragile' ? 'Fragile' : 'Delivery'} #${task.id}: ${task.parcel}`,
    pickup: `${from.name} — ${from.keeper}`,
    drop: `${to.name} — ${to.keeper}`,
    meta: `${task.routeLength} m by road · pays ${task.pay} salt-coins · par ${task.parSeconds}s`,
  };
}

// The board always offers three open tasks nearest the courier, so the
// next job is a choice of direction, not a walk back to the depot.
export function offerBoard(tasks, x, y) {
  return tasks.filter((t) => !t.done)
    .map((t) => {
      const c = counterById(t.from);
      return { task: t, d: Math.hypot(c.x - x, c.y - y) };
    })
    .sort((a, b) => a.d - b.d)
    .slice(0, 3)
    .map((e) => e.task);
}

export function settleDelivery(task, secondsTaken, bumps) {
  let pay = task.pay;
  const notes = [];
  if (secondsTaken <= task.parSeconds) {
    const bonus = Math.round(task.pay * 0.4);
    pay += bonus;
    notes.push(`beat par by ${Math.max(0, Math.round(task.parSeconds - secondsTaken))}s (+${bonus})`);
  }
  if (task.kind === 'fragile' && bumps > 0) {
    const cut = Math.min(Math.round(task.pay * 0.5), bumps * 4);
    pay -= cut;
    notes.push(`${bumps} rough bump${bumps > 1 ? 's' : ''} on a fragile parcel (-${cut})`);
  }
  if (task.kind === 'express' && secondsTaken > task.parSeconds * 1.6) {
    const cut = Math.round(task.pay * 0.3);
    pay -= cut;
    notes.push(`express ran late (-${cut})`);
  }
  return { pay: Math.max(4, pay), notes };
}
