// Lullock — the entrypoint (Node 22, standard library only). It hands the
// game in: copies game/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Sandbox safety: the output directory itself is never deleted — only its
// contents are cleared. Copied files are made writable afterwards, so a
// second run over a read-only output still works. A successful run prints
// a short summary of what it handed in.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Clear the contents of a directory without removing the directory itself.
function clearContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// Make every file and directory under a tree writable, so a later run can
// clear and rewrite it even when the sandbox mounts outputs read-only.
function makeWritable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      makeWritable(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

// Count the files and bytes under a tree, for the success summary.
function treeSize(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const walk = (path: string) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) walk(child);
      else if (entry.isFile()) {
        files++;
        bytes += lstatSync(child).size;
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

// A short report of what is wrong when the dossier cannot be built:
// counts and sizes against the caps, so the failure is readable at a glance.
function describeOutput(dir: string): string[] {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) lines.push('game/index.html is missing');
  if (existsSync(gameDir)) {
    const { files, bytes } = treeSize(gameDir);
    lines.push(`game/: ${files} files, ${bytes} bytes`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    lines.push(`screenshots/: ${shots.length} files (${shots.join(', ') || 'none'})`);
    for (const name of shots) {
      lines.push(`  ${name}: ${lstatSync(join(shotsDir, name)).size} bytes`);
    }
  }
  return lines;
}

// Refuse early, with a plain message, when the game itself is not there.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — nothing to hand in.');
  process.exit(1);
}

clearContents(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
makeWritable(join(out, 'game'));
if (existsSync(join(out, 'screenshots'))) makeWritable(join(out, 'screenshots'));

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const line of describeOutput(out)) console.error(`  ${line}`);
  process.exitCode = 1;
}

if (process.exitCode !== 1) {
  const game = treeSize(join(out, 'game'));
  const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.'));
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(
    `main.ts: handed in game/ (${game.files} files, ${game.bytes} bytes), ` +
      `screenshots/ (${shots.length} images) and dossier.json (${dossierBytes} bytes).`,
  );
}
