// shots.js: the screenshot scenes behind ?shot=start|play|end. Each one plays
// the real rules forward from a fresh seeded world, steered by a simple
// autopilot (findWord: the first spellable dictionary word on the board), so
// every frame is what a real game looks like and the same seed always gives
// the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createWorld, findWord, startGame, submitWord, tick } from './world.js';

const PLAY_WORDS = 3;
const END_WORDS = 7;

/** Play `count` words with the autopilot; returns how many it managed. */
function autoplay(world, count) {
  let played = 0;
  for (let i = 0; i < count; i += 1) {
    const found = findWord(world, world.chainLetter);
    if (found === null) break;
    world.path = [...found.path];
    submitWord(world);
    played += 1;
  }
  return played;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'play' || name === 'end') {
    startGame(world, 'classic');
    const target = name === 'end' ? END_WORDS : PLAY_WORDS;
    autoplay(world, target);
    if (name === 'play') {
      // Leave a word half-spelled, so the frame shows a path in progress.
      const next = findWord(world, world.chainLetter);
      if (next !== null) {
        world.path = next.path.slice(0, Math.min(3, next.path.length - 1));
        world.message = `Chain x${world.chain + 1} is waiting — finish the word!`;
        world.messageKind = 'info';
      }
      world.timeLeft = 62;
      return { world, screen: SCREEN_PLAY };
    }
    // End scene: run the clock out so the game-over screen is real.
    world.timeLeft = 0.5;
    tick(world, 1);
    return { world, screen: SCREEN_OVER };
  }
  world.screen = SCREEN_TITLE;
  return { world, screen: SCREEN_TITLE };
}

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };
