// The fighters: one class, two instances. A fighter is a small state machine (idle, walk, jump,
// punch, kick, block, hit, down, ko, win) driven by fixed-step updates. Attacks carry a move
// from config.js; when an attack's active frames overlap the opponent's body the hit is resolved
// here: damage, stun, knockback, chip damage through a block, and the events the renderer turns
// into sparks, shake and hitstop.
import { BODY_HALF, BODY_HEIGHT, FIELD, GRAVITY, MAX_HEALTH, MOVES } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  PUNCH: 'punch',
  KICK: 'kick',
  BLOCK: 'block',
  HIT: 'hit',
  DOWN: 'down',
  KO: 'ko',
  WIN: 'win',
};

const WALK_SPEED = 350;
const JUMP_VELOCITY = 920;
const FRICTION = 2600;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.homeX = x;
    this.facing = facing;
    this.reset();
  }

  reset() {
    this.x = this.homeX;
    this.y = 0; // height of the feet above the ground line; 0 is standing on it
    this.vx = 0;
    this.vy = 0;
    this.health = MAX_HEALTH;
    this.state = STATE.IDLE;
    this.stateT = 0;
    this.move = null; // the MOVES entry of the attack in flight
    this.hasHit = false; // an attack lands at most once
    this.stunLeft = 0;
    this.walkPhase = 0;
    this.ghost = MAX_HEALTH; // the lagging white bar the HUD draws behind the real health
  }

  get grounded() {
    return this.y <= 0;
  }

  get busy() {
    return this.state === STATE.PUNCH || this.state === STATE.KICK || this.state === STATE.HIT || this.state === STATE.DOWN || this.state === STATE.KO;
  }

  /** Seconds into the current attack, or -1 when not attacking. */
  attackTime() {
    return this.move ? this.stateT : -1;
  }

  /** True while the current attack can land: between startup and startup+active. */
  attackActive() {
    if (!this.move) return false;
    return this.stateT >= this.move.startup && this.stateT <= this.move.startup + this.move.active;
  }

  /** The point the striking limb has reached, in field coordinates, or null between attacks. */
  strikePoint() {
    if (!this.move) return null;
    const total = this.move.startup + this.move.active;
    const reachNow = this.move.reach * Math.min(1, this.stateT / this.move.startup);
    const height = this.state === STATE.KICK ? 96 : 128;
    return { x: this.x + this.facing * (BODY_HALF + reachNow), y: FIELD.ground - this.y - height, reach: total };
  }

  startAttack(kind) {
    this.move = MOVES[kind];
    this.state = kind === 'punch' ? STATE.PUNCH : STATE.KICK;
    this.stateT = 0;
    this.hasHit = false;
    this.vx = 0;
  }

  /** Take a landed blow. Returns 'ko', 'hit', 'down' or 'block' so the match can react. */
  takeHit(move, attacker, effects) {
    const fromFront = Math.sign(attacker.x - this.x) === this.facing || attacker.x === this.x;
    const blocking = this.state === STATE.BLOCK && fromFront && this.grounded;
    const contactX = this.x - this.facing * BODY_HALF;
    const contactY = FIELD.ground - this.y - 118;
    if (blocking) {
      this.health = Math.max(1, this.health - move.chip);
      this.stunLeft = move.blockstun;
      this.state = STATE.BLOCK;
      this.stateT = 0;
      this.vx = attacker.facing * move.knock * 0.45;
      effects.spark(contactX, contactY, '#cfe8ff', 8, 260);
      effects.ring(contactX, contactY, '#9fd8ff');
      return 'block';
    }
    this.health = Math.max(0, this.health - move.damage);
    this.vx = attacker.facing * move.knock;
    effects.spark(contactX, contactY, this.health <= 0 ? '#ffd23e' : '#fff1f1', this.health <= 0 ? 26 : 14, 380);
    effects.shake(move.damage >= 10 ? 9 : 5);
    effects.hitstop(move.hitstop);
    if (this.health <= 0) {
      this.state = STATE.KO;
      this.stateT = 0;
      this.vy = -320;
      return 'ko';
    }
    if (move.damage >= 10) {
      this.state = STATE.DOWN;
      this.stateT = 0;
      this.vy = -260;
      return 'down';
    }
    this.state = STATE.HIT;
    this.stateT = 0;
    this.stunLeft = move.stun;
    return 'hit';
  }

  /**
   * Advance one fixed step. `input` is this player's {left,right,block,jump,punch,kick};
   * `opponent` is the other fighter (for facing and body push-out); `effects` collects the
   * render events (sparks, dust) the hit resolution and landings produce.
   */
  update(dt, input, opponent, effects) {
    this.stateT += dt;
    if (this.ghost > this.health) this.ghost = Math.max(this.health, this.ghost - dt * 26);

    // Gravity and knockback physics always run, whatever the state.
    if (!this.grounded || this.vy < 0) {
      this.vy += GRAVITY * dt;
      this.y -= this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        if (this.state === STATE.JUMP) this.state = STATE.IDLE;
        if (Math.abs(this.vx) > 60) effects.dust(this.x, 6);
      }
    }
    this.x += this.vx * dt;
    if (this.grounded) {
      const sign = Math.sign(this.vx);
      this.vx -= sign * Math.min(Math.abs(this.vx), FRICTION * dt);
    }
    this.x = Math.min(FIELD.right - BODY_HALF, Math.max(FIELD.left + BODY_HALF, this.x));

    switch (this.state) {
      case STATE.KO:
      case STATE.WIN:
        return;
      case STATE.HIT:
        this.stunLeft -= dt;
        if (this.stunLeft <= 0 && this.grounded) this.state = STATE.IDLE;
        return;
      case STATE.DOWN:
        if (this.stateT > 0.75 && this.grounded) {
          this.state = STATE.IDLE;
          this.stateT = 0;
        }
        return;
      case STATE.PUNCH:
      case STATE.KICK: {
        const move = this.move;
        const total = move.startup + move.active + move.recovery;
        if (this.stateT >= total) {
          this.state = STATE.IDLE;
          this.move = null;
        }
        return;
      }
      default:
        break;
    }

    // Free states: face the opponent, then act on input.
    if (this.state !== STATE.JUMP) this.facing = opponent.x >= this.x ? 1 : -1;
    if (input.block && this.grounded) {
      this.state = STATE.BLOCK;
      this.vx = 0;
      return;
    }
    if (this.state === STATE.BLOCK) this.state = STATE.IDLE;

    if (input.punch && this.grounded) return this.startAttack('punch');
    if (input.kick && this.grounded) return this.startAttack('kick');
    if (input.jump && this.grounded) {
      this.vy = -JUMP_VELOCITY;
      this.y = 0.01;
      this.state = STATE.JUMP;
      effects.dust(this.x, 5);
    }
    let dir = 0;
    if (input.left) dir -= 1;
    if (input.right) dir += 1;
    if (this.grounded) {
      if (dir !== 0) {
        this.x += dir * WALK_SPEED * dt;
        this.x = Math.min(FIELD.right - BODY_HALF, Math.max(FIELD.left + BODY_HALF, this.x));
        this.state = STATE.WALK;
        this.walkPhase += dt * 11;
      } else if (this.state === STATE.WALK) {
        this.state = STATE.IDLE;
      }
    } else if (dir !== 0) {
      this.x += dir * WALK_SPEED * 0.72 * dt;
      this.x = Math.min(FIELD.right - BODY_HALF, Math.max(FIELD.left + BODY_HALF, this.x));
    }
  }
}

/** Keep the two bodies from overlapping: push each half the overlap, clamped to the arena. */
export function separate(a, b) {
  const minGap = BODY_HALF * 2 - 6;
  const dx = b.x - a.x;
  if (Math.abs(a.y - b.y) > 60 || Math.abs(dx) >= minGap) return;
  const push = (minGap - Math.abs(dx)) / 2 * Math.sign(dx || 1);
  a.x -= push;
  b.x += push;
  a.x = Math.min(FIELD.right - BODY_HALF, Math.max(FIELD.left + BODY_HALF, a.x));
  b.x = Math.min(FIELD.right - BODY_HALF, Math.max(FIELD.left + BODY_HALF, b.x));
}

/**
 * If either fighter's attack is in its active frames and reaches the other, land it once.
 * Returns the outcome ('ko' | 'hit' | 'down' | 'block') of the first hit landed, else null.
 */
export function resolveHits(a, b, effects) {
  for (const [attacker, victim] of [[a, b], [b, a]]) {
    if (!attacker.attackActive() || attacker.hasHit) continue;
    const point = attacker.strikePoint();
    const inReach = Math.abs(point.x - victim.x) <= BODY_HALF + 14 && Math.abs(attacker.y - victim.y) < 96;
    if (inReach) {
      attacker.hasHit = true;
      return victim.takeHit(attacker.move, attacker, effects);
    }
  }
  return null;
}

/** A tiny pooled particle system: impact sparks, landing dust, guard rings, victory embers. */
export class Effects {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.shakeTime = 0;
    this.shakePower = 0;
    this.freeze = 0; // hitstop: the match pauses gameplay while this runs down
  }

  spark(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.3,
        size: 2 + Math.random() * 4,
        color,
        gravity: 500,
      });
    }
  }

  dust(x, count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 56,
        y: FIELD.ground - 4,
        vx: (Math.random() - 0.5) * 130,
        vy: -30 - Math.random() * 70,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.3,
        size: 3 + Math.random() * 5,
        color: 'rgba(216,186,150,0.55)',
        gravity: -60,
      });
    }
  }

  embers(count) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        x: Math.random() * FIELD.width,
        y: FIELD.height + 10,
        vx: (Math.random() - 0.5) * 30,
        vy: -40 - Math.random() * 70,
        life: 0,
        maxLife: 3 + Math.random() * 3,
        size: 2 + Math.random() * 3,
        color: Math.random() < 0.5 ? '#ffb03a' : '#ffd23e',
        gravity: -12,
      });
    }
  }

  ring(x, y, color) {
    this.rings.push({ x, y, life: 0, maxLife: 0.22, color });
  }

  shake(power) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = 0.22;
  }

  hitstop(seconds) {
    this.freeze = Math.max(this.freeze, seconds);
  }

  update(dt) {
    if (this.shakeTime > 0) this.shakeTime -= dt;
    else this.shakePower = 0;
    for (const p of this.particles) {
      p.life += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const r of this.rings) r.life += dt;
    this.rings = this.rings.filter((r) => r.life < r.maxLife);
  }

  /** Current camera shake offset; random each frame while a shake runs, else zero. */
  shakeOffset() {
    if (this.shakePower <= 0) return { x: 0, y: 0 };
    const p = this.shakePower * (this.shakeTime / 0.22);
    return { x: (Math.random() - 0.5) * 2 * p, y: (Math.random() - 0.5) * 2 * p };
  }
}
