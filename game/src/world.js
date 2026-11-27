// The level: a tile map parsed into walls, hiding spots, pickups, hazards
// and the exit, plus the geometry questions the farmer and turkey ask it:
// is a tile solid, does a wall block the line of sight, is a point hidden.
import { COLS, ROWS, TILE } from './config.js';

export function loadLevel(def) {
  const walls = [];
  const hides = []; // {x, y, w, h, kind: 'hay' | 'bush'}
  const pickups = []; // {x, y, kind: 'corn' | 'feather' | 'pie', taken}
  let start = { x: TILE * 1.5, y: TILE * 1.5 };
  let exit = { x: TILE * 22.5, y: TILE * 13.5 };
  let oven = null; // {x, y, w, h} in px
  let knifeTrack = null; // {y, fromX, toX} in px
  const grid = [];

  for (let r = 0; r < ROWS; r++) {
    const row = def.map[r];
    const grow = [];
    for (let c = 0; c < COLS; c++) {
      const ch = row[c];
      grow.push(ch === '#');
      if (ch === '#') walls.push({ c, r });
      if (ch === 'H' || ch === 'B') {
        hides.push({ x: c * TILE, y: r * TILE, w: TILE, h: TILE, kind: ch === 'H' ? 'hay' : 'bush' });
      }
      if (ch === 'C') pickups.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, kind: 'corn', taken: false });
      if (ch === 'F') pickups.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, kind: 'feather', taken: false });
      if (ch === 'P') pickups.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, kind: 'pie', taken: false });
      if (ch === 'S') start = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
      if (ch === 'E') exit = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
    }
    grid.push(grow);
  }

  // Oven: the 'O' tiles form one rectangle.
  let minC = COLS;
  let maxC = -1;
  let minR = ROWS;
  let maxR = -1;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (def.map[r][c] === 'O') {
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
      }
    }
  }
  if (maxC >= 0) {
    oven = {
      x: minC * TILE,
      y: minR * TILE,
      w: (maxC - minC + 1) * TILE,
      h: (maxR - minR + 1) * TILE,
    };
  }
  if (def.knifeTrack) {
    knifeTrack = {
      y: def.knifeTrack.row * TILE + TILE / 2,
      fromX: def.knifeTrack.fromCol * TILE + TILE / 2,
      toX: def.knifeTrack.toCol * TILE + TILE / 2,
    };
  }

  function isWallTile(c, r) {
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
    return grid[r][c];
  }

  // Circle vs tile walls: true when the circle at (x, y) with radius rad is clear.
  function circleClear(x, y, rad) {
    const c0 = Math.floor((x - rad) / TILE);
    const c1 = Math.floor((x + rad) / TILE);
    const r0 = Math.floor((y - rad) / TILE);
    const r1 = Math.floor((y + rad) / TILE);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (!isWallTile(c, r)) continue;
        const nx = Math.max(c * TILE, Math.min(x, c * TILE + TILE));
        const ny = Math.max(r * TILE, Math.min(y, r * TILE + TILE));
        const dx = x - nx;
        const dy = y - ny;
        if (dx * dx + dy * dy < rad * rad) return false;
      }
    }
    return true;
  }

  // Move a circle with axis separation so it slides along walls.
  function moveCircle(pos, dx, dy, rad) {
    let nx = pos.x + dx;
    if (!circleClear(nx, pos.y, rad)) nx = pos.x;
    let ny = pos.y + dy;
    if (!circleClear(nx, ny, rad)) ny = pos.y;
    return { x: nx, y: ny };
  }

  // Line of sight: sample the segment; a wall tile anywhere on it blocks.
  function hasLineOfSight(ax, ay, bx, by) {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const y = ay + (by - ay) * t;
      if (isWallTile(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
    }
    return true;
  }

  function hideAt(x, y) {
    for (const h of hides) {
      if (x >= h.x + 4 && x <= h.x + h.w - 4 && y >= h.y + 4 && y <= h.y + h.h - 4) return h;
    }
    return null;
  }

  // BFS path over open tiles: tile-center waypoints from (fromX, fromY) to
  // (toX, toY). The oven counts as blocked for pathing. If the destination
  // tile itself is solid, the nearest open tile to it is used instead, so a
  // target next to a wall never yields an empty path.
  function findPath(fromX, fromY, toX, toY) {
    const blocked = (c, r) => {
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
      return grid[r][c] || def.map[r][c] === 'O';
    };
    let tc = Math.floor(toX / TILE);
    let tr = Math.floor(toY / TILE);
    if (blocked(tc, tr)) {
      // Spiral out from the destination until an open tile is found.
      let found = false;
      for (let ring = 1; ring <= 4 && !found; ring++) {
        for (let dc = -ring; dc <= ring && !found; dc++) {
          for (let dr = -ring; dr <= ring && !found; dr++) {
            if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
            if (!blocked(tc + dc, tr + dr)) {
              tc += dc;
              tr += dr;
              found = true;
            }
          }
        }
      }
      if (!found) return [];
    }
    const sc = Math.floor(fromX / TILE);
    const sr = Math.floor(fromY / TILE);
    const key = (c, r) => `${c},${r}`;
    const prev = new Map();
    const queue = [[sc, sr]];
    prev.set(key(sc, sr), null);
    while (queue.length) {
      const [c, r] = queue.shift();
      if (c === tc && r === tr) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc;
        const nr = r + dr;
        if (blocked(nc, nr) || prev.has(key(nc, nr))) continue;
        prev.set(key(nc, nr), [c, r]);
        queue.push([nc, nr]);
      }
    }
    if (!prev.has(key(tc, tr))) return [];
    const tiles = [];
    let cur = [tc, tr];
    while (cur) {
      tiles.unshift(cur);
      cur = prev.get(key(cur[0], cur[1]));
    }
    if (tiles.length && tiles[0][0] === sc && tiles[0][1] === sr) tiles.shift();
    return tiles.map(([c, r]) => ({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 }));
  }

  return {
    def,
    grid,
    walls,
    hides,
    pickups,
    start,
    exit,
    oven,
    knifeTrack,
    isWallTile,
    circleClear,
    moveCircle,
    findPath,
    hasLineOfSight,
    hideAt,
  };
}

// Flood fill from the start tile over open ground: every pickup and the exit
// must be reachable, or the level cannot be finished. Used by the playtest.
export function reachableCells(def) {
  const seen = new Set();
  let sx = 1;
  let sy = 1;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (def.map[r][c] === 'S') {
        sx = c;
        sy = r;
      }
    }
  }
  const queue = [[sx, sy]];
  seen.add(`${sx},${sy}`);
  while (queue.length) {
    const [c, r] = queue.pop();
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      if (seen.has(`${nc},${nr}`)) continue;
      const ch = def.map[nr][nc];
      if (ch === '#' || ch === 'O') continue;
      seen.add(`${nc},${nr}`);
      queue.push([nc, nr]);
    }
  }
  return seen;
}
