// Staged states for the screenshots, and a read-only debug handle the
// headless playtest uses to steer the turkey and read the game state.
// ?shot=start  title screen
// ?shot=play   level 2, mid-chase: alert high, farmer closing in
// ?shot=hide   level 1, turkey hidden in a hay bale while the farmer patrols past
// ?shot=end    escaped end screen with a final score
// ?seed=N      seeds the ambient randomness (default 1)
import { LEVELS } from './config.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || null,
    seed: Number(params.get('seed') || 1),
  };
}

// Put the game into the staged state a screenshot needs. Returns true when a
// shot was staged (the caller then skips the title screen).
export function applyShot(game, shot) {
  if (!shot) return false;
  if (shot === 'start') {
    game.state = 'title';
    return true;
  }
  if (shot === 'play') {
    game.loadLevel(1);
    game.state = 'playing';
    game.frozen = true;
    // Turkey mid-map on an open corridor, farmer close behind on the same
    // row with a clear line of sight, so the alert meter stays high.
    game.turkey.x = 520;
    game.turkey.y = 220;
    game.turkey.facing = -Math.PI / 4;
    game.farmer.x = 360;
    game.farmer.y = 220;
    game.farmer.angle = 0;
    game.farmer.state = 'chase';
    game.farmer.alert = 88;
    game.farmer.lastSeen = { x: 520, y: 220 };
    game.score = 1250;
    game.turkey.stamina = 55;
    return true;
  }
  if (shot === 'hide') {
    game.loadLevel(0);
    game.state = 'playing';
    game.frozen = true;
    // Turkey tucked inside the hay bale at tile (5, 2); the farmer patrols
    // just below it, his cone sweeping up over the bale, unable to see in.
    game.turkey.x = 5 * 40 + 20;
    game.turkey.y = 2 * 40 + 20;
    game.turkey.facing = Math.PI;
    game.turkey.hidden = true;
    game.turkey.hideKind = 'hay';
    game.farmer.x = 300;
    game.farmer.y = 230;
    game.farmer.angle = Math.atan2(100 - 230, 220 - 300);
    game.farmer.state = 'patrol';
    game.farmer.alert = 0;
    game.score = 350;
    return true;
  }
  if (shot === 'end') {
    game.loadLevel(2);
    game.state = 'escaped';
    game.frozen = true;
    game.score = 4860;
    game.levelsCleared = 3;
    return true;
  }
  return false;
}

// Read-only state for the headless playtest: it reads positions and drives
// keys, it never changes the game on its own. (The staged states above are
// visual-only: they do not change score, lives or level progress.)
export function exposeDebug(game) {
  window.__feather = {
    get state() {
      return game.state;
    },
    get score() {
      return game.score;
    },
    get level() {
      return game.levelIndex;
    },
    get lives() {
      return game.turkey.lives;
    },
    get turkey() {
      return { x: game.turkey.x, y: game.turkey.y, hidden: game.turkey.hidden };
    },
    get farmer() {
      return { x: game.farmer.x, y: game.farmer.y, state: game.farmer.state, alert: game.farmer.alert, angle: game.farmer.angle };
    },
    get exit() {
      return { x: game.level.exit.x, y: game.level.exit.y };
    },
    get levelName() {
      return LEVELS[game.levelIndex].name;
    },
    // Extra internals for the headless playtest's diagnostics.
    get debug() {
      return {
        time: game.time,
        frozen: !!game.frozen,
        farmer: {
          waypointIndex: game.farmer.waypointIndex,
          speed: game.farmer.speed,
          stateTime: game.farmer.stateTime,
          lastSeen: game.farmer.lastSeen,
          searchSpots: game.farmer.searchSpots,
        },
      };
    },
  };
}
