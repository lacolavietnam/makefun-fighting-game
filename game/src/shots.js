// The screenshot scenes behind ?shot=start|play|clash|end (see shots.json at the repo root).
// Each one arranges a real match into a tableau with the game's own states, moves and effects —
// Blaze landing a punch, Volt's jump kick meeting Blaze's guard, and the K.O.'d end of the
// match — then freezes it, so the maker's screenshots are honest renders of the game itself.
// Particles are pre-rolled a few steps so a burst hangs mid-air in the still frame.
import { FIELD, MOVES } from './config.js';
import { STATE } from './fighters.js';
import { SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_TITLE } from './render.js';

function preRoll(effects, seconds) {
  const step = 1 / 30;
  for (let t = 0; t < seconds; t += step) effects.update(step);
}

function stagePlay(match) {
  const [a, b] = match.fighters;
  match.screen = SCREEN_FIGHT;
  match.round = 1;
  match.wins = [0, 0];
  match.timer = 41.4;
  a.x = 545;
  a.facing = 1;
  a.health = 76;
  a.ghost = 84;
  a.state = STATE.PUNCH;
  a.move = MOVES.punch;
  a.stateT = 0.145; // mid-active frames: the fist is fully out
  a.hasHit = true;
  b.x = 672;
  b.facing = -1;
  b.health = 58;
  b.ghost = 88; // the white ghost still shows where Volt's health just fell from
  b.state = STATE.HIT;
  b.stateT = 0.06;
  b.stunLeft = 0.2;
  match.effects.spark(b.x - 26, FIELD.ground - 118, '#fff1f1', 18, 400);
  match.effects.spark(b.x - 26, FIELD.ground - 118, '#ffd23e', 8, 260);
  preRoll(match.effects, 0.14);
}

function stageClash(match) {
  const [a, b] = match.fighters;
  match.screen = SCREEN_FIGHT;
  match.round = 2;
  match.wins = [1, 0];
  match.timer = 26.7;
  a.x = 520;
  a.facing = 1;
  a.health = 52;
  a.ghost = 52;
  a.state = STATE.BLOCK;
  a.stateT = 0.3;
  b.x = 692;
  b.y = 118; // Volt is airborne, dropping in with the kick
  b.facing = -1;
  b.health = 45;
  b.ghost = 63;
  b.state = STATE.KICK;
  b.move = MOVES.kick;
  b.stateT = 0.22; // just into the active frames, leg fully extended
  b.hasHit = true;
  match.effects.ring(a.x + 38, FIELD.ground - 112, '#9fd8ff');
  match.effects.spark(a.x + 40, FIELD.ground - 112, '#cfe8ff', 9, 240);
  preRoll(match.effects, 0.1);
}

function stageEnd(match) {
  const [a, b] = match.fighters;
  match.screen = SCREEN_MATCH_END;
  match.round = 3;
  match.wins = [2, 1];
  match.timer = 18.2;
  match.winnerName = a.def.name;
  a.x = 312;
  a.facing = 1;
  a.health = 34;
  a.ghost = 34;
  a.state = STATE.WIN;
  b.x = 772;
  b.facing = -1;
  b.health = 0;
  b.ghost = 14;
  b.state = STATE.KO;
  match.effects.embers(30);
  preRoll(match.effects, 1.6); // let the embers drift up over the arena
}

/** Arrange `match` into the named scene and freeze it there. Unknown names give the title. */
export function stageShot(name, match) {
  match.frozen = true;
  if (name === 'play') stagePlay(match);
  else if (name === 'clash') stageClash(match);
  else if (name === 'end') stageEnd(match);
  else match.screen = SCREEN_TITLE;
}
