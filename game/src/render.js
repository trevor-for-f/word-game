// render.js: draws the world into the DOM. It owns no game rules — it only
// shows what world.js says, so the same render serves a live player and the
// screenshot scenes. The board's 25 tiles are built once and updated in place.
import { CHAIN_STEP, GRID_COLS, LETTER_VALUES, MODES } from './config.js';
import { pathWord } from './world.js';

const $ = (id) => document.getElementById(id);

let tiles = [];

function chainMultiplierText(chain) {
  return `×${(1 + CHAIN_STEP * (chain - 1)).toFixed(2)}`;
}

/** Build the 25 tile buttons once, inside #board. */
export function buildBoard() {
  const board = $('board');
  board.innerHTML = '';
  tiles = [];
  for (let i = 0; i < GRID_COLS * GRID_COLS; i += 1) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.cell = String(i);
    tile.setAttribute('aria-label', `Tile ${i + 1}`);
    board.appendChild(tile);
    tiles.push(tile);
  }
}

function renderTiles(world) {
  const pathSet = new Map(world.path.map((cell, order) => [cell, order + 1]));
  for (let i = 0; i < tiles.length; i += 1) {
    const tile = tiles[i];
    const cell = world.cells[i];
    if (cell === undefined) continue;
    tile.classList.toggle('star', cell.star);
    tile.classList.toggle('in-path', pathSet.has(i));
    tile.classList.toggle('chain-letter', world.chainLetter !== null && cell.letter === world.chainLetter && !pathSet.has(i));
    const order = pathSet.get(i);
    tile.innerHTML = `${cell.letter}<span class="val">${LETTER_VALUES[cell.letter] ?? 1}</span>` +
      (order !== undefined ? `<span class="order">${order}</span>` : '');
  }
}

function renderFoundList(world, listEl, emptyEl) {
  listEl.innerHTML = '';
  const entries = [...world.wordsFound].reverse();
  for (const entry of entries) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="w">${entry.word}</span>` +
      `<span class="c">chain ${entry.chain}</span>` +
      `<span class="p">+${entry.points}</span>`;
    listEl.appendChild(li);
  }
  if (emptyEl !== null) emptyEl.classList.toggle('hidden', entries.length > 0);
}

/** Draw the whole world: screens, HUD, board, tray, lists, message. */
export function render(world) {
  $('screen-title').classList.toggle('hidden', world.screen !== 'title');
  $('screen-play').classList.toggle('hidden', world.screen !== 'play');
  $('screen-over').classList.toggle('hidden', world.screen !== 'over');
  $('best-score').textContent = String(world.best);

  if (world.screen === 'title') return;

  if (world.screen === 'play') {
    $('hud-score').textContent = String(world.score);
    $('hud-chain').textContent = chainMultiplierText(Math.max(world.chain, 1));
    $('hud-level').textContent = String(world.level);
    $('hud-words').textContent = String(world.wordsFound.length);
    const config = MODES[world.mode] ?? MODES.classic;
    const fraction = Math.max(0, world.timeLeft / config.seconds);
    const fill = $('timer-fill');
    fill.style.width = `${Math.round(fraction * 100)}%`;
    fill.classList.toggle('low', world.timeLeft <= 10);
    $('timer-secs').textContent = String(Math.ceil(world.timeLeft));
    $('timer-mode').textContent = config.label;
    const banner = $('chain-banner');
    if (world.chainLetter === null) {
      banner.innerHTML = 'Spell any word to open the chain!';
    } else {
      banner.innerHTML = `Next word must start with <span class="big">${world.chainLetter}</span> — gold tiles are your friends`;
    }
    renderTiles(world);
    const word = pathWord(world);
    const current = $('current-word');
    current.textContent = word === '' ? 'tap letters to spell…' : word;
    current.classList.toggle('empty', word === '');
    renderFoundList(world, $('found-list'), $('found-empty'));
    const message = $('message');
    message.textContent = world.message;
    message.className = `message ${world.messageKind || 'info'}`;
    $('status').textContent = `${word === '' ? '' : `Word so far: ${word}. `}${world.message}`;
  }

  if (world.screen === 'over' && world.stats !== null) {
    const stats = world.stats;
    $('final-score').textContent = String(stats.score);
    $('new-best').classList.toggle('hidden', !stats.isBest);
    $('stat-words').textContent = String(stats.words);
    $('stat-longest').textContent = stats.longest === '' ? '—' : stats.longest;
    $('stat-chain').textContent = String(stats.bestChain);
    $('stat-level').textContent = String(stats.level);
    renderFoundList(world, $('over-list'), null);
  }
}

/** Shake the tiles of a rejected word, then clear the shake. */
export function flashBadPath(world) {
  for (const index of world.path) {
    const tile = tiles[index];
    if (tile === undefined) continue;
    tile.classList.add('flash-bad');
    window.setTimeout(() => tile.classList.remove('flash-bad'), 350);
  }
}
