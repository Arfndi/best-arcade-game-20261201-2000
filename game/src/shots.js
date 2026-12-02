// Deterministic screenshot scenes for Paper Starfall. Each ?shot= scene
// stages the real world with the game's own spawn and scoring rules, then
// steps it briefly, so every captured frame is a genuine render of the game
// at a readable moment: cover action, a harder wave, game over, and title.

import { STEP_SECONDS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import {
  KIND_BULWARK, KIND_CROWN, KIND_DART, KIND_SPLITTER, KIND_WEAVER,
  spawnEnemy, stepWorld,
} from './world.js';

const IDLE_CONTROLS = { moveX: 0, moveY: 0, aimX: 640, aimY: 200, aimSeen: true, firing: false };

function stepTimes(world, steps, controls = IDLE_CONTROLS) {
  for (let i = 0; i < steps; i++) stepWorld(world, STEP_SECONDS, controls);
}

function stageCoverScene(world) {
  world.score = 12450;
  world.wave = 3;
  world.lives = 3;
  world.shards = 7;
  world.multiplier = 3;
  world.comboKills = 11;
  world.comboTimer = 2.4;
  world.waveRemainingToSpawn = 6;
  world.player.x = 560;
  world.player.y = 590;
  world.player.angle = -1.25;

  spawnEnemy(world, KIND_DART, 260, 230);
  spawnEnemy(world, KIND_DART, 390, 170);
  spawnEnemy(world, KIND_DART, 520, 240);
  spawnEnemy(world, KIND_DART, 760, 190);
  spawnEnemy(world, KIND_DART, 1020, 250);
  spawnEnemy(world, KIND_WEAVER, 640, 300);
  spawnEnemy(world, KIND_WEAVER, 900, 330);
  spawnEnemy(world, KIND_WEAVER, 330, 350);
  spawnEnemy(world, KIND_BULWARK, 860, 160);
  spawnEnemy(world, KIND_BULWARK, 170, 180);
  spawnEnemy(world, KIND_DART, 1100, 380);
  spawnEnemy(world, KIND_DART, 150, 420);

  // A live bullet stream and falling shards sell the action at a glance.
  for (let i = 0; i < 5; i++) {
    world.bullets.push({ x: 575 + i * 8, y: 545 - i * 42, vx: 60, vy: -740 });
  }
  world.shardsOnField.push({ x: 500, y: 430, vy: 110, age: 0.4 });
  world.shardsOnField.push({ x: 660, y: 390, vy: 120, age: 0.9 });
  world.shardsOnField.push({ x: 790, y: 470, vy: 105, age: 0.2 });
  world.floaters.push({ x: 560, y: 520, text: 'GRAZE +75', tone: 'graze', age: 0.15, life: 0.95 });
  stepTimes(world, 2);
  return SCREEN_PLAY;
}

function stageHardWaveScene(world) {
  world.score = 48700;
  world.wave = 7;
  world.lives = 2;
  world.shards = 19;
  world.multiplier = 6;
  world.comboKills = 27;
  world.comboTimer = 2.8;
  world.waveRemainingToSpawn = 9;
  world.player.x = 700;
  world.player.y = 600;
  world.player.angle = -1.7;
  world.player.twinTimer = 6;

  spawnEnemy(world, KIND_CROWN, 640, 220);
  spawnEnemy(world, KIND_SPLITTER, 320, 280);
  spawnEnemy(world, KIND_SPLITTER, 960, 280);
  spawnEnemy(world, KIND_BULWARK, 180, 190);
  spawnEnemy(world, KIND_BULWARK, 1100, 190);
  spawnEnemy(world, KIND_WEAVER, 460, 350);
  spawnEnemy(world, KIND_WEAVER, 830, 350);
  spawnEnemy(world, KIND_DART, 250, 420);
  spawnEnemy(world, KIND_DART, 1030, 420);
  spawnEnemy(world, KIND_DART, 540, 430);
  spawnEnemy(world, KIND_DART, 760, 450);

  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 2 + (i - 2.5) * 0.32;
    world.pellets.push({
      x: 640 + Math.cos(angle) * 130,
      y: 220 + Math.sin(angle) * 130,
      vx: Math.cos(angle) * 200,
      vy: Math.sin(angle) * 200,
      grazed: false,
    });
  }
  for (let i = 0; i < 5; i++) {
    world.bullets.push({ x: 690 - i * 7, y: 548 - i * 38, vx: -30, vy: -740 });
    world.bullets.push({ x: 714 - i * 7, y: 548 - i * 38, vx: 10, vy: -740 });
  }
  world.shardsOnField.push({ x: 600, y: 480, vy: 115, age: 0.5 });
  world.shardsOnField.push({ x: 820, y: 520, vy: 100, age: 0.8 });
  world.floaters.push({ x: 700, y: 530, text: 'GRAZE +150', tone: 'graze', age: 0.1, life: 0.95 });
  stepTimes(world, 2);
  return SCREEN_PLAY;
}

function stageGameOverScene(world) {
  world.score = 63900;
  world.wave = 8;
  world.lives = 0;
  world.kills = 96;
  world.grazes = 23;
  world.shards = 31;
  world.over = true;
  world.deathReason = 'CROWN FOLD';
  world.player.alive = false;
  spawnEnemy(world, KIND_DART, 130, 240);
  spawnEnemy(world, KIND_WEAVER, 1150, 280);
  spawnEnemy(world, KIND_BULWARK, 140, 470);
  spawnEnemy(world, KIND_SPLITTER, 1140, 480);
  stepTimes(world, 2);
  return SCREEN_OVER;
}

function stageTitleScene(world) {
  world.score = 0;
  world.wave = 1;
  world.lives = 3;
  spawnEnemy(world, KIND_DART, 130, 200);
  spawnEnemy(world, KIND_WEAVER, 1150, 220);
  spawnEnemy(world, KIND_BULWARK, 140, 480);
  spawnEnemy(world, KIND_SPLITTER, 1140, 490);
  stepTimes(world, 2);
  return SCREEN_TITLE;
}

export function stageShotScene(world, shotName) {
  if (shotName === 'cover') return stageCoverScene(world);
  if (shotName === 'wave') return stageHardWaveScene(world);
  if (shotName === 'over') return stageGameOverScene(world);
  return stageTitleScene(world);
}
