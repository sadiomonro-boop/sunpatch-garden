// Sunpatch Garden — hand-in program (Node 22, standard library only).
//
// The game is plain static files under game/ (index.html plus ES modules,
// no library, no network request). This program copies game/ and
// screenshots/ from beside this file into /output (or MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json, the summary the
// judge reads, using the kit's vendored library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Copy one directory tree, files only (no symlinks, no recursion into
// anything that is not a plain file or directory).
function copyTree(srcDir, dstDir) {
  mkdirSync(dstDir, { recursive: true });
  for (const name of readdirSync(srcDir)) {
    const src = join(srcDir, name);
    const dst = join(dstDir, name);
    const st = statSync(src);
    if (st.isDirectory()) {
      copyTree(src, dst);
    } else if (st.isFile()) {
      copyFileSync(src, dst);
    }
  }
}

const gameSrc = join(repoRoot, 'game');
const shotsSrc = join(repoRoot, 'screenshots');
const gameDst = join(outDir, 'game');
const shotsDst = join(outDir, 'screenshots');

mkdirSync(outDir, { recursive: true });
copyTree(gameSrc, gameDst);
if (existsSync(shotsSrc)) copyTree(shotsSrc, shotsDst);

// The scorer's own caps: text_max_bytes shapes the dossier bytes; the
// others refuse an entry the sealed scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB
// of game files in all; a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: DOSSIER_MAX_BYTES,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`Sunpatch Garden packed: ${outDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('dossier refused:');
  for (const line of String(err.message).split('\n')) {
    if (line.trim()) console.error(`  ${line}`);
  }
  process.exitCode = 1;
}
