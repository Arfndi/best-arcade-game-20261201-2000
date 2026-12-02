// Paper Starfall rules and state, with no drawing and no browser in it: the
// crane, its shots, the foldling waves, graze risk scoring, combo multiplier,
// shards, lives, and the game-over moment. stepWorld advances one fixed step
// and returns event flags so the caller can play sounds without the world
// knowing about screens or audio.

import { ENEMY, PLAYER, RUN, SCORE, STAGE } from './config.js';
import { randomInt, randomRange } from './random.js';

export const EVENT_SHOT = 1;
export const EVENT_KILL = 2;
export const EVENT_GRAZE = 4;
export const EVENT_SHARD = 8;
export const EVENT_HIT = 16;
export const EVENT_WAVE_CLEAR = 32;
export const EVENT_GAME_OVER = 64;
export const EVENT_POWERUP = 128;

export const KIND_DART = 'dart';
export const KIND_WEAVER = 'weaver';
export const KIND_BULWARK = 'bulwark';
export const KIND_SPLITTER = 'splitter';
export const KIND_CROWN = 'crown';

const KIND_SCORE = {
  dart: SCORE.dart,
  weaver: SCORE.weaver,
  bulwark: SCORE.bulwark,
  splitter: SCORE.splitter,
  crown: SCORE.crown,
};

const KIND_LABEL = {
  dart: 'DART',
  weaver: 'WEAVER',
  bulwark: 'BULWARK',
  splitter: 'SPLITTER',
  crown: 'CROWN FOLD',
};

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function distanceSquared(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function waveQuota(wave) {
  return 8 + wave * 3;
}

export function createWorld(random) {
  return {
    random,
    time: 0,
    score: 0,
    lives: RUN.startLives,
    wave: 1,
    shards: 0,
    multiplier: 1,
    comboKills: 0,
    comboTimer: 0,
    kills: 0,
    grazes: 0,
    over: false,
    deathReason: '',
    bannerText: '',
    bannerTimer: 0,
    waveRemainingToSpawn: waveQuota(1),
    spawnTimer: 0.4,
    formation: 0,
    shake: 0,
    player: {
      x: PLAYER.startX,
      y: PLAYER.startY,
      angle: -Math.PI / 2,
      invulnerable: 0,
      fireTimer: 0,
      twinTimer: 0,
      shieldTimer: 0,
      alive: true,
    },
    bullets: [],
    enemies: [],
    pellets: [],
    shardsOnField: [],
    particles: [],
    floaters: [],
    stars: makeStarfield(random),
  };
}

function makeStarfield(random) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: random() * STAGE.width,
      y: random() * STAGE.height,
      size: 1 + random() * 2.2,
      speed: 14 + random() * 46,
      bright: random() > 0.72,
    });
  }
  return stars;
}

export function spawnEnemy(world, kind, x, y, options = {}) {
  const spec = ENEMY[kind];
  const waveBoost = 1 + (world.wave - 1) * 0.07;
  const enemy = {
    kind,
    x,
    y,
    vx: options.vx ?? 0,
    vy: options.vy ?? spec.speed * waveBoost,
    radius: spec.radius,
    hp: spec.hp + (kind === 'bulwark' ? Math.floor(world.wave / 3) : 0),
    maxHp: spec.hp,
    age: 0,
    phase: world.random() * Math.PI * 2,
    fireTimer: randomRange(world.random, 1.4, 2.6),
    grazed: false,
    flash: 0,
  };
  enemy.maxHp = enemy.hp;
  world.enemies.push(enemy);
  return enemy;
}

function spawnFormation(world) {
  const wave = world.wave;
  const formation = world.formation % 4;
  world.formation += 1;
  const centerX = randomRange(world.random, 300, STAGE.width - 300);
  let spawned = 0;

  if (wave % 5 === 0 && world.waveRemainingToSpawn === waveQuota(wave)) {
    spawnEnemy(world, KIND_CROWN, STAGE.width / 2, 150);
    spawnEnemy(world, KIND_DART, 240, 110);
    spawnEnemy(world, KIND_DART, STAGE.width - 240, 110);
    return 3;
  }

  if (formation === 0) {
    // A straight rank of darts the player can sweep across.
    for (let i = -2; i <= 2; i++) {
      spawnEnemy(world, KIND_DART, centerX + i * 86, -30 - Math.abs(i) * 8);
      spawned++;
    }
  } else if (formation === 1) {
    // A V of weavers that sways as one readable wave.
    for (let i = -2; i <= 2; i++) {
      spawnEnemy(world, KIND_WEAVER, centerX + i * 92, -30 - Math.abs(i) * 34);
      spawned++;
    }
  } else if (formation === 2) {
    // A bulwark escorted by darts once the run is under way.
    if (wave >= 2) {
      spawnEnemy(world, KIND_BULWARK, centerX, -44);
      spawned++;
    }
    spawnEnemy(world, KIND_DART, centerX - 150, -30);
    spawnEnemy(world, KIND_DART, centerX + 150, -30);
    spawned += 2;
  } else {
    // Splitters from wave four; before that, a staggered dart stream.
    const kind = wave >= 4 ? KIND_SPLITTER : KIND_DART;
    for (let i = 0; i < 4; i++) {
      spawnEnemy(world, kind, centerX + (i - 1.5) * 110, -30 - i * 42);
      spawned++;
    }
  }
  return spawned;
}

function addFloater(world, x, y, text, tone) {
  world.floaters.push({ x, y, text, tone, age: 0, life: 0.95 });
}

function burstParticles(world, x, y, tone, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.random() * Math.PI * 2;
    const speed = randomRange(world.random, 60, 300);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: 0,
      life: randomRange(world.random, 0.3, 0.8),
      size: randomRange(world.random, 2, 5),
      tone,
    });
  }
}

function awardKill(world, enemy) {
  world.kills += 1;
  world.comboKills += 1;
  world.comboTimer = RUN.comboWindowSeconds;
  world.multiplier = Math.min(
    RUN.maxMultiplier,
    1 + Math.floor(world.comboKills / RUN.killsPerMultiplierStep),
  );
  const points = KIND_SCORE[enemy.kind] * world.multiplier;
  world.score += points;
  addFloater(world, enemy.x, enemy.y - enemy.radius, `+${points}`, 'score');
  burstParticles(world, enemy.x, enemy.y, enemy.kind, enemy.kind === 'crown' ? 42 : 14);

  if (enemy.kind === KIND_SPLITTER) {
    spawnEnemy(world, KIND_DART, enemy.x - 22, enemy.y, { vx: -70, vy: 150 });
    spawnEnemy(world, KIND_DART, enemy.x + 22, enemy.y, { vx: 70, vy: 150 });
  }

  // Shards reward flying into the wreckage: most kills drop one, crown drops three.
  const shardDrops = enemy.kind === 'crown' ? 3 : enemy.kind === 'bulwark' ? 2 : 1;
  for (let i = 0; i < shardDrops; i++) {
    if (enemy.kind === 'dart' && world.random() > 0.55) continue;
    world.shardsOnField.push({
      x: enemy.x + randomRange(world.random, -16, 16),
      y: enemy.y + randomRange(world.random, -10, 10),
      vy: randomRange(world.random, 90, 150),
      age: 0,
    });
  }

  // A steady drip of power: every ninth kill drops a twin-shot or shield orb.
  if (world.kills % 9 === 0) {
    world.shardsOnField.push({
      x: enemy.x,
      y: enemy.y,
      vy: 105,
      age: 0,
      power: world.kills % 18 === 0 ? 'shield' : 'twin',
    });
  }
}

function hurtPlayer(world, reason) {
  const player = world.player;
  if (player.invulnerable > 0 || world.over) return 0;
  if (player.shieldTimer > 0) {
    player.shieldTimer = 0;
    player.invulnerable = 1;
    burstParticles(world, player.x, player.y, 'shield', 18);
    addFloater(world, player.x, player.y - 34, 'SHIELD DOWN', 'warn');
    return EVENT_HIT;
  }
  world.lives -= 1;
  world.comboKills = 0;
  world.multiplier = 1;
  world.comboTimer = 0;
  world.shake = 0.35;
  burstParticles(world, player.x, player.y, 'player', 26);
  if (world.lives <= 0) {
    world.over = true;
    world.deathReason = reason;
    player.alive = false;
    return EVENT_HIT | EVENT_GAME_OVER;
  }
  player.x = PLAYER.startX;
  player.y = PLAYER.startY;
  player.invulnerable = PLAYER.invulnerableSeconds;
  addFloater(world, player.x, player.y - 40, `HIT BY ${reason}`, 'warn');
  world.pellets.length = 0;
  return EVENT_HIT;
}

export function stepWorld(world, dt, controls) {
  let events = 0;
  const player = world.player;
  world.time += dt;

  for (const star of world.stars) {
    star.y += star.speed * dt;
    if (star.y > STAGE.height + 4) {
      star.y = -4;
      star.x = world.random() * STAGE.width;
    }
  }

  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.comboKills = 0;
      world.multiplier = 1;
    }
  }

  // --- player movement and aim answer in the same frame ---
  if (player.alive) {
    const moveLength = Math.hypot(controls.moveX, controls.moveY) || 1;
    player.x = clamp(player.x + (controls.moveX / moveLength) * PLAYER.speed * dt, 26, STAGE.width - 26);
    player.y = clamp(player.y + (controls.moveY / moveLength) * PLAYER.speed * dt, STAGE.hudHeight + 24, STAGE.height - 26);
    if (controls.aimSeen) {
      player.angle = Math.atan2(controls.aimY - player.y, controls.aimX - player.x);
    } else if (controls.moveX !== 0 || controls.moveY !== 0) {
      player.angle = Math.atan2(controls.moveY, controls.moveX);
    }
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.twinTimer > 0) player.twinTimer -= dt;
    if (player.shieldTimer > 0) player.shieldTimer -= dt;

    player.fireTimer -= dt;
    if (controls.firing && player.fireTimer <= 0) {
      player.fireTimer = PLAYER.fireIntervalSeconds;
      const angles = player.twinTimer > 0 ? [player.angle - 0.09, player.angle + 0.09] : [player.angle];
      for (const angle of angles) {
        world.bullets.push({
          x: player.x + Math.cos(angle) * 22,
          y: player.y + Math.sin(angle) * 22,
          vx: Math.cos(angle) * PLAYER.bulletSpeed,
          vy: Math.sin(angle) * PLAYER.bulletSpeed,
        });
      }
      events |= EVENT_SHOT;
    }
  }

  // --- wave spawning: readable formations, faster as waves climb ---
  if (!world.over && world.waveRemainingToSpawn > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const spawned = spawnFormation(world);
      world.waveRemainingToSpawn = Math.max(0, world.waveRemainingToSpawn - spawned);
      world.spawnTimer = Math.max(0.85, 2.1 - world.wave * 0.13);
    }
  } else if (!world.over && world.enemies.length === 0) {
    world.score += SCORE.waveClear * world.wave;
    world.wave += 1;
    world.waveRemainingToSpawn = waveQuota(world.wave);
    world.spawnTimer = 1.1;
    world.bannerText = `WAVE ${world.wave}`;
    world.bannerTimer = 1.6;
    events |= EVENT_WAVE_CLEAR;
  }

  // --- enemies ---
  for (let i = world.enemies.length - 1; i >= 0; i--) {
    const enemy = world.enemies[i];
    enemy.age += dt;
    if (enemy.flash > 0) enemy.flash -= dt;
    if (enemy.kind === KIND_WEAVER) {
      enemy.x += Math.sin(enemy.age * 3.1 + enemy.phase) * ENEMY.weaver.sway * dt;
      enemy.y += enemy.vy * dt;
    } else if (enemy.kind === KIND_DART) {
      enemy.x += (enemy.vx + Math.sin(enemy.age * 2.2 + enemy.phase) * 26) * dt;
      enemy.y += enemy.vy * dt;
    } else if (enemy.kind === KIND_CROWN) {
      enemy.x += Math.sin(enemy.age * 0.7) * 55 * dt;
      enemy.y += (enemy.y < 168 ? enemy.vy : 0) * dt;
    } else {
      enemy.x += enemy.vx * dt;
      enemy.y += enemy.vy * dt;
    }
    enemy.x = clamp(enemy.x, 24, STAGE.width - 24);

    if ((enemy.kind === KIND_BULWARK && world.wave >= 3) || enemy.kind === KIND_CROWN) {
      enemy.fireTimer -= dt;
      if (enemy.fireTimer <= 0 && player.alive) {
        enemy.fireTimer = enemy.kind === 'crown' ? 1.5 : randomRange(world.random, 1.8, 2.8);
        if (enemy.kind === 'crown') {
          for (let p = 0; p < 8; p++) {
            const angle = (p / 8) * Math.PI * 2 + enemy.age;
            world.pellets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * ENEMY.pelletSpeed, vy: Math.sin(angle) * ENEMY.pelletSpeed, grazed: false });
          }
        } else {
          const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          world.pellets.push({ x: enemy.x, y: enemy.y + enemy.radius, vx: Math.cos(angle) * ENEMY.pelletSpeed, vy: Math.sin(angle) * ENEMY.pelletSpeed, grazed: false });
        }
      }
    }

    if (enemy.y > STAGE.height + 60) {
      world.enemies.splice(i, 1);
      continue;
    }

    // Graze: flying close without touching pays out once per enemy.
    if (player.alive && !enemy.grazed) {
      const near = PLAYER.grazeRadius + enemy.radius;
      const touch = PLAYER.radius + enemy.radius - 4;
      const distSq = distanceSquared(player.x, player.y, enemy.x, enemy.y);
      if (distSq < near * near && distSq >= touch * touch) {
        enemy.grazed = true;
        world.grazes += 1;
        const points = SCORE.graze * world.multiplier;
        world.score += points;
        addFloater(world, player.x, player.y - 30, `GRAZE +${points}`, 'graze');
        events |= EVENT_GRAZE;
      }
    }

    if (player.alive) {
      const touch = PLAYER.radius + enemy.radius - 4;
      if (distanceSquared(player.x, player.y, enemy.x, enemy.y) < touch * touch) {
        world.enemies.splice(i, 1);
        events |= hurtPlayer(world, KIND_LABEL[enemy.kind]);
      }
    }
  }

  // --- bullets against enemies ---
  for (let b = world.bullets.length - 1; b >= 0; b--) {
    const bullet = world.bullets[b];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    if (bullet.x < -20 || bullet.x > STAGE.width + 20 || bullet.y < -20 || bullet.y > STAGE.height + 20) {
      world.bullets.splice(b, 1);
      continue;
    }
    for (let e = world.enemies.length - 1; e >= 0; e--) {
      const enemy = world.enemies[e];
      const hit = PLAYER.bulletRadius + enemy.radius;
      if (distanceSquared(bullet.x, bullet.y, enemy.x, enemy.y) < hit * hit) {
        world.bullets.splice(b, 1);
        enemy.hp -= 1;
        enemy.flash = 0.09;
        burstParticles(world, bullet.x, bullet.y, enemy.kind, 3);
        if (enemy.hp <= 0) {
          world.enemies.splice(e, 1);
          awardKill(world, enemy);
          events |= EVENT_KILL;
        }
        break;
      }
    }
  }

  // --- enemy pellets against the player, with graze pay ---
  for (let i = world.pellets.length - 1; i >= 0; i--) {
    const pellet = world.pellets[i];
    pellet.x += pellet.vx * dt;
    pellet.y += pellet.vy * dt;
    if (pellet.x < -24 || pellet.x > STAGE.width + 24 || pellet.y < -24 || pellet.y > STAGE.height + 24) {
      world.pellets.splice(i, 1);
      continue;
    }
    if (!player.alive) continue;
    const distSq = distanceSquared(player.x, player.y, pellet.x, pellet.y);
    const touch = PLAYER.radius + ENEMY.pelletRadius - 3;
    if (distSq < touch * touch) {
      world.pellets.splice(i, 1);
      events |= hurtPlayer(world, 'PELLET');
      continue;
    }
    if (!pellet.grazed && distSq < PLAYER.grazeRadius * PLAYER.grazeRadius) {
      pellet.grazed = true;
      world.grazes += 1;
      const points = SCORE.graze * world.multiplier;
      world.score += points;
      addFloater(world, player.x, player.y - 30, `GRAZE +${points}`, 'graze');
      events |= EVENT_GRAZE;
    }
  }

  // --- shards and power orbs drift down and are collected by touch ---
  for (let i = world.shardsOnField.length - 1; i >= 0; i--) {
    const shard = world.shardsOnField[i];
    shard.age += dt;
    shard.y += shard.vy * dt;
    if (shard.y > STAGE.height + 24) {
      world.shardsOnField.splice(i, 1);
      continue;
    }
    if (player.alive && distanceSquared(player.x, player.y, shard.x, shard.y) < 34 * 34) {
      world.shardsOnField.splice(i, 1);
      if (shard.power === 'twin') {
        player.twinTimer = RUN.twinShotSeconds;
        addFloater(world, player.x, player.y - 34, 'TWIN SHOT', 'power');
        events |= EVENT_POWERUP;
      } else if (shard.power === 'shield') {
        player.shieldTimer = RUN.shieldSeconds;
        addFloater(world, player.x, player.y - 34, 'SHIELD UP', 'power');
        events |= EVENT_POWERUP;
      } else {
        world.shards += 1;
        const points = SCORE.shard * world.multiplier;
        world.score += points;
        addFloater(world, player.x, player.y - 30, `+${points}`, 'score');
        events |= EVENT_SHARD;
        if (world.shards % RUN.shardsForExtraLife === 0 && world.lives < RUN.maxLives) {
          world.lives += 1;
          addFloater(world, player.x, player.y - 58, 'EXTRA LIFE', 'power');
        }
      }
    }
  }

  for (let i = world.particles.length - 1; i >= 0; i--) {
    const particle = world.particles[i];
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.92;
    particle.vy *= 0.92;
    if (particle.age >= particle.life) world.particles.splice(i, 1);
  }

  for (let i = world.floaters.length - 1; i >= 0; i--) {
    const floater = world.floaters[i];
    floater.age += dt;
    floater.y -= 44 * dt;
    if (floater.age >= floater.life) world.floaters.splice(i, 1);
  }

  return events;
}

export function formatScore(score) {
  return String(score).padStart(6, '0');
}
