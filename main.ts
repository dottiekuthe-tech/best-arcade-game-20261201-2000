// main.ts — hands in the NOVA HARVEST entry: copies game/ and screenshots/
// beside this file into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22 standard library only,
// no network, deterministic: two runs write byte-identical output.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function clearDirContents(dir: string): void {
  // Never remove the output directory itself: only its contents.
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function countFiles(dir: string): number {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
}

function main(): void {
  mkdirSync(OUT, { recursive: true });
  clearDirContents(OUT);
  cpSync(join(ROOT, 'game'), join(OUT, 'game'), { recursive: true });
  cpSync(join(ROOT, 'screenshots'), join(OUT, 'screenshots'), { recursive: true });
  const dossier = buildDossier(OUT, CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  const gameFiles = countFiles(join(OUT, 'game'));
  const shotFiles = countFiles(join(OUT, 'screenshots'));
  console.log(`wrote ${OUT}/dossier.json (${dossier.length} bytes): ${gameFiles} game files, ${shotFiles} screenshots`);
}

try {
  main();
} catch (err) {
  // buildDossier throws DossierError naming the cap that refused in
  // `limit`; surface that first so a failed grade is diagnosable at once.
  const limit = (err as { limit?: string }).limit;
  console.error(`main.ts failed${limit ? ` (cap: ${limit})` : ''}: ${(err as Error).message}`);
  process.exit(1);
}
