// All drawing for Clash of Embers: the sunset arena, the two fighters (chunky canvas figures
// posed by their state machine), impact particles, the HUD (health bars with lagging damage
// ghosts, round pips, the timer) and the screens and banners (title, ROUND/FIGHT, K.O., wins).
import { BODY_HALF, FIELD, MAX_HEALTH, ROUNDS_TO_WIN } from './config.js';
import { STATE } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_INTRO = 'intro';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

const FONT = '"Arial Black", "Segoe UI", Arial, sans-serif';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, value, x, y, size, color, align = 'center', stroke = 'rgba(20,8,24,0.85)') {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = Math.max(2, size / 7);
    ctx.strokeStyle = stroke;
    ctx.strokeText(value, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

/** The arena: dusk sky, sun, pagoda silhouettes, a torii gate, lanterns and the wooden floor. */
function drawArena(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.ground);
  sky.addColorStop(0, '#191038');
  sky.addColorStop(0.45, '#4a1e4d');
  sky.addColorStop(0.78, '#b34724');
  sky.addColorStop(1, '#e88a3c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.ground);

  // The low sun and its glow.
  const sun = ctx.createRadialGradient(905, 330, 20, 905, 330, 330);
  sun.addColorStop(0, 'rgba(255,214,138,0.95)');
  sun.addColorStop(0.25, 'rgba(255,166,88,0.55)');
  sun.addColorStop(1, 'rgba(255,166,88,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(540, 0, 740, FIELD.ground);
  circle(ctx, 905, 330, 74, '#ffd98a');
  circle(ctx, 905, 330, 74, 'rgba(255,240,200,0.35)');

  // Far rooftops and hills.
  ctx.fillStyle = '#2a1638';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.ground);
  ctx.lineTo(0, 470);
  ctx.lineTo(150, 420);
  ctx.lineTo(320, 478);
  ctx.lineTo(520, 430);
  ctx.lineTo(760, 486);
  ctx.lineTo(1010, 436);
  ctx.lineTo(1160, 478);
  ctx.lineTo(1280, 446);
  ctx.lineTo(1280, FIELD.ground);
  ctx.closePath();
  ctx.fill();
  pagoda(ctx, 190, 470, 150, '#241230');
  pagoda(ctx, 1085, 478, 118, '#241230');

  // The torii gate behind the fighters.
  ctx.fillStyle = 'rgba(30,12,34,0.9)';
  ctx.fillRect(430, 252, 420, 20);
  ctx.fillRect(452, 282, 376, 12);
  ctx.fillRect(478, 252, 24, 250);
  ctx.fillRect(778, 252, 24, 250);

  // Lanterns on posts at the arena's edge, gently swaying.
  for (const x of [104, 1176]) {
    ctx.fillStyle = '#1d0f26';
    ctx.fillRect(x - 5, 356, 10, 270);
    const sway = Math.sin(time * 1.3 + x) * 3;
    ctx.fillStyle = '#ffb03a';
    ctx.beginPath();
    ctx.ellipse(x + sway, 330, 17, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.28)';
    ctx.beginPath();
    ctx.ellipse(x + sway, 330, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d0f26';
    ctx.fillRect(x + sway - 8, 300, 16, 7);
    ctx.fillRect(x + sway - 8, 353, 16, 7);
  }

  // The wooden floor and the fighting mat.
  ctx.fillStyle = '#5d3a20';
  ctx.fillRect(0, FIELD.ground, FIELD.width, FIELD.height - FIELD.ground);
  ctx.fillStyle = '#7a4c26';
  ctx.fillRect(0, FIELD.ground, FIELD.width, 10);
  ctx.strokeStyle = 'rgba(30,16,8,0.5)';
  ctx.lineWidth = 2;
  for (let x = 40; x < FIELD.width; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.ground + 12);
    ctx.lineTo(x - 18, FIELD.height);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(210, FIELD.ground + 14, 860, 62);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(210, FIELD.ground + 14, 860, 62);
}

function pagoda(ctx, cx, baseY, width, color) {
  ctx.fillStyle = color;
  const tiers = 3;
  for (let i = 0; i < tiers; i += 1) {
    const w = width * (1 - i * 0.22);
    const y = baseY - i * 52;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 - 14, y - 30);
    ctx.lineTo(cx + w / 2 + 14, y - 30);
    ctx.lineTo(cx + w / 2, y - 44);
    ctx.lineTo(cx - w / 2, y - 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - w / 4, y - 30, w / 2, 30);
  }
}

/**
 * One fighter, drawn around its feet at the origin, facing +x (the caller flips the context).
 * Every pose comes from the state machine: guard, walk cycle, tucked jump, the extending fist
 * or foot of an attack, the crossed arms of a block, the reel of a hit, flat on the floor when
 * down, and the raised fist of the winner.
 */
function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const s = fighter.state;
  const t = fighter.stateT;
  const groundY = FIELD.ground - fighter.y;

  // Shadow, shrinking as the fighter leaves the ground.
  const shadowScale = Math.max(0.35, 1 - fighter.y / 340);
  ctx.fillStyle = 'rgba(15,6,10,0.4)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, FIELD.ground + 16, 62 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(fighter.x, groundY);
  ctx.scale(fighter.facing, 1);

  if (s === STATE.DOWN || s === STATE.KO) {
    drawDown(ctx, def, s === STATE.KO, time);
    ctx.restore();
    return;
  }

  let bob = 0;
  let hipY = -88;
  let shoulderX = 0;
  let shoulderY = -136;
  let frontFoot = { x: 27, y: 0 };
  let backFoot = { x: -25, y: 0 };
  let frontKnee = { x: 17, y: -45 };
  let backKnee = { x: -15, y: -47 };
  let frontHand = { x: 31, y: -124 };
  let backHand = { x: 15, y: -110 };
  let headTilt = 0;

  if (s === STATE.IDLE || s === STATE.BLOCK) {
    bob = Math.sin(time * 2.6 + fighter.x * 0.01) * 2.5;
  }
  if (s === STATE.WALK) {
    const swing = Math.sin(fighter.walkPhase);
    frontFoot = { x: 24 + swing * 17, y: -Math.max(0, -swing) * 7 };
    backFoot = { x: -24 - swing * 17, y: -Math.max(0, swing) * 7 };
    frontKnee = { x: 15 + swing * 9, y: -48 };
    backKnee = { x: -14 - swing * 9, y: -48 };
    bob = -Math.abs(Math.cos(fighter.walkPhase)) * 3;
  }
  if (s === STATE.JUMP) {
    frontFoot = { x: 15, y: -30 };
    backFoot = { x: -17, y: -40 };
    frontKnee = { x: 22, y: -62 };
    backKnee = { x: -6, y: -70 };
    frontHand = { x: 30, y: -132 };
    backHand = { x: 8, y: -104 };
  }
  if (s === STATE.BLOCK) {
    hipY = -80;
    shoulderY = -128;
    frontHand = { x: 35, y: -126 };
    backHand = { x: 31, y: -100 };
    frontFoot = { x: 24, y: 0 };
    backFoot = { x: -28, y: 0 };
  }
  if (s === STATE.PUNCH && fighter.move) {
    const m = fighter.move;
    const e = t < m.startup ? (t / m.startup) * 0.25 : t < m.startup + m.active ? 0.25 + (1 - 0.25) * ((t - m.startup) / m.active + 0.6) : 1 - (t - m.startup - m.active) / m.recovery;
    const ext = Math.max(0, Math.min(1, e));
    frontHand = { x: 26 + ext * (BODY_HALF + m.reach - 22), y: -130 };
    backHand = { x: -14, y: -106 };
    shoulderX = ext * 7;
    frontFoot = { x: 31, y: 0 };
  }
  if (s === STATE.KICK && fighter.move) {
    const m = fighter.move;
    const e = t < m.startup ? (t / m.startup) * 0.2 : t < m.startup + m.active ? 1 : 1 - (t - m.startup - m.active) / m.recovery;
    const ext = Math.max(0, Math.min(1, e));
    frontFoot = { x: 22 + ext * (BODY_HALF + m.reach - 18), y: -4 - ext * 92 };
    frontKnee = { x: 30 + ext * 52, y: -52 - ext * 30 };
    backFoot = { x: -20, y: 0 };
    shoulderX = -ext * 10;
    hipY = -88 + ext * 6;
    frontHand = { x: 6, y: -96 };
    backHand = { x: -26, y: -128 };
  }
  if (s === STATE.HIT) {
    shoulderX = -13;
    headTilt = -0.3;
    frontHand = { x: -6, y: -164 };
    backHand = { x: -38, y: -104 };
    frontFoot = { x: 33, y: 0 };
    backFoot = { x: -31, y: 0 };
  }
  if (s === STATE.WIN) {
    bob = -Math.abs(Math.sin(time * 5.2)) * 7;
    frontHand = { x: 12, y: -198 };
    backHand = { x: -20, y: -88 };
  }

  const hip = { x: 0, y: hipY + bob };
  const shoulder = { x: shoulderX, y: shoulderY + bob };

  // Back limbs first, then the torso, then the front limbs and head.
  limb(ctx, hip.x - 2, hip.y, backKnee.x, backKnee.y + bob * 0.4, 15, def.dark);
  limb(ctx, backKnee.x, backKnee.y + bob * 0.4, backFoot.x, backFoot.y, 12, def.dark);
  limb(ctx, shoulder.x, shoulder.y, backHand.x - 12, backHand.y + 12, 13, def.main);
  limb(ctx, backHand.x - 12, backHand.y + 12, backHand.x, backHand.y, 10, def.skin);
  circle(ctx, backHand.x, backHand.y, 8, def.dark);

  limb(ctx, hip.x, hip.y, shoulder.x, shoulder.y, 34, def.main);
  ctx.fillStyle = def.light; // the belt, a band across the waist
  ctx.fillRect(hip.x - 17, hip.y - 4, 36, 10);

  limb(ctx, hip.x + 2, hip.y, frontKnee.x, frontKnee.y + bob * 0.4, 15, def.dark);
  limb(ctx, frontKnee.x, frontKnee.y + bob * 0.4, frontFoot.x, frontFoot.y, 12, def.dark);
  ctx.fillStyle = def.trim;
  ctx.beginPath();
  ctx.ellipse(frontFoot.x + 4, frontFoot.y - 3, 11, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(backFoot.x + 3, backFoot.y - 3, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head: skin, hair swept back, and the fighter's headband with tails.
  const head = { x: shoulder.x + 2, y: shoulder.y - 21 + bob * 0.5 };
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(headTilt);
  circle(ctx, 0, 0, 16, def.skin);
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(0, -3, 16, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.fillStyle = def.light;
  ctx.fillRect(-16, -9, 32, 7);
  limb(ctx, -14, -6, -24 - Math.sin(time * 3 + fighter.x) * 3, 8, 5, def.light);
  ctx.fillStyle = '#1c1016';
  ctx.fillRect(7, -2, 4, 5);
  ctx.restore();

  limb(ctx, shoulder.x, shoulder.y, frontHand.x - 14, frontHand.y + 10, 13, def.main);
  limb(ctx, frontHand.x - 14, frontHand.y + 10, frontHand.x, frontHand.y, 10, def.skin);
  circle(ctx, frontHand.x, frontHand.y, 9, def.dark);

  if (s === STATE.BLOCK) {
    ctx.strokeStyle = 'rgba(159,216,255,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(38, -112 + bob, 40, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(159,216,255,0.3)';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(38, -112 + bob, 40, -1.15, 1.15);
    ctx.stroke();
  }
  ctx.restore();
}

/** A fighter flat on the floor: body horizontal, limbs sprawled; stars circle a K.O.'d head. */
function drawDown(ctx, def, isKo, time) {
  limb(ctx, -58, -16, -84, -15, 26, def.main); // torso lying along the floor
  limb(ctx, -84, -15, -100, -14, 5, def.light); // belt end
  circle(ctx, -104, -14, 15, def.skin);
  ctx.fillStyle = def.hair;
  ctx.beginPath();
  ctx.arc(-104, -17, 15, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.light;
  ctx.fillRect(-119, -24, 30, 6);
  limb(ctx, -70, -12, -46, -34, 11, def.skin); // one arm flung up and back
  limb(ctx, -64, -20, -88, -4, 11, def.skin);
  limb(ctx, -46, -14, 6, -10, 14, def.dark); // legs stretched out
  limb(ctx, 6, -10, 52, -6, 12, def.dark);
  limb(ctx, -44, -12, 0, -22, 14, def.dark);
  limb(ctx, 0, -22, 40, -24, 12, def.dark);
  ctx.fillStyle = def.trim;
  ctx.beginPath();
  ctx.ellipse(56, -7, 11, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(44, -25, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isKo) {
    for (let i = 0; i < 3; i += 1) {
      const a = time * 2.4 + (i * Math.PI * 2) / 3;
      const sx = -104 + Math.cos(a) * 26;
      const sy = -44 + Math.sin(a) * 8;
      star(ctx, sx, sy, 6, '#ffd23e');
    }
  }
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawEffects(ctx, effects) {
  for (const p of effects.particles) {
    const fade = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, fade);
    circle(ctx, p.x, p.y, p.size * (0.5 + fade * 0.5), p.color);
  }
  ctx.globalAlpha = 1;
  for (const r of effects.rings) {
    const k = r.life / r.maxLife;
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 12 + k * 46, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** One health bar: dark track, the lagging white damage ghost, then the coloured health. */
function drawHealthBar(ctx, fighter, x, y, width, flip) {
  const dir = flip ? -1 : 1;
  const healthFrac = fighter.health / MAX_HEALTH;
  const ghostFrac = fighter.ghost / MAX_HEALTH;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(16,8,20,0.82)';
  ctx.fillRect(-4, -4, width + 8, 34);
  ctx.fillStyle = '#3a2438';
  ctx.fillRect(0, 0, width, 26);
  if (ghostFrac > healthFrac) {
    ctx.fillStyle = 'rgba(250,246,230,0.9)';
    ctx.fillRect(width * healthFrac, 0, width * (ghostFrac - healthFrac), 26);
  }
  const grad = ctx.createLinearGradient(0, 0, width, 0);
  grad.addColorStop(0, fighter.def.main);
  grad.addColorStop(1, fighter.def.dark);
  ctx.fillStyle = healthFrac <= 0.25 ? '#e83a2a' : grad;
  ctx.fillRect(0, 0, width * healthFrac, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(0, 0, width, 8);
  ctx.strokeStyle = '#f5e9d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, width, 26);
  ctx.restore();
}

function drawHud(ctx, view) {
  const [a, b] = view.fighters;
  drawHealthBar(ctx, a, 48, 30, 520, false);
  drawHealthBar(ctx, b, 1232, 30, 520, true);
  text(ctx, a.def.name, 52, 82, 24, a.def.light, 'left', null);
  text(ctx, a.def.epithet, 52, 106, 13, 'rgba(255,240,214,0.75)', 'left', null);
  text(ctx, b.def.name, 1228, 82, 24, b.def.light, 'right', null);
  text(ctx, b.def.epithet, 1228, 106, 13, 'rgba(255,240,214,0.75)', 'right', null);
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    circle(ctx, 66 + i * 26, 128, 8, i < view.wins[0] ? '#ffd23e' : 'rgba(255,255,255,0.22)');
    circle(ctx, 1214 - i * 26, 128, 8, i < view.wins[1] ? '#ffd23e' : 'rgba(255,255,255,0.22)');
  }
  // The clock.
  ctx.fillStyle = 'rgba(16,8,20,0.85)';
  ctx.beginPath();
  ctx.roundRect(598, 22, 84, 66, 10);
  ctx.fill();
  ctx.strokeStyle = '#f5e9d0';
  ctx.lineWidth = 2;
  ctx.stroke();
  const seconds = Math.max(0, Math.ceil(view.timer));
  text(ctx, String(seconds), 640, 56, 42, view.timer <= 10.5 ? '#ff5a3c' : '#fff6e0');
}

function drawBanner(ctx, view) {
  if (!view.banner) return;
  const pop = view.bannerT < 0.18 ? 0.6 + (view.bannerT / 0.18) * 0.4 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(pop, pop);
  text(ctx, view.banner, 0, 0, view.bannerSize ?? 92, view.bannerColor ?? '#ffd23e');
  if (view.subBanner) text(ctx, view.subBanner, 0, (view.bannerSize ?? 92) * 0.72, 26, '#fff3d6');
  ctx.restore();
}

function drawTitle(ctx, view) {
  const grad = ctx.createLinearGradient(0, 0, 0, 460);
  grad.addColorStop(0, 'rgba(10,4,20,0.88)');
  grad.addColorStop(1, 'rgba(10,4,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, 460);
  text(ctx, 'CLASH OF', 640, 108, 64, '#fff3d6');
  text(ctx, 'EMBERS', 640, 188, 108, '#ffb03a');
  text(ctx, 'A TWO-PLAYER FIGHTING GAME · FIRST TO TAKE 2 ROUNDS', 640, 262, 21, '#ffe9c4');
  const [a, b] = view.fighters;
  panel(ctx, 36, 478, 424, 120, a);
  panel(ctx, 820, 478, 424, 120, b);
  if (Math.floor(view.time * 1.6) % 2 === 0) {
    text(ctx, 'PRESS ENTER TO FIGHT', 640, 656, 30, '#ffd23e');
  }
}

function panel(ctx, x, y, w, h, fighter) {
  ctx.fillStyle = 'rgba(14,7,22,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = fighter.def.main;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `${fighter.def.name} — ${fighter.def.epithet}`, x + w / 2, y + 30, 22, fighter.def.light);
  text(ctx, fighter.def.controlsLabel, x + w / 2, y + 68, 16, '#fff3d6');
  text(ctx, fighter.def.playerLabel, x + w / 2, y + 96, 13, 'rgba(255,240,214,0.7)');
}

/** Draw the whole frame: arena, fighters, effects, HUD and whichever screen is on top. */
export function render(ctx, view) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  const shake = view.effects.shakeOffset();
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawArena(ctx, view.time);
  // Whoever is airborne (or second) draws behind; the grounded front fighter last.
  const order = [...view.fighters].sort((p, q) => q.y - p.y);
  for (const fighter of order) drawFighter(ctx, fighter, view.time);
  drawEffects(ctx, view.effects);
  ctx.restore();

  if (view.screen !== SCREEN_TITLE) drawHud(ctx, view);
  if (view.screen === SCREEN_TITLE) drawTitle(ctx, view);
  if (view.screen === SCREEN_MATCH_END) {
    ctx.fillStyle = 'rgba(10,4,18,0.45)';
    ctx.fillRect(0, 380, FIELD.width, 190);
    text(ctx, `${view.winnerName} WINS`, 640, 448, 84, '#ffd23e');
    text(ctx, 'PRESS ENTER FOR A REMATCH', 640, 522, 24, '#fff3d6');
  }
  drawBanner(ctx, view);
}
