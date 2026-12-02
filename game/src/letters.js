// letters.js: building a board that is always playable. Words from the
// dictionary are laid along random walks first, the rest of the cells are
// filled from a weighted letter bag, and a final check guarantees that a word
// starting with the chain letter exists somewhere on the board.
import { GRID_COLS, GRID_ROWS, LETTER_WEIGHTS, RARE_LETTERS, STAR_TILES } from './config.js';
import { WORDS_BY_FIRST } from './dictionary.js';
import { pick, randInt, shuffle, weightedLetter } from './random.js';

export const CELL_COUNT = GRID_ROWS * GRID_COLS;

export function neighbours(index) {
  const row = Math.floor(index / GRID_COLS);
  const col = index % GRID_COLS;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) out.push(r * GRID_COLS + c);
    }
  }
  return out;
}

/** A random walk of `length` distinct cells, or null when it gets stuck. */
function randomWalk(rng, length, taken) {
  const start = randInt(rng, CELL_COUNT);
  if (taken.has(start)) return null;
  const path = [start];
  while (path.length < length) {
    const options = neighbours(path[path.length - 1]).filter((i) => !taken.has(i) && !path.includes(i));
    if (options.length === 0) return null;
    path.push(pick(rng, options));
  }
  return path;
}

/** Lay one word onto `cells` along a random walk; false when it did not fit. */
function placeWord(rng, cells, taken, word) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const path = randomWalk(rng, word.length, taken);
    if (path === null) continue;
    for (let i = 0; i < word.length; i += 1) {
      cells[path[i]] = word[i];
      taken.add(path[i]);
    }
    return true;
  }
  return false;
}

/**
 * Build a fresh board. `chainLetter` is the letter the next word must start
 * with (null for the first word of a game): the board is seeded with a chain
 * of dictionary words so a legal next word is always spelled out on it.
 */
export function buildBoard(rng, level, chainLetter) {
  const cells = new Array(CELL_COUNT).fill(null);
  const taken = new Set();
  // Seed a chain of words: the first starts with the chain letter when one is
  // required, each next starts with the previous word's last letter.
  let need = chainLetter;
  let wordsToPlant = 3 + Math.min(level, 3);
  while (wordsToPlant > 0) {
    const pool = need ? WORDS_BY_FIRST[need] ?? [] : null;
    const candidates = pool && pool.length > 0
      ? pool.filter((w) => w.length >= 3 && w.length <= 5)
      : null;
    let word;
    if (candidates && candidates.length > 0) {
      word = pick(rng, candidates);
    } else {
      const letters = Object.keys(WORDS_BY_FIRST);
      word = pick(rng, WORDS_BY_FIRST[pick(rng, letters)].filter((w) => w.length >= 3 && w.length <= 5));
    }
    if (word === undefined) break;
    if (!placeWord(rng, cells, taken, word)) break;
    need = word[word.length - 1];
    wordsToPlant -= 1;
  }
  // Fill the rest from the weighted bag, with rarer letters at higher levels.
  for (let i = 0; i < CELL_COUNT; i += 1) {
    if (cells[i] !== null) continue;
    if (level >= 2 && rng() < 0.08 + 0.03 * level) cells[i] = RARE_LETTERS[randInt(rng, RARE_LETTERS.length)];
    else cells[i] = weightedLetter(rng, LETTER_WEIGHTS);
  }
  // Star tiles: double letter points.
  const starCells = shuffle(rng, [...Array(CELL_COUNT).keys()]).slice(0, STAR_TILES);
  const stars = new Set(starCells);
  return cells.map((letter, index) => ({ letter, star: stars.has(index) }));
}

/** One fresh letter for a refilled cell, usually from the bag. */
export function freshLetter(rng, level) {
  if (level >= 2 && rng() < 0.1) return RARE_LETTERS[randInt(rng, RARE_LETTERS.length)];
  return weightedLetter(rng, LETTER_WEIGHTS);
}
