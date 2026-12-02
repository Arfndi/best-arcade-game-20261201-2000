// Paper Starfall hand-in program.
//
// The repository carries the playable static game under game/ and its browser
// screenshots under screenshots/. This program copies those two trees into the
// grader output directory and writes dossier.json with the vendored make.fun
// dossier builder. It resolves every source path from this file's own URL, so
// the caller's working directory does not matter, and it writes only under the
// output directory.

import { cpSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameSource = join(repoRoot, 'game');
const screenshotSource = join(repoRoot, 'screenshots');
const gameOutput = join(outputRoot, 'game');
const screenshotOutput = join(outputRoot, 'screenshots');
const dossierOutput = join(outputRoot, 'dossier.json');

const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function requireDirectory(path: string, label: string): void {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    throw new Error(`main.ts: missing ${label} at ${path}`);
  }
  if (!stats.isDirectory()) throw new Error(`main.ts: ${label} is not a directory: ${path}`);
}

requireDirectory(gameSource, 'game/');
requireDirectory(screenshotSource, 'screenshots/');
requireDirectory(join(gameSource, 'src'), 'game/src/');

mkdirSync(outputRoot, { recursive: true });
rmSync(gameOutput, { recursive: true, force: true });
rmSync(screenshotOutput, { recursive: true, force: true });
rmSync(dossierOutput, { force: true });

cpSync(gameSource, gameOutput, { recursive: true });
cpSync(screenshotSource, screenshotOutput, { recursive: true });

try {
  writeFileSync(dossierOutput, buildDossier(outputRoot, dossierCaps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: dossier refused: ${error.message}`);
  process.exitCode = 1;
}
