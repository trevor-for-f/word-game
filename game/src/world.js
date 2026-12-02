// world.js: the whole game state and its rules. No DOM here: the render
// module draws whatever this state says, so the same world can be driven by
// a player, by the screenshot autopilot, or by a test.
import {
  CHAIN_STEP, GRID_COLS, GRID_ROWS, LENGTH_BONUS, LETTER_VALUES, LEVEL_TIME_BONUS,
  MAX_WORD, MIN_WORD, MODES, STAR_TILES, WORDS_PER_LEVEL,
} from './config.js';
import { MAX_DICT_WORD, WORD_SET, WORDS_BY_FIRST } from './dictionary.js';
import { buildBoard, freshLetter, neighbours } from './letters.js';
import { makeRng, randInt, shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_WORD = 1;
export const EVENT_LEVEL = 2;
export const EVENT_OVER = 4;
export const EVENT_INVALID = 8;

const BEST_KEY = 'lexichain-best';

/** A brand-new world, on the title screen, no round running. */
export function createWorld(seed = 1) {
  return {
    rng: makeRng(seed),
    seed,
    screen: SCREEN_TITLE,
    mode: 'classic',
    cells: [],
    path: [],
    chainLetter: null,
    wordsFound: [],
    usedWords: new Set(),
    score: 0,
    chain: 0,
    level: 1,
    wordsThisLevel: 0,
    timeLeft: MODES.classic.seconds,
    timeMax: MODES.classic.maxTime,
    best: readBest(),
    message: '',
    messageKind: '',
    muted: false,
    lastWord: null,
    stats: null,
  };
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // No storage (private mode, screenshots): the best score just does not persist.
  }
}

/** Start a round in `mode` from a fresh seeded board. */
export function startGame(world, mode = 'classic') {
  const config = MODES[mode] ?? MODES.classic;
  world.mode = mode;
  world.screen = SCREEN_PLAY;
  world.cells = buildBoard(world.rng, 1, null);
  world.path = [];
  world.chainLetter = null;
  world.wordsFound = [];
  world.usedWords = new Set();
  world.score = 0;
  world.chain = 0;
  world.level = 1;
  world.wordsThisLevel = 0;
  world.timeLeft = config.seconds;
  world.timeMax = config.maxTime;
  world.message = `Spell any word of ${MIN_WORD}+ letters to open the chain!`;
  world.messageKind = 'info';
  world.lastWord = null;
  world.stats = null;
  return world;
}

/** The word spelled by the current path, or '' when nothing is picked. */
export function pathWord(world) {
  return world.path.map((i) => world.cells[i].letter).join('');
}

/** Can `index` extend the current path? (free cell, adjacent to the last one) */
export function canExtend(world, index) {
  if (world.path.includes(index)) return false;
  if (world.path.length === 0) return true;
  return neighbours(world.path[world.path.length - 1]).includes(index);
}

export function addToPath(world, index) {
  if (world.screen !== SCREEN_PLAY) return false;
  if (!canExtend(world, index)) return false;
  world.path.push(index);
  return true;
}

/** Tap the last tile again to take it back off the path. */
export function backtrack(world, index) {
  if (world.path.length > 0 && world.path[world.path.length - 1] === index) {
    world.path.pop();
    return true;
  }
  return false;
}

export function clearPath(world) {
  world.path = [];
}

/** Points for `word` on `path`, before the chain multiplier. */
export function basePoints(world, word, path) {
  let total = 0;
  for (let i = 0; i < word.length; i += 1) {
    let value = LETTER_VALUES[word[i]] ?? 1;
    if (world.cells[path[i]].star) value *= 2;
    total += value;
  }
  total += LENGTH_BONUS[word.length] ?? 0;
  return total;
}

function chainMultiplier(chain) {
  return 1 + CHAIN_STEP * (chain - 1);
}

/** Check the current path as a word. Returns { ok, reason } when it fails. */
export function validateWord(world) {
  const word = pathWord(world);
  if (word.length < MIN_WORD) return { ok: false, reason: `Too short — words need ${MIN_WORD}+ letters.` };
  if (world.chainLetter !== null && word[0] !== world.chainLetter) {
    return { ok: false, reason: `The chain needs a word starting with ${world.chainLetter}.` };
  }
  if (world.usedWords.has(word)) return { ok: false, reason: `${word} is already in your chain.` };
  if (!WORD_SET.has(word)) return { ok: false, reason: `${word} is not in the word list.` };
  return { ok: true, word };
}

/**
 * Accept the current path as a word: score it, collapse the board, refill,
 * grow the chain, and level up when due. Returns an event mask.
 */
export function submitWord(world) {
  const check = validateWord(world);
  if (!check.ok) {
    world.message = check.reason;
    world.messageKind = 'bad';
    return EVENT_INVALID;
  }
  const word = check.word;
  const path = [...world.path];
  const chain = world.chain + 1;
  const points = Math.round(basePoints(world, word, path) * chainMultiplier(chain));
  world.score += points;
  world.chain = chain;
  world.chainLetter = word[word.length - 1];
  world.usedWords.add(word);
  world.wordsFound.push({ word, points, chain });
  world.lastWord = { word, points, chain };
  world.wordsThisLevel += 1;
  const config = MODES[world.mode];
  world.timeLeft = Math.min(world.timeMax, world.timeLeft + config.bonusPerWord);
  collapseAndRefill(world, path);
  world.path = [];
  let events = EVENT_WORD;
  if (world.wordsThisLevel >= WORDS_PER_LEVEL) {
    world.level += 1;
    world.wordsThisLevel = 0;
    world.timeLeft = Math.min(world.timeMax, world.timeLeft + LEVEL_TIME_BONUS);
    world.cells = buildBoard(world.rng, world.level, world.chainLetter);
    world.message = `Level ${world.level}! Fresh board, +${LEVEL_TIME_BONUS}s — and ${points} for ${word}.`;
    world.messageKind = 'good';
    return events | EVENT_LEVEL;
  }
  world.message = `+${points} · ${word} · chain x${chainMultiplier(chain).toFixed(2)}`;
  world.messageKind = 'good';
  return events;
}

/** Used tiles vanish; the columns above fall down; new letters drop in. */
function collapseAndRefill(world, path) {
  const used = new Set(path);
  for (let col = 0; col < GRID_COLS; col += 1) {
    const kept = [];
    for (let row = GRID_ROWS - 1; row >= 0; row -= 1) {
      const index = row * GRID_COLS + col;
      if (!used.has(index)) kept.push(world.cells[index]);
    }
    let row = GRID_ROWS - 1;
    for (const cell of kept) {
      world.cells[row * GRID_COLS + col] = cell;
      row -= 1;
    }
    while (row >= 0) {
      world.cells[row * GRID_COLS + col] = { letter: freshLetter(world.rng, world.level), star: false };
      row -= 1;
    }
  }
  // A few new stars keep the board rewarding.
  const plain = [];
  for (let i = 0; i < world.cells.length; i += 1) if (!world.cells[i].star) plain.push(i);
  shuffle(world.rng, plain);
  const starsNow = world.cells.filter((c) => c.star).length;
  for (let i = 0; i < Math.max(0, STAR_TILES - starsNow) && i < plain.length; i += 1) {
    world.cells[plain[i]].star = true;
  }
  ensurePlayable(world);
}

/**
 * Guarantee a word starting with the chain letter is spellable: if none is,
 * overwrite three cells along a random walk with such a word's letters.
 */
export function ensurePlayable(world) {
  if (world.chainLetter === null) return;
  if (findWord(world, world.chainLetter) !== null) return;
  const pool = (WORDS_BY_FIRST[world.chainLetter] ?? []).filter((w) => w.length >= 3 && w.length <= 5);
  if (pool.length === 0) return;
  const word = pool[randInt(world.rng, pool.length)];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const start = randInt(world.rng, world.cells.length);
    const walk = [start];
    while (walk.length < word.length) {
      const options = neighbours(walk[walk.length - 1]).filter((i) => !walk.includes(i));
      if (options.length === 0) break;
      walk.push(options[randInt(world.rng, options.length)]);
    }
    if (walk.length !== word.length) continue;
    for (let i = 0; i < word.length; i += 1) world.cells[walk[i]] = { letter: word[i], star: false };
    return;
  }
}

/** Find a spellable dictionary word on the board, optionally starting with `first`. */
export function findWord(world, first = null, maxLen = 6) {
  const limit = Math.min(maxLen, MAX_DICT_WORD, MAX_WORD);
  const cells = world.cells;
  const seen = new Set();
  function dfs(index, path, word) {
    if (word.length >= MIN_WORD && WORD_SET.has(word) && !world.usedWords.has(word)) return { word, path: [...path] };
    if (word.length >= limit) return null;
    for (const next of neighbours(index)) {
      if (path.includes(next)) continue;
      const nextWord = word + cells[next].letter;
      // Prune: no dictionary word starts with this prefix.
      if (!hasPrefix(nextWord)) continue;
      const found = dfs(next, [...path, next], nextWord);
      if (found !== null) return found;
    }
    return null;
  }
  const starts = [...Array(cells.length).keys()];
  shuffle(world.rng, starts);
  for (const start of starts) {
    if (first !== null && cells[start].letter !== first) continue;
    if (seen.has(start)) continue;
    seen.add(start);
    const found = dfs(start, [start], cells[start].letter);
    if (found !== null) return found;
  }
  return null;
}

/** Is any dictionary word prefixed by `prefix`? (Checked against a prefix set.) */
const PREFIXES = new Set();
for (const word of WORD_SET) {
  for (let i = 1; i < word.length; i += 1) PREFIXES.add(word.slice(0, i));
}
function hasPrefix(prefix) {
  return PREFIXES.has(prefix) || WORD_SET.has(prefix);
}

/** Shuffle the board's letters (keeps the stars); costs 5 seconds. */
export function shuffleBoard(world) {
  if (world.screen !== SCREEN_PLAY || world.timeLeft <= 5) return false;
  const letters = world.cells.map((c) => c.letter);
  shuffle(world.rng, letters);
  for (let i = 0; i < world.cells.length; i += 1) world.cells[i].letter = letters[i];
  world.timeLeft -= 5;
  world.path = [];
  ensurePlayable(world);
  world.message = 'Board shuffled (−5s). The chain letter still rules!';
  world.messageKind = 'info';
  return true;
}

/** Advance the clock by `dt` seconds; returns an event mask. */
export function tick(world, dt) {
  if (world.screen !== SCREEN_PLAY) return EVENT_NONE;
  world.timeLeft -= dt;
  if (world.timeLeft > 0) return EVENT_NONE;
  world.timeLeft = 0;
  world.screen = SCREEN_OVER;
  const longest = world.wordsFound.reduce((best, entry) => (entry.word.length > best.length ? entry.word : best), '');
  world.stats = {
    score: world.score,
    words: world.wordsFound.length,
    longest,
    bestChain: world.chain,
    level: world.level,
    isBest: world.score > world.best && world.score > 0,
  };
  if (world.stats.isBest) {
    world.best = world.score;
    saveBest(world.score);
  }
  world.message = '';
  return EVENT_OVER;
}

/** Back to the title screen, keeping the best score. */
export function toTitle(world) {
  world.screen = SCREEN_TITLE;
  world.path = [];
  world.stats = null;
}
