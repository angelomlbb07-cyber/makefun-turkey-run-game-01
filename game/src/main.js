// FEATHER & FLEE — game loop and state machine.
// States: title -> playing -> levelclear -> playing ... -> escaped | caught.
// The loop is a fixed timestep with a render every frame; the turkey, the
// farmer, the hazards and the pickups all update from here.
import { LEVELS, TILE, TUNING, VIEW_W, VIEW_H } from './config.js';
import { makeRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { loadLevel } from './world.js';
import { createFarmer } from './farmer.js';
import { createTurkey } from './turkey.js';
import { createRenderer } from './render.js';
import { parseShot, applyShot, exposeDebug } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput();
input.attach(canvas);
const audio = createAudio();
const renderer = createRenderer(canvas);
const { shot, seed } = parseShot();
const random = makeRandom(seed);

const game = {
  state: 'title',
  score: 0,
  levelIndex: 0,
  level: null,
  turkey: null,
  farmer: null,
  knife: null, // {x, y, fromX, toX, dir} — the sliding carving knife, level 3
  levelTime: 0,
  lastBonus: 0,
  levelsCleared: 0,
  time: 0,
  pausedFrom: null,
};

function loadLevelIntoGame(index) {
  const def = LEVELS[index];
  game.levelIndex = index;
  game.level = loadLevel(def);
  const turkeyApi = createTurkey(game.level);
  game.turkey = turkeyApi.turkey;
  game.turkeyApi = turkeyApi;
  const farmerApi = createFarmer(game.level, def);
  game.farmer = farmerApi.farmer;
  game.farmerApi = farmerApi;
  game.levelTime = 0;
  game.knife = null;
  if (game.level.knifeTrack) {
    game.knife = {
      x: game.level.knifeTrack.fromX,
      y: game.level.knifeTrack.y,
      fromX: game.level.knifeTrack.fromX,
      toX: game.level.knifeTrack.toX,
      dir: 1,
    };
  }
}

game.loadLevel = loadLevelIntoGame;

function resetGame() {
  game.score = 0;
  game.levelsCleared = 0;
  loadLevelIntoGame(0);
  game.state = 'playing';
}

function startLevel(index) {
  loadLevelIntoGame(index);
  game.state = 'playing';
}

function rectHit(px, py, pr, rect) {
  const nx = Math.max(rect.x, Math.min(px, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(py, rect.y + rect.h));
  const dx = px - nx;
  const dy = py - ny;
  return dx * dx + dy * dy < pr * pr;
}

function updatePlaying(dt) {
  game.levelTime += dt;
  const t = game.turkey;

  game.turkeyApi.update(dt, input, audio);
  // Staged screenshots freeze the farmer in his posed spot (shots.js), so the
  // pose the photo needs survives until the shutter. Real play never freezes.
  if (!game.frozen) game.farmerApi.update(dt, t, audio);

  // The carving knife slides along its track (level 3).
  if (game.knife) {
    const k = game.knife;
    k.x += k.dir * TUNING.knifeSpeed * dt;
    if (k.x >= k.toX) {
      k.x = k.toX;
      k.dir = -1;
    }
    if (k.x <= k.fromX) {
      k.x = k.fromX;
      k.dir = 1;
    }
    // Touching the blade costs a life.
    if (Math.abs(t.x - k.x) < 46 && Math.abs(t.y - k.y) < 14) {
      if (game.turkeyApi.loseLife(audio, 'knife')) {
        game.state = 'caught';
        audio.gameOver();
        return;
      }
    }
  }

  // The oven burns anyone standing on it (level 3).
  const oven = game.level.oven;
  if (oven) {
    if (rectHit(t.x, t.y, t.radius, oven)) {
      t.ovenTime += dt;
      if (t.ovenTime > TUNING.ovenGrace) {
        t.ovenTime = 0;
        if (game.turkeyApi.loseLife(audio, 'burn')) {
          game.state = 'caught';
          audio.gameOver();
          return;
        }
      }
    } else {
      t.ovenTime = 0;
    }
  }

  // Caught by the farmer: he has to touch the turkey.
  const f = game.farmer;
  const caughtDist = Math.hypot(t.x - f.x, t.y - f.y);
  if (f.state === 'chase' && caughtDist < TUNING.catchRadius + 8) {
    if (game.turkeyApi.loseLife(audio, 'caught')) {
      game.state = 'caught';
      audio.gameOver();
      return;
    }
    // After being caught the farmer goes back to his patrol.
    f.state = 'return';
    f.stateTime = 0;
    f.alert = 0;
  }

  // Pickups.
  for (const p of game.level.pickups) {
    if (p.taken) continue;
    if (Math.hypot(t.x - p.x, t.y - p.y) < 26) {
      p.taken = true;
      if (p.kind === 'corn') {
        game.score += TUNING.cornScore;
        audio.pickup();
      } else if (p.kind === 'feather') {
        game.score += TUNING.featherScore;
        audio.feather();
      } else {
        if (t.lives < 3) t.lives += 1;
        else game.score += TUNING.pieScore;
        audio.feather();
      }
    }
  }

  // Reached the exit: level clear, time bonus, next level or escape.
  const exit = game.level.exit;
  if (Math.hypot(t.x - exit.x, t.y - exit.y) < 30) {
    const bonus = Math.max(0, Math.round((LEVELS[game.levelIndex].par - game.levelTime) * TUNING.levelTimeBonus));
    game.lastBonus = bonus;
    game.score += bonus;
    game.levelsCleared = game.levelIndex + 1;
    audio.levelClear();
    if (game.levelIndex + 1 >= LEVELS.length) {
      game.state = 'escaped';
      audio.escaped();
    } else {
      game.state = 'levelclear';
    }
  }
}

function update(dt) {
  game.time += dt;
  if (input.wasPressed('KeyM')) {
    const muted = audio.toggleMute();
    document.getElementById('mute').textContent = muted ? 'Unmute (M)' : 'Mute (M)';
  }

  if (game.state === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.consumeClick()) {
      audio.unlock();
      audio.gobble();
      resetGame();
    }
    return;
  }

  if (game.state === 'playing') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      game.pausedFrom = 'playing';
      game.state = 'paused';
      return;
    }
    updatePlaying(dt);
    return;
  }

  if (game.state === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      game.state = game.pausedFrom || 'playing';
    }
    return;
  }

  if (game.state === 'levelclear') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.consumeClick()) {
      audio.gobble();
      startLevel(game.levelIndex + 1);
    }
    return;
  }

  if (game.state === 'escaped' || game.state === 'caught') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.consumeClick()) {
      audio.gobble();
      resetGame();
    }
  }
}

// Fixed timestep: the simulation advances in 1/60 s steps, the render every frame.
let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  input.beginFrame();
  while (acc >= STEP) {
    update(STEP);
    acc -= STEP;
  }
  renderer.render(game, game.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Ambient detail: a few drifting leaves, seeded so screenshots are stable.
void random;
loadLevelIntoGame(0);
if (!applyShot(game, shot)) {
  game.state = 'title';
}
exposeDebug(game);
document.getElementById('mute').addEventListener('click', () => {
  const muted = audio.toggleMute();
  document.getElementById('mute').textContent = muted ? 'Unmute (M)' : 'Mute (M)';
});
requestAnimationFrame(frame);
