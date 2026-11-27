// The turkey: moves with WASD/arrows, sprints on Shift (stamina), hides in
// hay bales and bushes, and loses a life when caught, burned or sliced.
import { TUNING } from './config.js';

export function createTurkey(level) {
  const turkey = {
    x: level.start.x,
    y: level.start.y,
    radius: 15,
    facing: 0,
    moving: false,
    sprinting: false,
    stamina: TUNING.staminaMax,
    hidden: false,
    hideKind: null,
    lives: TUNING.startLives,
    invulnerable: 0,
    ovenTime: 0,
    stepTime: 0,
  };

  function update(dt, input, audio) {
    const vec = input.moveVector();
    turkey.moving = vec.x !== 0 || vec.y !== 0;
    const wantSprint = input.sprinting() && turkey.moving && turkey.stamina > TUNING.staminaMinSprint;
    turkey.sprinting = wantSprint;
    if (wantSprint) {
      turkey.stamina = Math.max(0, turkey.stamina - TUNING.staminaDrain * dt);
      if (turkey.stamina <= 0) turkey.sprinting = false;
    } else {
      turkey.stamina = Math.min(TUNING.staminaMax, turkey.stamina + TUNING.staminaRegen * dt);
    }
    if (turkey.moving) {
      turkey.facing = Math.atan2(vec.y, vec.x);
      const speed = turkey.sprinting ? TUNING.turkeySprint : TUNING.turkeyWalk;
      const moved = level.moveCircle(
        { x: turkey.x, y: turkey.y },
        vec.x * speed * dt,
        vec.y * speed * dt,
        turkey.radius,
      );
      turkey.x = moved.x;
      turkey.y = moved.y;
      turkey.stepTime += dt;
      if (turkey.stepTime > 0.28) {
        turkey.stepTime = 0;
        audio.step();
      }
    }
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;

    const hide = level.hideAt(turkey.x, turkey.y);
    turkey.hidden = hide !== null;
    turkey.hideKind = hide ? hide.kind : null;
  }

  // Lose a life and respawn at the level start; returns true when out of lives.
  function loseLife(audio, cause) {
    if (turkey.invulnerable > 0) return false;
    turkey.lives -= 1;
    if (cause === 'burn') audio.burn();
    else audio.caught();
    if (turkey.lives <= 0) return true;
    turkey.x = level.start.x;
    turkey.y = level.start.y;
    turkey.invulnerable = TUNING.invulnerableTime;
    turkey.stamina = TUNING.staminaMax;
    return false;
  }

  return { turkey, update, loseLife };
}
