// All canvas drawing: the farm, the turkey, the farmer and his vision cone,
// the hazards, the HUD, and the title / end screens. One coherent autumn
// palette so the game reads at a glance when the screenshots are shrunk.
import { COLS, ROWS, TILE, VIEW_W, VIEW_H, TUNING } from './config.js';

const PALETTE = {
  grassA: '#7da05c',
  grassB: '#759754',
  dirt: '#b98d5a',
  fence: '#8a5a33',
  fenceDark: '#6e4525',
  hay: '#e3b94e',
  hayDark: '#c99a2e',
  bush: '#3f7d3a',
  bushDark: '#2f6130',
  turkeyBody: '#8b5a2b',
  turkeyDark: '#6b4423',
  turkeyTail: '#a06a35',
  wattle: '#c0392b',
  beak: '#e67e22',
  farmerShirt: '#b03a2e',
  farmerOveralls: '#2e5fa3',
  farmerHat: '#e8c96a',
  cone: 'rgba(255, 214, 90, 0.28)',
  coneEdge: 'rgba(255, 214, 90, 0.5)',
  oven: '#3a3a3a',
  ovenGlow: '#ff7b24',
  knife: '#dfe6e9',
  knifeHandle: '#6e4525',
  hudBg: 'rgba(20, 16, 10, 0.72)',
  cream: '#fdf3d8',
};

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawGround(level, time) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.fillStyle = (c + r) % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
        ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      }
    }
    // Worn dirt path from the coop to the gate, drawn from the level's start.
    ctx.fillStyle = PALETTE.dirt;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
    void time;
  }

  function drawWalls(level) {
    for (const w of level.walls) {
      const x = w.c * TILE;
      const y = w.r * TILE;
      ctx.fillStyle = PALETTE.fenceDark;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x + 3, y + 5, TILE - 6, 9);
      ctx.fillRect(x + 3, y + 24, TILE - 6, 9);
      ctx.fillStyle = '#a06a35';
      ctx.fillRect(x + 5, y + 2, 5, TILE - 4);
      ctx.fillRect(x + TILE - 10, y + 2, 5, TILE - 4);
    }
  }

  function drawOneHide(h) {
    if (h.kind === 'hay') {
      ctx.fillStyle = PALETTE.hayDark;
      circle(ctx, h.x + TILE / 2, h.y + TILE / 2, 19);
      ctx.fillStyle = PALETTE.hay;
      circle(ctx, h.x + TILE / 2, h.y + TILE / 2, 16);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.arc(h.x + TILE / 2, h.y + TILE / 2, 8 + i * 4, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = PALETTE.bushDark;
      circle(ctx, h.x + TILE / 2, h.y + TILE / 2, 19);
      ctx.fillStyle = PALETTE.bush;
      circle(ctx, h.x + TILE / 2 - 6, h.y + TILE / 2, 11);
      circle(ctx, h.x + TILE / 2 + 7, h.y + TILE / 2 - 3, 12);
      circle(ctx, h.x + TILE / 2 + 2, h.y + TILE / 2 + 7, 10);
      ctx.fillStyle = '#c0392b';
      circle(ctx, h.x + TILE / 2 - 8, h.y + TILE / 2 - 6, 2.5);
      circle(ctx, h.x + TILE / 2 + 9, h.y + TILE / 2 + 5, 2.5);
    }
  }

  function drawHides(level, time) {
    for (const h of level.hides) drawOneHide(h);
    void time;
  }

  function drawPickups(level, time) {
    for (const p of level.pickups) {
      if (p.taken) continue;
      const bob = Math.sin(time * 3 + p.x) * 2;
      if (p.kind === 'corn') {
        ctx.fillStyle = '#f7dc6f';
        roundRect(ctx, p.x - 6, p.y - 10 + bob, 12, 20, 6);
        ctx.fillStyle = '#d4ac0d';
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(p.x - 4, p.y - 6 + bob + i * 6, 8, 1.5);
        }
        ctx.fillStyle = '#58a447';
        ctx.fillRect(p.x - 2, p.y + 10 + bob, 4, 6);
      } else if (p.kind === 'feather') {
        ctx.save();
        ctx.translate(p.x, p.y + bob);
        ctx.rotate(Math.sin(time * 2) * 0.2);
        ctx.fillStyle = 'rgba(255, 215, 0, 0.35)';
        circle(ctx, 0, 0, 16 + Math.sin(time * 4) * 2);
        ctx.fillStyle = '#f9e79f';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 14, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b7950b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-4, 12);
        ctx.lineTo(4, -12);
        ctx.stroke();
        ctx.restore();
      } else {
        // Pumpkin pie slice: an extra life.
        ctx.fillStyle = '#e67e22';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + bob);
        ctx.arc(p.x, p.y + bob, 12, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5cba7';
        ctx.beginPath();
        ctx.arc(p.x, p.y + bob, 12, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6);
        ctx.arc(p.x, p.y + bob, 7, -Math.PI / 2 + 0.6, -Math.PI / 2 - 0.6, true);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawExit(level, time) {
    const pulse = 0.5 + Math.sin(time * 3) * 0.25;
    ctx.strokeStyle = `rgba(120, 255, 120, ${pulse})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(level.exit.x, level.exit.y, 24 + Math.sin(time * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#27ae60';
    roundRect(ctx, level.exit.x - 16, level.exit.y - 18, 32, 36, 4);
    ctx.fillStyle = '#1e8449';
    ctx.fillRect(level.exit.x - 16, level.exit.y - 18, 32, 6);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', level.exit.x, level.exit.y + 22);
  }

  function drawOven(level, time) {
    const o = level.oven;
    if (!o) return;
    const flicker = 0.7 + Math.sin(time * 9) * 0.15 + Math.sin(time * 23) * 0.08;
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, o.x + 2, o.y + 2, o.w - 4, o.h - 4, 8);
    ctx.fillStyle = `rgba(255, 123, 36, ${flicker})`;
    roundRect(ctx, o.x + 10, o.y + 12, o.w - 20, o.h - 24, 6);
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 3; i++) {
      const fx = o.x + 22 + i * ((o.w - 44) / 2) + Math.sin(time * 6 + i * 2) * 3;
      ctx.beginPath();
      ctx.moveTo(fx, o.y + o.h - 16);
      ctx.quadraticCurveTo(fx - 8, o.y + o.h / 2, fx, o.y + 16);
      ctx.quadraticCurveTo(fx + 8, o.y + o.h / 2, fx, o.y + o.h - 16);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN — HOT!', o.x + o.w / 2, o.y - 6);
  }

  function drawKnife(knife, time) {
    if (!knife) return;
    const x = knife.x;
    const y = knife.y;
    // The track the blade slides on.
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(knife.fromX, y);
    ctx.lineTo(knife.toX, y);
    ctx.stroke();
    ctx.setLineDash([]);
    // The carving knife: big blade, dark handle.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2) * 0.08);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-26, -7);
    ctx.lineTo(14, -7);
    ctx.lineTo(30, 0);
    ctx.lineTo(14, 7);
    ctx.lineTo(-26, 7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#95a5a6';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -44, -6, 20, 12, 4);
    ctx.restore();
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CARVING KNIFE', x, y - 24);
  }

  function drawTurkey(turkey, time) {
    const t = turkey;
    const bob = t.moving ? Math.sin(time * 14) * 1.5 : Math.sin(time * 2) * 0.8;
    ctx.save();
    ctx.translate(t.x, t.y + bob * 0.4);
    if (t.invulnerable > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
    if (t.hidden) ctx.globalAlpha = 0.45;
    ctx.rotate(t.facing);
    // Tail fan.
    ctx.fillStyle = PALETTE.turkeyTail;
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(Math.PI + i * 0.28);
      ctx.beginPath();
      ctx.ellipse(-20, 0, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(-2, 3, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle.
    ctx.fillStyle = PALETTE.turkeyBody;
    circle(ctx, 15, -3, 7);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(20, -5);
    ctx.lineTo(28, -2);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    circle(ctx, 18, 4, 3.5);
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, 17, -5, 1.6);
    // Feet, mid-stride when moving.
    ctx.strokeStyle = '#e67e22';
    ctx.lineWidth = 2;
    const step = t.moving ? Math.sin(time * 14) * 4 : 0;
    ctx.beginPath();
    ctx.moveTo(-4, 10);
    ctx.lineTo(-4 + step, 15);
    ctx.moveTo(5, 10);
    ctx.lineTo(5 - step, 15);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // A hidden turkey is drawn under its hay bale or bush, with the bale redrawn
  // over it so the bird reads as tucked inside, plus a HIDDEN tag.
  function drawHideCover(game) {
    const t = game.turkey;
    if (!t.hidden) return;
    const h = game.level.hideAt(t.x, t.y);
    if (!h) return;
    ctx.globalAlpha = 0.85;
    drawOneHide(h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN', t.x, t.y - 26);
  }

  function drawFarmer(farmer, time) {
    const f = farmer;
    // Vision cone.
    ctx.fillStyle = PALETTE.cone;
    ctx.beginPath();
    ctx.moveTo(f.x, f.y);
    ctx.arc(f.x, f.y, f.visionRange, f.angle - TUNING.visionHalfAngle, f.angle + TUNING.visionHalfAngle);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.coneEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Body: overalls, shirt, head, straw hat.
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle + Math.PI / 2);
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -13, -12, 26, 26, 8);
    ctx.fillStyle = PALETTE.farmerOveralls;
    roundRect(ctx, -11, 0, 22, 16, 5);
    ctx.fillStyle = '#f5d6a0';
    circle(ctx, 0, -17, 9);
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -17, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.arc(0, -19, 7, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, -3, -18, 1.4);
    circle(ctx, 3, -18, 1.4);
    ctx.restore();
    // Alert state above the head.
    if (f.state === 'chase') {
      ctx.fillStyle = '#ff3b30';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', f.x, f.y - 30);
    } else if (f.state === 'suspicious' || f.state === 'search') {
      ctx.fillStyle = '#f5c542';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', f.x, f.y - 30);
    }
    // Alert meter under the farmer.
    if (f.alert > 2) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      roundRect(ctx, f.x - 20, f.y + 22, 40, 6, 3);
      ctx.fillStyle = f.alert > 70 ? '#ff3b30' : '#f5c542';
      roundRect(ctx, f.x - 20, f.y + 22, 40 * (f.alert / 100), 6, 3);
    }
    void time;
  }

  function drawHud(game, time) {
    const g = game;
    ctx.fillStyle = PALETTE.hudBg;
    roundRect(ctx, 8, 8, VIEW_W - 16, 44, 8);
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`SCORE ${g.score}`, 22, 29);
    ctx.fillText(`LEVEL ${g.levelIndex + 1}/3`, 200, 29);
    ctx.font = '15px sans-serif';
    ctx.fillText(g.level.def.name, 300, 29);
    // Lives as feathers.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < g.turkey.lives ? '#f9e79f' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(560 + i * 26, 30, 5, 11, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Stamina bar.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 650, 20, 120, 12, 6);
    ctx.fillStyle = g.turkey.sprinting ? '#f5c542' : '#7dc383';
    roundRect(ctx, 650, 20, 120 * (g.turkey.stamina / TUNING.staminaMax), 12, 6);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '12px sans-serif';
    ctx.fillText('SPRINT (Shift)', 650, 46);
    // Alert eye: how close the farmer is to spotting the turkey.
    const alert = g.farmer.alert;
    ctx.fillStyle = alert > 70 ? '#ff3b30' : alert > 30 ? '#f5c542' : 'rgba(255,255,255,0.5)';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(alert > 70 ? 'SEEN!' : alert > 30 ? 'SUSPICIOUS' : 'UNSEEN', VIEW_W - 22, 29);
    // Distance to the exit, as a hint line from the turkey.
    const dx = g.level.exit.x - g.turkey.x;
    const dy = g.level.exit.y - g.turkey.y;
    const dist = Math.hypot(dx, dy);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Exit ${Math.round(dist / TILE)} tiles away — hide in hay or bushes`, 22, VIEW_H - 14);
    void time;
  }

  function drawTitle(time) {
    ctx.fillStyle = '#2c1e0e';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Autumn farmyard backdrop: stripes of field.
    ctx.fillStyle = '#7da05c';
    ctx.fillRect(0, 300, VIEW_W, 300);
    ctx.fillStyle = '#b98d5a';
    ctx.fillRect(0, 300, VIEW_W, 8);
    ctx.fillStyle = '#e8a33d';
    for (const [sx, sy] of [[120, 210], [300, 238], [660, 238], [840, 210]]) {
      circle(ctx, sx, sy, 30);
    }
    // Big turkey silhouette.
    ctx.save();
    ctx.translate(480, 295);
    ctx.scale(0.8, 0.8);
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 90, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(Math.PI + i * 0.3);
      ctx.fillStyle = PALETTE.turkeyTail;
      ctx.beginPath();
      ctx.ellipse(-105, 0, 62, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.turkeyBody;
    circle(ctx, 82, -16, 38);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(112, -24);
    ctx.lineTo(148, -12);
    ctx.lineTo(112, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    circle(ctx, 96, 20, 18);
    ctx.fillStyle = '#1a1a1a';
    circle(ctx, 92, -26, 8);
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f9e79f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('FEATHER & FLEE', 480, 120);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('The Great Thanksgiving Escape', 480, 155);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#f5d6a0';
    ctx.fillText('You are the turkey. The farmer wants you for dinner. Do not be dinner.', 480, 420);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '16px sans-serif';
    ctx.fillText('Move: WASD / Arrows    Sprint: Shift (watch stamina)', 480, 452);
    ctx.fillText('Hide: step into hay bales or bushes    M: mute    P: pause', 480, 476);
    ctx.fillText('Reach the green EXIT. Dodge the oven and the carving knife.', 480, 500);
    if (Math.floor(time * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Press ENTER or click to start', 480, 550);
    }
  }

  function drawLevelClear(game, time) {
    ctx.fillStyle = 'rgba(10, 20, 8, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a9df8e';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('LEVEL CLEAR!', 480, 250);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = '20px sans-serif';
    ctx.fillText(`Time bonus +${game.lastBonus}  •  Score ${game.score}`, 480, 300);
    ctx.font = '17px sans-serif';
    ctx.fillText('Next: ' + game.level.def.name, 480, 340);
    if (Math.floor(time * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Press ENTER to continue', 480, 420);
    }
  }

  function drawEnd(game, won, time) {
    ctx.fillStyle = won ? 'rgba(8, 30, 10, 0.8)' : 'rgba(40, 8, 8, 0.82)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    if (won) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText('ESCAPED!', 480, 230);
      ctx.fillStyle = PALETTE.cream;
      ctx.font = '22px sans-serif';
      ctx.fillText('The turkey made it out — no Thanksgiving dinner tonight.', 480, 285);
    } else {
      ctx.fillStyle = '#ff6b5e';
      ctx.font = 'bold 64px sans-serif';
      ctx.fillText('CAUGHT!', 480, 230);
      ctx.fillStyle = PALETTE.cream;
      ctx.font = '22px sans-serif';
      ctx.fillText('The farmer got his turkey. Thanksgiving dinner is served.', 480, 285);
    }
    ctx.font = 'bold 26px sans-serif';
    ctx.fillStyle = '#f9e79f';
    ctx.fillText(`Final score: ${game.score}`, 480, 350);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = PALETTE.cream;
    ctx.fillText(`Levels escaped: ${game.levelsCleared} / 3`, 480, 385);
    if (Math.floor(time * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('Press R to play again', 480, 450);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('PAUSED', 480, 290);
    ctx.font = '17px sans-serif';
    ctx.fillText('Press P to resume', 480, 330);
  }

  return {
    render(game, time) {
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      if (game.state === 'title') {
        drawTitle(time);
        return;
      }
      drawGround(game.level, time);
      drawHides(game.level, time);
      drawPickups(game.level, time);
      drawExit(game.level, time);
      drawOven(game.level, time);
      drawKnife(game.knife, time);
      drawWalls(game.level);
      drawTurkey(game.turkey, time);
      drawFarmer(game.farmer, time);
      drawHideCover(game);
      drawHud(game, time);
      if (game.state === 'levelclear') drawLevelClear(game, time);
      if (game.state === 'escaped') drawEnd(game, true, time);
      if (game.state === 'caught') drawEnd(game, false, time);
      if (game.state === 'paused') drawPaused();
    },
  };
}
