// Saltline Atlas — game state and loop. One courier, six districts,
// forty-eight parcels, eighteen stamps: cross the atlas however you like,
// on foot or by vehicle, and let the Route Ribbon argue for the roads.

import { WORLD, LANDMARKS, COUNTERS, VEHICLES, FUEL_STATIONS, districtAt, counterById } from './world-data.js';
import { generateCity, collide, onRoad, inWater } from './world-gen.js';
import { planRoute, bearingLabel } from './route.js';
import { buildTaskBook, offerBoard, settleDelivery } from './quests.js';
import { view, drawWorld, drawSkyAndWeather } from './render.js';
import { drawHud, drawFullMap, drawBoard, drawJournal, drawTitle } from './hud.js';
import { ensureAudio, sfx, setEngine, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  time: 0, clockMinutes: 10 * 60 + 20, weather: 'clear', weatherTimer: 80,
  darkness: 0, golden: 0, sky: 'clear noon',
  city: generateCity(),
  player: { x: 1240, y: 1440, angle: 0, facing: 1, phase: 0, moving: false, speed: 0 },
  vehicles: VEHICLES.map((v) => ({ ...v, angle: v.id === 'pickup' ? -Math.PI / 2 : 0, speed: 0 })),
  riding: null, stamina: 100, speedKmh: 0,
  tasks: buildTaskBook(), task: null, carrying: false, taskStartedAt: 0, bumps: 0, bumpCooldown: 0,
  board: [], boardIndex: 0, tasksDone: 0,
  coins: 0, stamps: new Set(), shellsFound: 0, reputation: {}, distanceKm: 0,
  district: districtAt(1240, 1440), route: null, targetCounterId: null, targetDistance: 0,
  waypoint: null, prompt: null, toast: null, toastUntil: 0, banner: null, bannerUntil: 0,
  screen: 'title', routeTimer: 0, stepTimer: 0, mapTransform: null, mouse: { x: 640, y: 360 },
};

const keys = new Set();
let lastDistrictId = state.district.id;

function toast(msg, seconds = 3.4) {
  state.toast = msg;
  state.toastUntil = state.time + seconds;
}
function banner(msg) {
  state.banner = msg;
  state.bannerUntil = state.time + 3.2;
}

function saveProgress() {
  try {
    localStorage.setItem('saltline-atlas', JSON.stringify({
      coins: state.coins, stamps: [...state.stamps], shells: state.shellsFound,
      tasksDone: state.tasksDone, reputation: state.reputation,
      doneIds: state.tasks.filter((t) => t.done).map((t) => t.id),
    }));
  } catch { /* private mode: the atlas simply starts fresh */ }
}
function loadProgress() {
  try {
    const raw = localStorage.getItem('saltline-atlas');
    if (!raw) return;
    const data = JSON.parse(raw);
    state.coins = data.coins || 0;
    state.stamps = new Set(data.stamps || []);
    state.shellsFound = data.shells || 0;
    state.tasksDone = data.tasksDone || 0;
    state.reputation = data.reputation || {};
    for (const t of state.tasks) if ((data.doneIds || []).includes(t.id)) t.done = true;
    for (const s of state.city.shells.slice(0, state.shellsFound)) s.taken = true;
  } catch { /* a bent save never stops a delivery */ }
}

function currentTarget() {
  if (state.waypoint) return state.waypoint;
  if (!state.task) return null;
  const c = counterById(state.carrying ? state.task.to : state.task.from);
  return { x: c.x, y: c.y };
}

function refreshRoute() {
  const target = currentTarget();
  state.targetCounterId = state.task && !state.waypoint
    ? (state.carrying ? state.task.to : state.task.from) : null;
  if (!target) { state.route = null; state.targetDistance = 0; return; }
  state.route = planRoute(state.player.x, state.player.y, target.x, target.y);
  state.targetDistance = Math.hypot(target.x - state.player.x, target.y - state.player.y);
}

function acceptTask(task) {
  state.task = task;
  state.carrying = false;
  state.bumps = 0;
  state.taskStartedAt = state.time;
  state.waypoint = null;
  const from = counterById(task.from);
  toast(`Task #${task.id}: collect ${task.parcel} from ${from.name}`);
  refreshRoute();
  sfx.ui();
}

function interact() {
  ensureAudio();
  const pl = state.player;
  if (state.riding) {
    const fuel = FUEL_STATIONS.find((f) => Math.hypot(f.x - pl.x, f.y - pl.y) < 110);
    if (fuel && state.riding.fuel !== null && state.riding.fuel < 96) {
      const cost = Math.min(state.coins, Math.ceil((100 - state.riding.fuel) / 4));
      state.riding.fuel = Math.min(100, state.riding.fuel + cost * 4 + (cost === 0 ? 24 : 0));
      state.coins -= cost;
      toast(`${fuel.name}: tank filled${cost ? ` for ${cost} salt-coins` : ' on the house'}`);
      sfx.pickup();
      return;
    }
    const v = state.riding;
    state.riding = null;
    pl.x = v.x + Math.cos(v.angle + Math.PI / 2) * 42;
    pl.y = v.y + Math.sin(v.angle + Math.PI / 2) * 42;
    setEngine(null, 0);
    toast(`Parked the ${v.name}.`);
    return;
  }
  const nearVehicle = state.vehicles.find((v) => Math.hypot(v.x - pl.x, v.y - pl.y) < 78);
  const nearCounter = COUNTERS
    .map((c) => ({ c, d: Math.hypot(c.x - pl.x, c.y - pl.y) }))
    .sort((a, b) => a.d - b.d)[0];
  if (state.task && nearCounter.d < 92) {
    const wantId = state.carrying ? state.task.to : state.task.from;
    if (nearCounter.c.id === wantId) {
      if (!state.carrying) {
        state.carrying = true;
        state.taskStartedAt = state.time;
        const to = counterById(state.task.to);
        toast(`${nearCounter.c.keeper}: “Mind it well — ${to.name}, ${bearingLabel(to.x - pl.x, to.y - pl.y)} from here.”`);
        sfx.pickup();
      } else {
        const seconds = state.time - state.taskStartedAt;
        const settled = settleDelivery(state.task, seconds, state.bumps);
        state.coins += settled.pay;
        state.tasksDone++;
        state.task.done = true;
        const dest = counterById(state.task.to);
        state.reputation[dest.district] = (state.reputation[dest.district] || 0) + 1;
        toast(`Delivered! +${settled.pay} salt-coins${settled.notes.length ? ' · ' + settled.notes.join(' · ') : ''}`, 5);
        sfx.deliver();
        state.task = null;
        state.carrying = false;
        saveProgress();
        setTimeout(() => {
          if (!state.task && state.screen === 'play') {
            const next = offerBoard(state.tasks, pl.x, pl.y)[0];
            if (next) acceptTask(next);
          }
        }, 2600);
      }
      refreshRoute();
      return;
    }
  }
  if (nearVehicle) {
    state.riding = nearVehicle;
    pl.x = nearVehicle.x; pl.y = nearVehicle.y;
    toast(`Riding the ${nearVehicle.name}. W/S drive, A/D steer, E park.`);
    sfx.bell();
    return;
  }
  if (nearCounter.d < 92) {
    toast(`${nearCounter.c.keeper} at ${nearCounter.c.name}: “Press T — the board has work near you.”`, 4.4);
    sfx.ui();
  }
}

function updateSky(dt) {
  if (!shot) {
    state.clockMinutes = (state.clockMinutes + dt * 0.85) % 1440;
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const order = ['clear', 'cloud', 'clear', 'rain', 'fog', 'cloud'];
      const next = order[(order.indexOf(state.weather) + 1 + ((Math.random() * 2) | 0)) % order.length];
      state.weather = next;
      state.weatherTimer = 85 + Math.random() * 60;
      toast(next === 'clear' ? 'The sky clears over Saltline.'
        : next === 'rain' ? 'Rain rolls in off the harbour.'
        : next === 'fog' ? 'Fog folds over the river.' : 'Clouds gather over the atlas.');
    }
  }
  const h = state.clockMinutes / 60;
  const day = Math.max(0, Math.min(1, Math.sin(((h - 6) / 12) * Math.PI)));
  state.darkness = Math.max(0, Math.min(1, 1 - day * 1.55));
  state.golden = Math.max(0, 1 - Math.abs(h - 18.1) / 1.5) * 0.9 + Math.max(0, 1 - Math.abs(h - 6.6) / 1.2) * 0.7;
  const light = h < 8 ? 'dawn' : h < 16.5 ? 'noon' : 'dusk';
  state.sky = `${state.weather === 'cloud' ? 'clouded' : state.weather} ${light}`;
}

function updatePlayer(dt) {
  const pl = state.player;
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const hurry = keys.has('shift');
  const beforeX = pl.x, beforeY = pl.y;

  if (state.riding) {
    const v = state.riding;
    const steer = (left ? -1 : 0) + (right ? 1 : 0);
    const roadBonus = onRoad(pl.x, pl.y) ? 1 : 0.62;
    const fuelOk = v.fuel === null || v.fuel > 0;
    if (up && fuelOk) v.speed += v.accel * dt;
    else if (down) v.speed -= (v.speed > 8 ? 520 : 190) * dt;
    else v.speed -= v.speed * 0.55 * dt;
    if (hurry) v.speed -= v.speed * 2.4 * dt;
    v.speed = Math.max(-130, Math.min(v.topSpeed * roadBonus, v.speed));
    if (Math.abs(v.speed) > 4) {
      v.angle += steer * dt * (v.id === 'bicycle' ? 2.5 : 1.85) * Math.sign(v.speed)
        * Math.min(1, Math.abs(v.speed) / 150 + 0.35);
    }
    if (v.fuel !== null && Math.abs(v.speed) > 10) v.fuel = Math.max(0, v.fuel - dt * 0.55);
    pl.x += Math.cos(v.angle) * v.speed * dt;
    pl.y += Math.sin(v.angle) * v.speed * dt;
    pl.angle = v.angle;
    pl.facing = Math.cos(v.angle) >= 0 ? 1 : -1;
    pl.moving = Math.abs(v.speed) > 12;
    pl.phase += dt * Math.abs(v.speed) * 0.03;
    state.speedKmh = Math.abs(v.speed) * 0.16;
    const hit = collide(state.city.solids, pl.x, pl.y, v.id === 'pickup' ? 30 : 20);
    if (Math.hypot(hit.x - pl.x, hit.y - pl.y) > 3 && Math.abs(v.speed) > 150 && state.bumpCooldown <= 0) {
      state.bumps++;
      state.bumpCooldown = 1.2;
      sfx.bump();
      toast(state.carrying && state.task?.kind === 'fragile'
        ? 'Careful — that parcel is fragile!' : 'A solid thump. The atlas forgives you.', 2.2);
      v.speed *= 0.35;
    }
    pl.x = hit.x; pl.y = hit.y;
    v.x = pl.x; v.y = pl.y;
    setEngine(v.id === 'bicycle' ? null : v.id, Math.abs(v.speed) / v.topSpeed);
  } else {
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const len = Math.hypot(dx, dy);
    pl.moving = len > 0;
    if (pl.moving) {
      dx /= len; dy /= len;
      const running = hurry && state.stamina > 2;
      const speed = (running ? 292 : 188) * (onRoad(pl.x, pl.y) ? 1.08 : 1);
      pl.x += dx * speed * dt;
      pl.y += dy * speed * dt;
      pl.angle = Math.atan2(dy, dx);
      pl.facing = dx !== 0 ? Math.sign(dx) : pl.facing;
      pl.phase += dt * (running ? 13 : 9.5);
      state.stamina = Math.max(0, state.stamina - (running ? 15 : -6) * dt);
      state.speedKmh = speed * 0.045;
      state.stepTimer -= dt;
      if (state.stepTimer <= 0) { sfx.step(running); state.stepTimer = running ? 0.3 : 0.42; }
    } else {
      state.stamina = Math.min(100, state.stamina + 13 * dt);
      state.speedKmh = 0;
      pl.phase += dt * 2;
    }
    const hit = collide(state.city.solids, pl.x, pl.y, 15);
    pl.x = hit.x; pl.y = hit.y;
  }

  pl.x = Math.max(36, Math.min(WORLD.w - 36, pl.x));
  pl.y = Math.max(36, Math.min(WORLD.h - 36, pl.y));
  if (inWater(pl.x, pl.y) && !onRoad(pl.x, pl.y)) {
    pl.x = beforeX; pl.y = beforeY;
    if (state.riding) state.riding.speed *= 0.4;
  }
  state.distanceKm += Math.hypot(pl.x - beforeX, pl.y - beforeY) / 1000;
  state.bumpCooldown = Math.max(0, state.bumpCooldown - dt);

  state.district = districtAt(pl.x, pl.y);
  if (state.district.id !== lastDistrictId) {
    lastDistrictId = state.district.id;
    banner(state.district.name);
    toast(state.district.note);
  }
  for (const l of LANDMARKS) {
    if (!state.stamps.has(l.id) && Math.hypot(l.x - pl.x, l.y - pl.y) < 165) {
      state.stamps.add(l.id);
      state.coins += 12;
      toast(`Atlas stamp: ${l.name} ✦ +12 salt-coins (${state.stamps.size}/18)`, 4.6);
      sfx.stamp();
      saveProgress();
    }
  }
  for (const shell of state.city.shells) {
    if (!shell.taken && Math.hypot(shell.x - pl.x, shell.y - pl.y) < 36) {
      shell.taken = true;
      state.shellsFound++;
      state.coins += 5;
      toast(`A tide shell for the collection (${state.shellsFound}/24) +5`, 3);
      sfx.shell();
      saveProgress();
    }
  }
  if (state.waypoint && Math.hypot(state.waypoint.x - pl.x, state.waypoint.y - pl.y) < 46) {
    state.waypoint = null;
    toast('Waypoint reached.');
    refreshRoute();
  }
}

function updateCity(dt) {
  for (const w of state.city.walkers) {
    if (w.wait > 0) { w.wait -= dt; continue; }
    if (!w.tx || Math.hypot(w.tx - w.x, w.ty - w.y) < 12) {
      w.tx = w.home.x + (Math.random() - 0.5) * 340;
      w.ty = w.home.y + (Math.random() - 0.5) * 260;
      w.wait = Math.random() * 2.4;
      continue;
    }
    const d = Math.hypot(w.tx - w.x, w.ty - w.y);
    w.x += ((w.tx - w.x) / d) * w.speed * dt;
    w.y += ((w.ty - w.y) / d) * w.speed * dt;
    w.phase += dt * 8;
  }
  for (const car of state.city.traffic) {
    car.pos += car.dir * car.speed * dt;
    const limit = car.vertical ? WORLD.h : WORLD.w - 120;
    if (car.pos > limit + 60) car.pos = -60;
    if (car.pos < -60) car.pos = limit + 60;
  }
  for (const boat of state.city.boats) {
    boat.t += boat.dir * boat.speed * dt;
    if (boat.t > 1.04) boat.t = -0.04;
    if (boat.t < -0.04) boat.t = 1.04;
  }
  for (const bird of state.city.birds) {
    bird.x += bird.speed * dt;
    bird.y += Math.sin(state.time + bird.phase) * 9 * dt;
    if (bird.x > WORLD.w + 80) { bird.x = -80; bird.y = Math.random() * 800; }
  }
}

function updatePrompt() {
  const pl = state.player;
  state.prompt = null;
  if (state.screen !== 'play') return;
  if (state.riding) {
    const fuel = FUEL_STATIONS.find((f) => Math.hypot(f.x - pl.x, f.y - pl.y) < 110);
    state.prompt = fuel && state.riding.fuel !== null && state.riding.fuel < 96
      ? `E — refuel at ${fuel.name}` : `E — park the ${state.riding.name}`;
    return;
  }
  if (state.task) {
    const want = counterById(state.carrying ? state.task.to : state.task.from);
    if (Math.hypot(want.x - pl.x, want.y - pl.y) < 92) {
      state.prompt = state.carrying ? `E — deliver to ${want.keeper}` : `E — collect from ${want.keeper}`;
      return;
    }
  }
  const v = state.vehicles.find((veh) => Math.hypot(veh.x - pl.x, veh.y - pl.y) < 78);
  if (v) { state.prompt = `E — ride the ${v.name}`; return; }
  const c = COUNTERS.find((counter) => Math.hypot(counter.x - pl.x, counter.y - pl.y) < 92);
  if (c) state.prompt = `E — talk to ${c.keeper}`;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  state.time += dt;
  updateSky(dt);
  if (state.screen === 'play') updatePlayer(dt);
  updateCity(dt);
  state.routeTimer -= dt;
  if (state.routeTimer <= 0) { refreshRoute(); state.routeTimer = 0.7; }
  updatePrompt();

  const lookX = ((state.mouse.x / view.w) - 0.5) * 90;
  const lookY = ((state.mouse.y / view.h) - 0.5) * 60;
  const targetZoom = state.riding ? Math.min(view.zoom, 0.86) : view.zoom;
  view.camX += ((state.player.x + lookX) - view.camX) * Math.min(1, dt * 5);
  view.camY += ((state.player.y + lookY) - view.camY) * Math.min(1, dt * 5);
  view.zoom += (targetZoom - view.zoom) * Math.min(1, dt * 2);

  drawWorld(ctx, state);
  drawSkyAndWeather(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else {
    drawHud(ctx, state);
    if (state.screen === 'map') drawFullMap(ctx, state);
    if (state.screen === 'board') drawBoard(ctx, state);
    if (state.screen === 'journal') drawJournal(ctx, state);
  }
}

function openBoard() {
  state.board = offerBoard(state.tasks, state.player.x, state.player.y);
  state.boardIndex = 0;
  state.screen = 'board';
  sfx.ui();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  ensureAudio();
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) {
    state.screen = 'play';
    toast('First delivery aboard: follow the golden Route Ribbon.');
    return;
  }
  if (key === 'm' || key === 'tab') {
    event.preventDefault();
    state.screen = state.screen === 'map' ? 'play' : 'map';
    sfx.ui();
    return;
  }
  if (key === 't') {
    if (state.screen === 'board') state.screen = 'play'; else openBoard();
    return;
  }
  if (key === 'j') {
    state.screen = state.screen === 'journal' ? 'play' : 'journal';
    sfx.ui();
    return;
  }
  if (key === 'escape') { state.screen = 'play'; return; }
  if (state.screen === 'board') {
    if (key === 'arrowdown' || key === 's') state.boardIndex = Math.min(state.board.length - 1, state.boardIndex + 1);
    if (key === 'arrowup' || key === 'w') state.boardIndex = Math.max(0, state.boardIndex - 1);
    if (key === 'enter' && state.board[state.boardIndex]) {
      acceptTask(state.board[state.boardIndex]);
      state.screen = 'play';
    }
    if (['1', '2', '3'].includes(key) && state.board[Number(key) - 1]) {
      acceptTask(state.board[Number(key) - 1]);
      state.screen = 'play';
    }
    return;
  }
  if (key === 'e' && state.screen === 'play') interact();
  if (key === 'h' && state.screen === 'play') {
    if (state.riding && state.riding.id !== 'bicycle') sfx.horn(); else sfx.bell();
    for (const w of state.city.walkers) {
      if (Math.hypot(w.x - state.player.x, w.y - state.player.y) < 130) {
        w.tx = w.x + (w.x - state.player.x) * 1.6;
        w.ty = w.y + (w.y - state.player.y) * 1.6;
        w.wait = 0;
      }
    }
  }
  if (key === 'n') toast(toggleMute() ? 'Sound off.' : 'Sound on.');
  keys.add(key);
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

canvas.addEventListener('mousemove', (event) => {
  const r = canvas.getBoundingClientRect();
  state.mouse.x = ((event.clientX - r.left) / r.width) * view.w;
  state.mouse.y = ((event.clientY - r.top) / r.height) * view.h;
});
canvas.addEventListener('click', () => {
  ensureAudio();
  if (state.screen === 'title') {
    state.screen = 'play';
    toast('First delivery aboard: follow the golden Route Ribbon.');
    return;
  }
  if (state.screen === 'map' && state.mapTransform) {
    const { sx, sy } = state.mapTransform;
    // Invert the parchment transform by probing its two axes.
    const x0 = sx(0), x1 = sx(WORLD.w), y0 = sy(0), y1 = sy(WORLD.h);
    const wx = ((state.mouse.x - x0) / (x1 - x0)) * WORLD.w;
    const wy = ((state.mouse.y - y0) / (y1 - y0)) * WORLD.h;
    if (wx > 0 && wx < WORLD.w && wy > 0 && wy < WORLD.h) {
      state.waypoint = { x: wx, y: wy };
      toast('Waypoint pinned on the atlas.');
      refreshRoute();
      sfx.ui();
    }
  }
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  view.zoom = Math.max(0.6, Math.min(1.35, view.zoom * (event.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// ---- opening position and screenshot staging ------------------------------
loadProgress();
const firstTask = state.tasks.find((t) => t.from === 'depot-desk' && !t.done)
  || offerBoard(state.tasks, state.player.x, state.player.y)[0];
if (firstTask) {
  state.task = firstTask;
  state.carrying = true; // the depot hands you a parcel as the game opens
  state.taskStartedAt = 0;
}
refreshRoute();

if (shot) {
  state.screen = 'play';
  state.coins = 148;
  state.stamps = new Set(['depot', 'watertower', 'clocktower', 'ferris', 'dome', 'windmill']);
  state.shellsFound = 7;
  state.tasksDone = 9;
  if (shot === 'cover') {
    state.player.x = 1176; state.player.y = 1564; state.player.facing = 1;
    state.clockMinutes = 10 * 60 + 20; state.weather = 'clear';
    view.zoom = 0.9;
  } else if (shot === 'map') {
    state.player.x = 1240; state.player.y = 1440;
    state.screen = 'map';
    view.zoom = 0.9;
  } else if (shot === 'drive') {
    const pickup = state.vehicles.find((v) => v.id === 'pickup');
    pickup.x = 1880; pickup.y = 1120; pickup.angle = -Math.PI / 2; pickup.speed = 330;
    state.riding = pickup;
    state.player.x = pickup.x; state.player.y = pickup.y;
    state.clockMinutes = 18 * 60 + 24; state.weather = 'clear';
    view.zoom = 0.95;
  } else if (shot === 'dusk') {
    state.player.x = 1978; state.player.y = 1438; state.player.facing = 1;
    state.clockMinutes = 19 * 60 + 12; state.weather = 'rain';
    view.zoom = 0.92;
  }
  view.camX = state.player.x;
  view.camY = state.player.y;
  state.district = districtAt(state.player.x, state.player.y);
  lastDistrictId = state.district.id;
  state.toast = null; state.banner = null;
  refreshRoute();
  updateSky(0);
}

requestAnimationFrame(frame);
