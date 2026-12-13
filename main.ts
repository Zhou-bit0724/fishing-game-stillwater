// Stillwater's hand-in program (Node 22, standard library only).
//
// The entry is the static game in game/ plus its screenshots/. This program
// copies both into the output directory (/output in the grader, or
// $MAKEFUN_OUTPUT_DIR when run locally) and writes dossier.json there using
// the vendored make.fun library, so the judge reads exactly what was built.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the competition gate: dossier text, screenshot count/size,
// and the game tree's file count, total bytes and path length.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Stillwater handed in: game/, screenshots/ and dossier.json written to ${outputDir}`);
} catch (err) {
  console.error(`Stillwater: buildDossier refused this entry: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
}
