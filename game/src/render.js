// Drawing only for Paper Starfall: world state and the current screen in,
// pixels out. The 1280x720 stage is scaled to fit the window and centred.
// Every HUD element is oversized on purpose so score, lives, and wave stay
// readable when a screenshot is shrunk to a thumbnail.

import { FONT, PALETTE, PLAYER, RUN, STAGE } from './config.js';
import { formatScore } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const ENEMY_STYLE = {
  dart: { fill: PALETTE.dart, edge: PALETTE.dartEdge },
  weaver: { fill: PALETTE.weaver, edge: PALETTE.weaverEdge },
  bulwark: { fill: PALETTE.bulwark, edge: PALETTE.bulwarkEdge },
  splitter: { fill: PALETTE.splitter, edge: PALETTE.splitterEdge },
  crown: { fill: PALETTE.crown, edge: PALETTE.crownEdge },
};

function drawBackdrop(ctx, world) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, STAGE.width, STAGE.height);
  ctx.fillStyle = PALETTE.backdropDeep;
  ctx.fillRect(0, STAGE.height - 120, STAGE.width, 120);
  // Faint paper-fold creases give the night sky its signature folded look.
  ctx.strokeStyle = 'rgba(129,140,248,0.13)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(430, 150);
  ctx.lineTo(860, 470);
  ctx.lineTo(1280, 150);
  ctx.moveTo(0, 150);
  ctx.lineTo(430, 470);
  ctx.lineTo(860, 150);
  ctx.lineTo(1280, 470);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(45,212,191,0.10)';
  ctx.beginPath();
  ctx.moveTo(640, 98);
  ctx.lineTo(640, 720);
  ctx.moveTo(0, 410);
  ctx.lineTo(1280, 410);
  ctx.stroke();
  for (const star of world.stars) {
    ctx.fillStyle = star.bright ? PALETTE.starBright : PALETTE.star;
    ctx.globalAlpha = star.bright ? 0.95 : 0.55;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function polygonPath(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnemy(ctx, enemy) {
  const style = ENEMY_STYLE[enemy.kind];
  const spin = enemy.age * (enemy.kind === 'weaver' ? 1.6 : 0.7) + enemy.phase;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  if (enemy.kind === 'dart') {
    ctx.rotate(Math.PI / 2 + Math.sin(enemy.age * 2.2 + enemy.phase) * 0.18);
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(-16, -17);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-16, 17);
    ctx.closePath();
  } else if (enemy.kind === 'weaver') {
    polygonPath(ctx, 0, 0, enemy.radius, 4, spin);
  } else if (enemy.kind === 'bulwark') {
    polygonPath(ctx, 0, 0, enemy.radius, 6, spin * 0.4);
  } else if (enemy.kind === 'splitter') {
    polygonPath(ctx, 0, 0, enemy.radius, 5, spin);
  } else {
    polygonPath(ctx, 0, 0, enemy.radius, 8, spin * 0.3);
  }

  ctx.fillStyle = enemy.flash > 0 ? '#ffffff' : style.fill;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = style.edge;
  ctx.stroke();

  // A dark core dot marks the weak point and keeps the sprite readable small.
  ctx.beginPath();
  ctx.arc(0, 0, enemy.kind === 'crown' ? 13 : 6, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.backdropDeep;
  ctx.fill();

  if (enemy.kind === 'crown') {
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = style.edge;
    ctx.stroke();
  }
  ctx.restore();

  if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
    const width = enemy.radius * 1.7;
    ctx.fillStyle = 'rgba(7,10,28,0.8)';
    ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 14, width, 7);
    ctx.fillStyle = style.fill;
    ctx.fillRect(enemy.x - width / 2, enemy.y - enemy.radius - 14, (width * enemy.hp) / enemy.maxHp, 7);
  }
}

function drawPlayer(ctx, world) {
  const player = world.player;
  if (!player.alive) return;
  const blink = player.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);

  // Graze ring: the visible risk zone that pays bonus points.
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.grazeRadius, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(103,232,249,0.35)';
  ctx.stroke();

  if (player.shieldTimer > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.playerGlow;
    ctx.stroke();
  }

  ctx.rotate(player.angle);
  ctx.globalAlpha = blink ? 0.35 : 1;
  // The paper crane: a bright folded dart with teal wing trim.
  ctx.beginPath();
  ctx.moveTo(33, 0);
  ctx.lineTo(-10, -24);
  ctx.lineTo(-26, -8);
  ctx.lineTo(-16, 0);
  ctx.lineTo(-26, 8);
  ctx.lineTo(-10, 24);
  ctx.closePath();
  ctx.fillStyle = PALETTE.player;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.playerTrim;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(33, 0);
  ctx.lineTo(-16, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = PALETTE.playerTrim;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.playerTrim;
  ctx.fill();
  ctx.restore();
}

function drawFieldItems(ctx, world) {
  for (const bullet of world.bullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, PLAYER.bulletRadius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.bullet;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bullet.x - bullet.vx * 0.012, bullet.y - bullet.vy * 0.012, 3, 0, Math.PI * 2);
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const pellet of world.pellets) {
    ctx.beginPath();
    ctx.arc(pellet.x, pellet.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.pellet;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fff1f2';
    ctx.stroke();
  }

  for (const shard of world.shardsOnField) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.age * 3);
    if (shard.power) {
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fillStyle = shard.power === 'twin' ? PALETTE.weaver : PALETTE.playerGlow;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else {
      polygonPath(ctx, 0, 0, 11, 4, 0);
      ctx.fillStyle = PALETTE.shard;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fef9c3';
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const particle of world.particles) {
    const style = ENEMY_STYLE[particle.tone];
    ctx.globalAlpha = 1 - particle.age / particle.life;
    ctx.fillStyle = style ? style.fill : particle.tone === 'player' ? PALETTE.playerGlow : PALETTE.shard;
    ctx.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;

  ctx.font = FONT.floater;
  ctx.textAlign = 'center';
  for (const floater of world.floaters) {
    ctx.globalAlpha = 1 - floater.age / floater.life;
    ctx.fillStyle = floater.tone === 'warn' ? PALETTE.danger : floater.tone === 'graze' ? PALETTE.playerGlow : floater.tone === 'power' ? PALETTE.shard : PALETTE.hudText;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  ctx.fillStyle = 'rgba(7,10,28,0.88)';
  ctx.fillRect(0, 0, STAGE.width, STAGE.hudHeight);
  ctx.fillStyle = PALETTE.panelEdge;
  ctx.fillRect(0, STAGE.hudHeight, STAGE.width, 3);

  // Score, large at the top centre.
  ctx.textAlign = 'center';
  ctx.font = FONT.hudLabel;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SCORE', STAGE.width / 2, 28);
  ctx.font = FONT.hudScore;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(formatScore(world.score), STAGE.width / 2, 72);

  // Combo multiplier bar under the score: the risk engine at a glance.
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = world.multiplier > 1 ? PALETTE.shard : PALETTE.hudDim;
  ctx.fillText(`x${world.multiplier} COMBO`, STAGE.width / 2, 90);

  // Lives counted in the top-left corner as crane icons plus a number.
  ctx.textAlign = 'left';
  ctx.font = FONT.hudLabel;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < world.lives; i++) {
    const x = 38 + i * 36;
    const y = 56;
    ctx.beginPath();
    ctx.moveTo(x + 13, y);
    ctx.lineTo(x - 9, y - 10);
    ctx.lineTo(x - 5, y);
    ctx.lineTo(x - 9, y + 10);
    ctx.closePath();
    ctx.fillStyle = PALETTE.player;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.playerTrim;
    ctx.stroke();
  }
  ctx.font = FONT.hudScore;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(String(world.lives), 24 + Math.max(world.lives, 0) * 36 + 8, 72);

  // Wave number in the top-right corner.
  ctx.textAlign = 'right';
  ctx.font = FONT.hudLabel;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('WAVE', STAGE.width - 24, 30);
  ctx.font = FONT.hudScore;
  ctx.fillStyle = PALETTE.hudText;
  ctx.fillText(String(world.wave), STAGE.width - 24, 72);

  // Shards and active power timers along the HUD's second row.
  ctx.textAlign = 'left';
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.shard;
  ctx.fillText(`SHARDS ${world.shards}`, 24, 90);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.playerGlow;
  const powerText = world.player.twinTimer > 0 ? 'TWIN SHOT' : world.player.shieldTimer > 0 ? 'SHIELD' : '';
  if (powerText) ctx.fillText(powerText, STAGE.width - 24, 90);
}

function drawPanel(ctx, lines, prompt) {
  const width = 840;
  const height = 150 + lines.length * 36 + 60;
  const x = (STAGE.width - width) / 2;
  const y = (STAGE.height - height) / 2 + 30;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, width, height);
  ctx.lineWidth = 4;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.strokeRect(x, y, width, height);
  ctx.textAlign = 'center';
  let cursorY = y + 82;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, STAGE.width / 2, cursorY);
    cursorY += line.gap;
  }
  ctx.font = FONT.subtitle;
  ctx.fillStyle = PALETTE.shard;
  ctx.fillText(prompt, STAGE.width / 2, y + height - 30);
}

export function drawScene(ctx, world, screen, bestScore) {
  ctx.save();
  if (world.shake > 0) {
    const amount = world.shake * 14;
    ctx.translate((world.random() - 0.5) * amount, (world.random() - 0.5) * amount);
  }
  drawBackdrop(ctx, world);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy);
  drawFieldItems(ctx, world);
  drawPlayer(ctx, world);
  ctx.restore();

  drawHud(ctx, world);

  if (world.bannerTimer > 0 && screen === SCREEN_PLAY) {
    ctx.textAlign = 'center';
    ctx.font = FONT.banner;
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(world.bannerText, STAGE.width / 2, 300);
  }

  if (screen === SCREEN_TITLE) {
    drawPanel(ctx, [
      { text: 'PAPER STARFALL', font: FONT.title, color: PALETTE.hudText, gap: 62 },
      { text: 'Fold back the falling swarm.', font: FONT.subtitle, color: PALETTE.playerGlow, gap: 52 },
      { text: 'WASD or arrows move  -  mouse aims  -  hold click or Space to fire', font: FONT.body, color: PALETTE.hudText, gap: 38 },
      { text: 'Skim enemies close to GRAZE for bonus points.', font: FONT.body, color: PALETTE.shard, gap: 38 },
      { text: 'Catch gold shards. Survive the waves.', font: FONT.body, color: PALETTE.hudText, gap: 38 },
    ], 'CLICK OR PRESS SPACE TO START');
  } else if (screen === SCREEN_PAUSED) {
    drawPanel(ctx, [
      { text: 'PAUSED', font: FONT.banner, color: PALETTE.hudText, gap: 60 },
      { text: `Score ${formatScore(world.score)}  -  Wave ${world.wave}`, font: FONT.subtitle, color: PALETTE.hudDim, gap: 44 },
    ], 'PRESS P TO RESUME');
  } else if (screen === SCREEN_OVER) {
    drawPanel(ctx, [
      { text: 'GAME OVER', font: FONT.title, color: PALETTE.danger, gap: 70 },
      { text: `FINAL SCORE  ${formatScore(world.score)}`, font: FONT.banner, color: PALETTE.hudText, gap: 58 },
      { text: `Wave ${world.wave}  -  Kills ${world.kills}  -  Grazes ${world.grazes}`, font: FONT.subtitle, color: PALETTE.hudDim, gap: 44 },
      { text: world.deathReason ? `Brought down by: ${world.deathReason}` : '', font: FONT.body, color: PALETTE.shard, gap: 40 },
      { text: `Best ${formatScore(bestScore)}`, font: FONT.body, color: PALETTE.hudDim, gap: 40 },
    ], 'CLICK OR PRESS SPACE TO PLAY AGAIN');
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  return {
    draw(world, screen, bestScore) {
      const scale = Math.min(canvas.width / STAGE.width, canvas.height / STAGE.height);
      const offsetX = (canvas.width - STAGE.width * scale) / 2;
      const offsetY = (canvas.height - STAGE.height * scale) / 2;
      ctx.fillStyle = PALETTE.backdropDeep;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);
      drawScene(ctx, world, screen, bestScore);
      ctx.restore();
    },
  };
}
