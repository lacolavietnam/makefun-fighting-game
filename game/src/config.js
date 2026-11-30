// Shared constants for Clash of Embers: the arena, the physics, the moves and the two fighters.
// Everything is in a fixed 1280x720 logical field so the game looks the same at any window size.

export const FIELD = { width: 1280, height: 720, ground: 626, left: 64, right: 1216 };
export const STEP = 1 / 60;
export const GRAVITY = 2500;
export const MAX_HEALTH = 100;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;

/** How far a fighter's centre can be pushed; bodies may not overlap or leave the arena. */
export const BODY_HALF = 30;
export const BODY_HEIGHT = 168;

/**
 * The two moves. Times are seconds: startup (wind-up, cannot hit yet), active (the frames that
 * can land), recovery (vulnerable cool-down). reach is how far past the fist/foot the hit lands,
 * measured from the fighter's centre; stun is how long the victim reels; knock is pushback speed.
 */
export const MOVES = {
  punch: { startup: 0.1, active: 0.09, recovery: 0.15, reach: 96, damage: 6, stun: 0.24, blockstun: 0.12, knock: 150, chip: 1, hitstop: 0.045 },
  kick: { startup: 0.19, active: 0.11, recovery: 0.25, reach: 128, damage: 11, stun: 0.36, blockstun: 0.18, knock: 300, chip: 2, hitstop: 0.08 },
};

export const FIGHTER_DEFS = [
  {
    name: 'BLAZE',
    epithet: 'THE EMBER FIST',
    main: '#ff7a45',
    dark: '#a52f16',
    light: '#ffd23e',
    trim: '#fff3d6',
    skin: '#f0b183',
    hair: '#40200f',
  },
  {
    name: 'VOLT',
    epithet: 'THE AZURE STORM',
    main: '#38b6ff',
    dark: '#14549e',
    light: '#a9ecff',
    trim: '#eaf9ff',
    skin: '#e8a97e',
    hair: '#0d2440',
  },
];

/** Keyboard controls, one set per player, both on the same keyboard. */
export const CONTROLS = [
  { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', label: 'A/D move · W jump · S block · F punch · G kick' },
  { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'KeyK', kick: 'KeyL', label: '←/→ move · ↑ jump · ↓ block · K punch · L kick' },
];
