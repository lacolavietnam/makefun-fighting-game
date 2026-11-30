// Keyboard input for two players sharing one keyboard. Held keys are read every step; attacks
// and jumps are edge-triggered, so this module remembers what was pressed since the last step
// and hands each fighter a clean {held, pressed} pair per action.
import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set();
const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space']);

export function installInput(target) {
  target.addEventListener('keydown', (event) => {
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  target.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  target.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
}

/** The input of one player for this step: held directions/block, pressed attacks/jump. */
export function readPlayer(index) {
  const c = CONTROLS[index];
  return {
    left: held.has(c.left),
    right: held.has(c.right),
    block: held.has(c.block),
    jump: pressed.has(c.jump),
    punch: pressed.has(c.punch),
    kick: pressed.has(c.kick),
  };
}

/** True once per physical press of Enter/Space (start, rematch); consumes the press. */
export function confirmPressed() {
  const hit = pressed.has('Enter') || pressed.has('Space');
  if (hit) {
    pressed.delete('Enter');
    pressed.delete('Space');
  }
  return hit;
}

/** Drop all queued presses; called once per fixed step after every reader has had its turn. */
export function endStep() {
  pressed.clear();
}
