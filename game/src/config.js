// LexiChain — the word game where every word links to the last one.
// config.js: the single place for every number that tunes the game.
export const GRID_ROWS = 5;
export const GRID_COLS = 5;
export const MIN_WORD = 3;
export const MAX_WORD = 8;

// Timer (seconds). Classic is the relaxed round, Blitz is the sprint.
export const MODES = {
  classic: { label: 'Classic', seconds: 90, bonusPerWord: 4, maxTime: 120 },
  blitz: { label: 'Blitz', seconds: 45, bonusPerWord: 3, maxTime: 90 },
};

// Level up after this many accepted words; a level adds time and rarer letters.
export const WORDS_PER_LEVEL = 4;
export const LEVEL_TIME_BONUS = 10;

// Length bonuses, added to the letter total before the chain multiplier.
export const LENGTH_BONUS = { 5: 5, 6: 10, 7: 15, 8: 25 };

// Chain multiplier: word n of a chain scores x(1 + 0.25 * (n - 1)).
export const CHAIN_STEP = 0.25;

// A star tile doubles its letter's points. How many stars a fresh board holds.
export const STAR_TILES = 3;

// Scrabble-style letter values.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// How often each letter shows up when a cell is filled at random (weights).
export const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

// Rarer letters creep in as the level rises: the board is seeded from dictionary
// words first, then filled from this bag, so a word is always findable.
export const RARE_LETTERS = 'JKQXZ';
