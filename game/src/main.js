// main.js: the entry point. In normal play it boots the title screen, wires
// the buttons and runs the clock; with ?shot=start|play|end&seed=N it stages
// one deterministic scene for screenshots and draws it once.
import { EVENT_INVALID, EVENT_LEVEL, EVENT_OVER, EVENT_WORD, createWorld, shuffleBoard, startGame, tick, toTitle } from './world.js';
import { bindInput } from './input.js';
import { buildBoard, flashBadPath, render } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

if (shot !== null) {
  // Screenshot mode: one frozen frame, no clock, no input.
  const { world } = stageShot(shot, seed);
  buildBoard();
  render(world);
} else {
  const world = createWorld((Date.now() % 2147483647) || 1);
  buildBoard();
  render(world);

  const hooks = {
    onWord(events) {
      if (events & EVENT_WORD) sfx.good(world.chain);
      if (events & EVENT_LEVEL) sfx.level();
      if (events & EVENT_INVALID) {
        sfx.bad();
        flashBadPath(world);
      }
      if (events & EVENT_OVER) sfx.over();
    },
    onShuffle() {
      if (shuffleBoard(world)) sfx.pick();
    },
    onChange() {
      render(world);
    },
  };
  bindInput(world, document.getElementById('board'), hooks);

  const muteBtn = document.getElementById('mute-btn');
  const updateMute = () => { muteBtn.textContent = isMuted() ? '🔇 Muted' : '🔊 Sound'; };
  muteBtn.addEventListener('click', () => {
    setMuted(!isMuted());
    updateMute();
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') {
      setMuted(!isMuted());
      updateMute();
    }
  });

  document.getElementById('play-classic').addEventListener('click', () => {
    startGame(world, 'classic');
    render(world);
  });
  document.getElementById('play-blitz').addEventListener('click', () => {
    startGame(world, 'blitz');
    render(world);
  });
  document.getElementById('play-again').addEventListener('click', () => {
    startGame(world, world.mode);
    render(world);
  });
  document.getElementById('back-title').addEventListener('click', () => {
    toTitle(world);
    render(world);
  });

  // The clock: 60 frames a second, one tick sound in each of the last 5 seconds.
  let last = performance.now();
  let lastWholeSecond = -1;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const events = tick(world, dt);
    if (events & EVENT_OVER) sfx.over();
    const whole = Math.ceil(world.timeLeft);
    if (world.screen === 'play' && world.timeLeft <= 5.5 && whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      sfx.tick();
    }
    render(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
