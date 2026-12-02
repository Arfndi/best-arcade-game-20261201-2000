// Headless self-test for Paper Starfall, run with ?test=1. It drives the
// real world rules through movement, firing, a kill, a graze, a shard pickup,
// a life loss, a wave advance, and game over, then reports TEST PASS or the
// first failing check by name.

import { STEP_SECONDS } from './config.js';
import { createSeededRandom } from './random.js';
import {
  KIND_DART, createWorld, spawnEnemy, stepWorld,
} from './world.js';

function controls(overrides = {}) {
  return { moveX: 0, moveY: 0, aimX: 640, aimY: 120, aimSeen: true, firing: false, ...overrides };
}

export function runSelfTest() {
  const failures = [];
  function check(name, condition) {
    if (!condition) failures.push(name);
  }

  const world = createWorld(createSeededRandom(42));
  world.waveRemainingToSpawn = 0;
  world.enemies.length = 0;

  // Movement answers in the same step.
  const startX = world.player.x;
  stepWorld(world, STEP_SECONDS, controls({ moveX: 1 }));
  check('movement', world.player.x > startX);

  // Firing spawns a bullet that travels.
  stepWorld(world, STEP_SECONDS, controls({ firing: true }));
  check('firing', world.bullets.length > 0);

  // A bullet kill scores points and counts the kill.
  world.bullets.length = 0;
  const target = spawnEnemy(world, KIND_DART, world.player.x, world.player.y - 120, { vy: 0 });
  const scoreBefore = world.score;
  for (let i = 0; i < 40 && world.kills === 0; i++) {
    stepWorld(world, STEP_SECONDS, controls({ firing: true, aimX: target.x, aimY: target.y }));
  }
  check('kill-scores', world.kills === 1 && world.score > scoreBefore);

  // Skimming an enemy inside the graze ring pays the graze bonus.
  world.enemies.length = 0;
  world.bullets.length = 0;
  spawnEnemy(world, KIND_DART, world.player.x + 44, world.player.y, { vy: 0 });
  const grazesBefore = world.grazes;
  stepWorld(world, STEP_SECONDS, controls());
  check('graze-pays', world.grazes === grazesBefore + 1);

  // Touching a shard collects it.
  world.enemies.length = 0;
  world.shardsOnField.push({ x: world.player.x, y: world.player.y, vy: 0, age: 0 });
  const shardsBefore = world.shards;
  stepWorld(world, STEP_SECONDS, controls());
  check('shard-collects', world.shards === shardsBefore + 1);

  // A direct hit costs a life and names the cause.
  world.player.invulnerable = 0;
  const livesBefore = world.lives;
  spawnEnemy(world, KIND_DART, world.player.x, world.player.y, { vy: 0 });
  stepWorld(world, STEP_SECONDS, controls());
  check('hit-costs-life', world.lives === livesBefore - 1);

  // Clearing the field with nothing left to spawn advances the wave.
  world.enemies.length = 0;
  world.waveRemainingToSpawn = 0;
  const waveBefore = world.wave;
  stepWorld(world, STEP_SECONDS, controls());
  check('wave-advances', world.wave === waveBefore + 1);

  // Losing the last life ends the run with a reason.
  world.lives = 1;
  world.player.invulnerable = 0;
  spawnEnemy(world, KIND_DART, world.player.x, world.player.y, { vy: 0 });
  stepWorld(world, STEP_SECONDS, controls());
  check('game-over', world.over === true && world.deathReason.length > 0);

  return failures.length === 0 ? 'TEST PASS' : `TEST FAIL: ${failures.join(', ')}`;
}
