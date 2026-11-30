// Clash of Embers: the match manager and the game loop. A match is best-of-three rounds of 60
// seconds on one shared keyboard. This module owns the screens (title, round intro, the fight,
// the round's end, the match's end), the clock, the round wins and the banners; the fighters
// themselves live in fighters.js, the drawing in render.js, and the deterministic screenshot
// scenes (?shot=..., see shots.json) in shots.js.
import { CONTROLS, FIELD, FIGHTER_DEFS, ROUNDS_TO_WIN, ROUND_SECONDS, STEP } from './config.js';
import { Effects, Fighter, resolveHits, separate, STATE } from './fighters.js';
import { confirmPressed, endStep, installInput, readPlayer } from './input.js';
import { render, SCREEN_FIGHT, SCREEN_INTRO, SCREEN_MATCH_END, SCREEN_ROUND_END, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const NO_INPUT = { left: false, right: false, block: false, jump: false, punch: false, kick: false };

class Match {
  constructor() {
    this.fighters = FIGHTER_DEFS.map((base, i) => {
      const def = { ...base, controlsLabel: CONTROLS[i].label, playerLabel: `PLAYER ${i + 1}` };
      return new Fighter(def, i === 0 ? 430 : 850, i === 0 ? 1 : -1);
    });
    // On the title screen the fighters pose at centre stage, clear of the control panels;
    // startRound's reset() puts them back on their home marks for the fight itself.
    this.fighters[0].x = 548;
    this.fighters[1].x = 732;
    this.effects = new Effects();
    this.screen = SCREEN_TITLE;
    this.time = 0;
    this.round = 1;
    this.wins = [0, 0];
    this.timer = ROUND_SECONDS;
    this.banner = null;
    this.subBanner = null;
    this.bannerSize = 92;
    this.bannerColor = '#ffd23e';
    this.bannerT = 0;
    this.phaseT = 0;
    this.winnerName = '';
    this.frozen = false; // screenshot scenes set this: render only, never advance the match
  }

  setBanner(value, sub, size, color) {
    this.banner = value;
    this.subBanner = sub ?? null;
    this.bannerSize = size ?? 92;
    this.bannerColor = color ?? '#ffd23e';
    this.bannerT = 0;
  }

  startMatch() {
    this.wins = [0, 0];
    this.round = 1;
    this.startRound();
  }

  startRound() {
    for (const fighter of this.fighters) fighter.reset();
    this.timer = ROUND_SECONDS;
    this.screen = SCREEN_INTRO;
    this.phaseT = 0;
    this.setBanner(`ROUND ${this.round}`, 'FIRST TO LAND THE ROUND TAKES IT', 96, '#fff3d6');
  }

  endRound(winnerIndex, byKo) {
    this.wins[winnerIndex] += 1;
    this.screen = SCREEN_ROUND_END;
    this.phaseT = 0;
    const winner = this.fighters[winnerIndex];
    this.setBanner(byKo ? 'K.O.!' : 'TIME UP', `${winner.def.name} TAKES ROUND ${this.round}`, byKo ? 130 : 96, byKo ? '#ff5a3c' : '#ffd23e');
  }

  finishMatch() {
    const winnerIndex = this.wins[0] > this.wins[1] ? 0 : 1;
    this.winnerName = this.fighters[winnerIndex].def.name;
    this.fighters[winnerIndex].state = STATE.WIN;
    this.screen = SCREEN_MATCH_END;
    this.banner = null;
    this.effects.embers(24);
  }

  update(dt) {
    this.time += dt;
    this.bannerT += dt;
    this.effects.update(dt);
    const [a, b] = this.fighters;

    switch (this.screen) {
      case SCREEN_TITLE: {
        a.update(dt, NO_INPUT, b, this.effects);
        b.update(dt, NO_INPUT, a, this.effects);
        if (confirmPressed()) this.startMatch();
        break;
      }
      case SCREEN_INTRO: {
        a.update(dt, NO_INPUT, b, this.effects);
        b.update(dt, NO_INPUT, a, this.effects);
        this.phaseT += dt;
        if (this.phaseT >= 1.15 && this.banner !== 'FIGHT!') this.setBanner('FIGHT!', null, 110, '#ffd23e');
        if (this.phaseT >= 1.65) {
          this.screen = SCREEN_FIGHT;
          this.banner = null;
        }
        break;
      }
      case SCREEN_FIGHT: {
        if (this.effects.freeze > 0) {
          this.effects.freeze -= dt; // hitstop: a landed blow hangs for a beat
          break;
        }
        a.update(dt, readPlayer(0), b, this.effects);
        b.update(dt, readPlayer(1), a, this.effects);
        separate(a, b);
        const outcome = resolveHits(a, b, this.effects);
        this.timer -= dt;
        if (outcome === 'ko') {
          this.endRound(a.health > 0 ? 0 : 1, true);
        } else if (this.timer <= 0) {
          this.timer = 0;
          if (a.health !== b.health) this.endRound(a.health > b.health ? 0 : 1, false);
          else this.startRound(); // a dead-even round is simply fought again
        }
        break;
      }
      case SCREEN_ROUND_END: {
        a.update(dt, NO_INPUT, b, this.effects);
        b.update(dt, NO_INPUT, a, this.effects);
        this.phaseT += dt;
        if (this.phaseT >= 2.3) {
          if (this.wins[0] >= ROUNDS_TO_WIN || this.wins[1] >= ROUNDS_TO_WIN) this.finishMatch();
          else {
            this.round += 1;
            this.startRound();
          }
        }
        break;
      }
      case SCREEN_MATCH_END: {
        a.update(dt, NO_INPUT, b, this.effects);
        b.update(dt, NO_INPUT, a, this.effects);
        if (Math.random() < dt * 2.2) this.effects.embers(2);
        if (confirmPressed()) this.startMatch();
        break;
      }
      default:
        break;
    }
  }

  view() {
    return {
      screen: this.screen,
      fighters: this.fighters,
      effects: this.effects,
      round: this.round,
      wins: this.wins,
      timer: this.timer,
      banner: this.banner,
      subBanner: this.subBanner,
      bannerSize: this.bannerSize,
      bannerColor: this.bannerColor,
      bannerT: this.bannerT,
      time: this.time,
      winnerName: this.winnerName,
    };
  }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
installInput(window);

const match = new Match();
const params = new URLSearchParams(window.location.search);
if (params.has('shot')) stageShot(params.get('shot'), match);

let lastScreen = '';
let last = performance.now();
let accumulator = 0;

function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (accumulator >= STEP) {
    if (match.frozen) match.time += STEP;
    else match.update(STEP);
    endStep();
    accumulator -= STEP;
  }
  if (match.screen !== lastScreen) {
    lastScreen = match.screen;
    status.textContent = {
      [SCREEN_TITLE]: 'Clash of Embers. Press Enter to fight.',
      [SCREEN_INTRO]: `Round ${match.round}. Get ready.`,
      [SCREEN_FIGHT]: 'Fighting.',
      [SCREEN_ROUND_END]: match.banner ?? 'Round over.',
      [SCREEN_MATCH_END]: `${match.winnerName} wins the match. Press Enter for a rematch.`,
    }[match.screen] ?? '';
  }
  render(ctx, match.view());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
