// input.js: mouse, touch and keyboard play. Tiles are clicked (or dragged
// across) in order; typing letters picks the matching adjacent tile; Enter
// submits, Backspace takes the last tile back, Esc clears the path.
import { addToPath, backtrack, clearPath, pathWord, submitWord } from './world.js';
import { sfx } from './sound.js';

/**
 * Wire the board and the keyboard. `hooks` is what the game does on each
 * action: onWord (a word was submitted), onTick (clock sound), onChange (any
 * path change, so the render can update).
 */
export function bindInput(world, board, hooks) {
  let dragging = false;

  function pressTile(index) {
    if (world.path.length > 0 && world.path[world.path.length - 1] === index) {
      backtrack(world, index);
      hooks.onChange();
      return;
    }
    if (addToPath(world, index)) {
      sfx.pick();
      hooks.onChange();
    }
  }

  board.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('[data-cell]');
    if (tile === null) return;
    event.preventDefault();
    dragging = true;
    pressTile(Number(tile.dataset.cell));
  });
  board.addEventListener('pointerover', (event) => {
    if (!dragging) return;
    const tile = event.target.closest('[data-cell]');
    if (tile === null) return;
    pressTile(Number(tile.dataset.cell));
  });
  window.addEventListener('pointerup', () => { dragging = false; });

  window.addEventListener('keydown', (event) => {
    if (world.screen !== 'play') return;
    if (event.key === 'Enter') {
      hooks.onWord(submitWord(world));
      hooks.onChange();
    } else if (event.key === 'Escape') {
      clearPath(world);
      hooks.onChange();
    } else if (event.key === 'Backspace') {
      if (world.path.length > 0) {
        world.path.pop();
        hooks.onChange();
      }
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      // Type a letter: take the first adjacent free tile spelling it.
      const last = world.path.length === 0 ? null : world.path[world.path.length - 1];
      const candidates = [];
      for (let i = 0; i < world.cells.length; i += 1) {
        if (world.cells[i].letter !== letter || world.path.includes(i)) continue;
        if (last === null) candidates.push(i);
        else {
          const lr = Math.floor(last / 5);
          const lc = last % 5;
          const r = Math.floor(i / 5);
          const c = i % 5;
          if (Math.abs(r - lr) <= 1 && Math.abs(c - lc) <= 1) candidates.push(i);
        }
      }
      if (candidates.length > 0) {
        addToPath(world, candidates[0]);
        sfx.pick();
        hooks.onChange();
      }
    }
  });

  // The word tray's buttons.
  const submit = document.getElementById('submit-word');
  const clear = document.getElementById('clear-word');
  const shuffle = document.getElementById('shuffle-board');
  if (submit !== null) {
    submit.addEventListener('click', () => {
      hooks.onWord(submitWord(world));
      hooks.onChange();
    });
  }
  if (clear !== null) {
    clear.addEventListener('click', () => {
      clearPath(world);
      hooks.onChange();
    });
  }
  if (shuffle !== null) {
    shuffle.addEventListener('click', () => {
      hooks.onShuffle();
      hooks.onChange();
    });
  }
}

export { pathWord };
