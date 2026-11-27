// The farmer: patrols waypoints, watches a vision cone, and chases the turkey
// once he is sure of what he saw. States: patrol, suspicious, chase, search,
// return. The turkey is invisible to him while hidden in hay or a bush.
import { TILE, TUNING } from './config.js';

export function createFarmer(level, def) {
  const waypoints = def.waypoints.map(([c, r]) => ({
    x: c * TILE + TILE / 2,
    y: r * TILE + TILE / 2,
  }));
  const farmer = {
    x: waypoints[0].x,
    y: waypoints[0].y,
    angle: 0, // facing direction, radians
    state: 'patrol',
    waypointIndex: 1,
    alert: 0, // 0..100, full means chase
    lastSeen: null, // {x, y} where the turkey was last seen
    unseenTime: 0,
    stateTime: 0,
    speed: def.farmerSpeed,
    visionRange: def.visionRange,
    searchSpots: [],
    path: [], // BFS waypoints to the current destination, tile centers
    pathDest: null, // {x, y} the path was computed for
  };

  function angleTo(tx, ty) {
    return Math.atan2(ty - farmer.y, tx - farmer.x);
  }

  function turnTowards(target, dt, rate) {
    let diff = target - farmer.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const step = rate * dt;
    if (Math.abs(diff) <= step) {
      farmer.angle = target;
      return true;
    }
    farmer.angle += Math.sign(diff) * step;
    return false;
  }

  function moveTowards(tx, ty, speed, dt) {
    const dx = tx - farmer.x;
    const dy = ty - farmer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) return true;
    const step = Math.min(dist, speed * dt);
    const nx = farmer.x + (dx / dist) * step;
    const ny = farmer.y + (dy / dist) * step;
    const moved = level.moveCircle({ x: farmer.x, y: farmer.y }, nx - farmer.x, ny - farmer.y, 18);
    farmer.x = moved.x;
    farmer.y = moved.y;
    return dist <= step + 2;
  }

  // Wall-aware steering: follow a BFS path to (tx, ty) instead of walking
  // straight at it. Straight-line steering gets the farmer permanently stuck
  // on any patrol leg that crosses a wall (level 1's (6,12)->(6,2) leg runs
  // through the fence block at cols 6-9, rows 6-7, and he would press against
  // it forever). Returns true when close enough to count as arrived. The
  // farmer faces the path node he is walking to, or (faceX, faceY) when the
  // caller wants him to watch something else (the turkey, in a chase).
  function goTo(tx, ty, speed, dt, faceX, faceY, turnRate = 5) {
    const lastNode = farmer.path[farmer.path.length - 1];
    const stale =
      !farmer.pathDest ||
      Math.hypot(tx - farmer.pathDest.x, ty - farmer.pathDest.y) > 24 ||
      !lastNode ||
      Math.hypot(tx - lastNode.x, ty - lastNode.y) > 30;
    if (stale || farmer.path.length === 0) {
      farmer.path = level.findPath(farmer.x, farmer.y, tx, ty);
      farmer.pathDest = { x: tx, y: ty };
    }
    const node = farmer.path[0];
    if (!node) return Math.hypot(tx - farmer.x, ty - farmer.y) < 10;
    turnTowards(angleTo(faceX ?? node.x, faceY ?? node.y), dt, turnRate);
    if (
      moveTowards(node.x, node.y, speed, dt) ||
      Math.hypot(node.x - farmer.x, node.y - farmer.y) < 10
    ) {
      farmer.path.shift();
    }
    return farmer.path.length === 0 && Math.hypot(tx - farmer.x, ty - farmer.y) < 12;
  }

  // Can the farmer see the turkey right now? Hidden turkeys are invisible,
  // and walls block the line of sight.
  function canSee(turkey) {
    if (turkey.hidden) return false;
    const dx = turkey.x - farmer.x;
    const dy = turkey.y - farmer.y;
    const dist = Math.hypot(dx, dy);
    if (dist > farmer.visionRange) return false;
    const target = Math.atan2(dy, dx);
    let diff = target - farmer.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > TUNING.visionHalfAngle) return false;
    return level.hasLineOfSight(farmer.x, farmer.y, turkey.x, turkey.y);
  }

  function update(dt, turkey, audio) {
    farmer.stateTime += dt;
    const seen = canSee(turkey);
    const dist = Math.hypot(turkey.x - farmer.x, turkey.y - farmer.y);

    // Sprinting is loud: the farmer turns suspicious when it is close.
    const heardSprint = turkey.sprinting && dist < TUNING.alertSprintHear && !turkey.hidden;

    if (seen) {
      // Closer turkeys fill the alert meter faster.
      const closeness = 1 - dist / (farmer.visionRange + 1);
      farmer.alert = Math.min(100, farmer.alert + TUNING.alertFill * (0.55 + 0.75 * closeness) * dt);
      farmer.lastSeen = { x: turkey.x, y: turkey.y };
      farmer.unseenTime = 0;
    } else {
      farmer.alert = Math.max(0, farmer.alert - TUNING.alertDecay * dt);
      farmer.unseenTime += dt;
    }

    if (farmer.state !== 'chase' && farmer.alert >= 100 && seen) {
      farmer.state = 'chase';
      farmer.stateTime = 0;
      audio.spotted();
    } else if (farmer.state === 'patrol' && heardSprint && farmer.alert < 40) {
      farmer.alert = Math.max(farmer.alert, 40);
      farmer.state = 'suspicious';
      farmer.stateTime = 0;
      farmer.lastSeen = { x: turkey.x, y: turkey.y };
      audio.alert();
    }

    if (farmer.state === 'patrol') {
      const wp = waypoints[farmer.waypointIndex];
      if (goTo(wp.x, wp.y, farmer.speed, dt, undefined, undefined, 2.6)) {
        farmer.waypointIndex = (farmer.waypointIndex + 1) % waypoints.length;
      }
    } else if (farmer.state === 'suspicious') {
      // Turn to face the sound, pause, then walk over to look.
      if (farmer.lastSeen) turnTowards(angleTo(farmer.lastSeen.x, farmer.lastSeen.y), dt, 4.5);
      if (farmer.stateTime > TUNING.suspiciousTime) {
        farmer.state = 'search';
        farmer.stateTime = 0;
        farmer.searchSpots = farmer.lastSeen ? [farmer.lastSeen] : [];
      }
    } else if (farmer.state === 'chase') {
      if (farmer.lastSeen) {
        // Face the turkey while the path takes him around walls to it.
        goTo(farmer.lastSeen.x, farmer.lastSeen.y, TUNING.farmerChase, dt, farmer.lastSeen.x, farmer.lastSeen.y, 7);
      }
      if (!seen && farmer.unseenTime > TUNING.chaseLoseTime) {
        farmer.state = 'search';
        farmer.stateTime = 0;
        // Search around the last-seen spot: a few nearby offsets.
        farmer.searchSpots = [];
        if (farmer.lastSeen) {
          for (const [dx, dy] of [[0, 0], [60, 0], [-60, 0], [0, 60], [0, -60]]) {
            farmer.searchSpots.push({ x: farmer.lastSeen.x + dx, y: farmer.lastSeen.y + dy });
          }
        }
      }
    } else if (farmer.state === 'search') {
      const spot = farmer.searchSpots[0];
      if (spot) {
        if (goTo(spot.x, spot.y, TUNING.farmerSearch, dt)) {
          farmer.searchSpots.shift();
          farmer.stateTime = 0;
        }
      }
      if (farmer.searchSpots.length === 0 || farmer.stateTime > TUNING.searchTime + 2) {
        farmer.state = 'return';
        farmer.stateTime = 0;
      }
    } else if (farmer.state === 'return') {
      // Walk back to the nearest waypoint, then resume the patrol.
      let best = 0;
      let bestDist = Infinity;
      waypoints.forEach((wp, i) => {
        const d = Math.hypot(wp.x - farmer.x, wp.y - farmer.y);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      const wp = waypoints[best];
      if (goTo(wp.x, wp.y, farmer.speed, dt, undefined, undefined, 3.5)) {
        farmer.waypointIndex = (best + 1) % waypoints.length;
        farmer.state = 'patrol';
        farmer.stateTime = 0;
      }
    }
  }

  return { farmer, update, canSee };
}
