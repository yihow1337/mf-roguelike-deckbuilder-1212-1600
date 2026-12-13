// Hand-in program for the make.fun entry "Sporelight: Descent of the Hollow Bloom".
//
// It copies the static game (game/) and the screenshots the maker took (screenshots/) from beside
// this file into /output, then writes /output/dossier.json with buildDossier from the kit's
// vendored library, which is what the judge reads. Node 22+, standard library only, no network.
//
// Local check (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, as the rules state them: 160 KiB of dossier source text, at most 4 screenshots
// of at most 256 KiB each, at most 993 entries and 48 MiB under game/, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(root, name);
  const to = join(outDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

/** Every regular file under `dir`, by path relative to `dir`, in sorted order. */
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (at: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(at, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) found.push(relative(dir, path).split('\\').join('/'));
    }
  };
  if (existsSync(dir)) walk(dir);
  return found;
}

/** What main.ts prints when the library refuses the entry: the sizes the caps are measured against. */
function sizeReport(): string {
  const lines: string[] = [];
  for (const name of ['game', 'screenshots']) {
    const dir = join(outDir, name);
    const files = listFiles(dir);
    const bytes = files.reduce((sum, path) => sum + statSync(join(dir, path)).size, 0);
    lines.push(`  ${name}/: ${files.length} files, ${bytes.toLocaleString('en-US')} bytes`);
    for (const path of files.slice(0, 40)) lines.push(`    ${path} (${statSync(join(dir, path)).size} bytes)`);
  }
  return lines.join('\n');
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
  console.error(sizeReport());
  process.exitCode = 1;
}
