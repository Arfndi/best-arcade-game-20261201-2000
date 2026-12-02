// Paper Starfall entry program (Node 22, standard library only).
// The playable game is the static site in game/ beside this file. This program
// copies game/ and screenshots/ into the output directory and writes
// dossier.json there with the vendored make.fun library, so the judge receives
// the game, its screenshots, and the source summary in one deterministic bundle.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: dossier text budget, at most four screenshots of at most
// 256 KiB each, and the game tree limits that keep /output inside its own cap.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree(): void {
  mkdirSync(outputDir, { recursive: true });
  // Clear any stale bundle first so a rerun into the same directory can never
  // leave behind files the current entry no longer ships.
  rmSync(join(outputDir, 'game'), { recursive: true, force: true });
  rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
  rmSync(join(outputDir, 'dossier.json'), { force: true });
  cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(entryDir, 'screenshots'))) {
    cpSync(join(entryDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
  } catch (error) {
    if (!(error instanceof DossierError)) throw error;
    console.error(`main.ts: no dossier.json written: ${error.message}`);
    process.exitCode = 1;
  }
}

copyEntryTree();
writeDossier();
