// Boot and the one loop for Paper Starfall. Input is read every frame, the
// world advances in fixed 1/60 steps, and the renderer paints the result.
// Screens: title, play, paused, and game over. Restarting is instant: a fresh
// world replaces the old one in the same frame the player confirms.
//
// ?shot=cover|wave|over|title stages a deterministic screenshot scene and
// sets window.__shotReady. ?test=1 runs the headless self-test and prints its
// verdict into the page title and the status line.

import { STAGE, STEP_SECONDS } from './config.js';
import { createSeededRandom } from './random.js';
import {
  EVENT_GAME_OVER, EVENT_GRAZE, EVENT_HIT, EVENT_KILL, EVENT_POWERUP,
  EVENT_SHARD, EVENT_SHOT, EVENT_WAVE_CLEAR, createWorld, stepWorld,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
} from './render.js';
import { createAudioEngine } from './audio.js';
import { stageShotScene } from './shots.js';
import { runSelfTest } from './selftest.js';

const BEST_SCORE_KEY = 'paper-starfall-best';
const MAX_FRAME_SECONDS = 0.25;

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261201;

const renderer = createRenderer(canvas);
const input = createInput(canvas, STAGE.width, STAGE.height);
const audio = createAudioEngine();

function readBestScore() {
  try {
    const value = Number.parseInt(window.localStorage.getItem(BEST_SCORE_KEY) ?? '', 10);
    return Number.isInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Storage can be unavailable; the run still plays and scores normally.
  }
}

let bestScore = readBestScore();
let world = createWorld(createSeededRandom(seed));
let screen = SCREEN_TITLE;

function startRun() {
  world = createWorld(createSeededRandom(seed));
  screen = SCREEN_PLAY;
  statusLine.textContent = 'Paper Starfall started. Wave 1.';
}

function playEventSounds(events) {
  if (events & EVENT_SHOT) audio.playShot();
  if (events & EVENT_KILL) audio.playKill();
  if (events & EVENT_GRAZE) audio.playGraze();
  if (events & EVENT_SHARD) audio.playShard();
  if (events & EVENT_POWERUP) audio.playPowerup();
  if (events & EVENT_HIT) audio.playHit();
  if (events & EVENT_WAVE_CLEAR) audio.playWaveClear();
  if (events & EVENT_GAME_OVER) audio.playGameOver();
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_CONFIRM) {
    audio.unlockAudio();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startRun();
  }
  if (actions & ACTION_PAUSE) {
    if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
    else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  }
}

function currentControls() {
  const aim = input.readAim();
  return {
    moveX: input.readMoveX(),
    moveY: input.readMoveY(),
    aimX: aim.x,
    aimY: aim.y,
    aimSeen: aim.seen,
    firing: input.isFiring(),
  };
}

function frame(nowMs) {
  handleActions();
  if (screen === SCREEN_PLAY) {
    const elapsed = Math.min((nowMs - lastFrameMs) / 1000, MAX_FRAME_SECONDS);
    accumulator += elapsed;
    const controls = currentControls();
    while (accumulator >= STEP_SECONDS) {
      const events = stepWorld(world, STEP_SECONDS, controls);
      playEventSounds(events);
      accumulator -= STEP_SECONDS;
      if (world.over) {
        screen = SCREEN_OVER;
        if (world.score > bestScore) {
          bestScore = world.score;
          saveBestScore(bestScore);
        }
        statusLine.textContent = `Game over. Final score ${world.score}.`;
        break;
      }
    }
  }
  lastFrameMs = nowMs;
  renderer.draw(world, screen, bestScore);
  window.requestAnimationFrame(frame);
}

let lastFrameMs = 0;
let accumulator = 0;

const shotName = params.get('shot');
if (params.get('test') === '1') {
  const verdict = runSelfTest();
  document.title = verdict;
  statusLine.textContent = verdict;
  renderer.draw(world, SCREEN_TITLE, bestScore);
  window.__shotReady = true;
} else if (shotName) {
  screen = stageShotScene(world, shotName);
  renderer.draw(world, screen, bestScore);
  renderer.draw(world, screen, bestScore);
  window.__shotReady = true;
} else {
  window.requestAnimationFrame((nowMs) => {
    lastFrameMs = nowMs;
    window.requestAnimationFrame(frame);
  });
}
