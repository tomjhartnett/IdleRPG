// Copies accepted runtime icons into the app as small WebP files.
//
//   node art-pipeline/export.mjs <path-to-art-tool>
//
// sharp is borrowed from the art tool's node_modules (runescape-simulated/tools/art), so this
// project does not need its own native image dependency. Creature and hero portraits keep 256px
// because the combat view shows them large; everything else is an icon drawn at <= 64px.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const toolDir = process.argv[2];
if (!toolDir) throw new Error('usage: node art-pipeline/export.mjs <path-to-art-tool>');
const sharp = createRequire(join(toolDir, 'package.json'))('sharp');

const here = dirname(fileURLToPath(import.meta.url));
const runtime = join(here, 'assets', 'runtime');
const out = join(here, '..', 'src', 'assets', 'gen');

/** Cells reviewed and kept out of the game (reason in art-pipeline/README.md). */
const EXCLUDED = new Set(['acc_idol']);
const SIZE = { creatures: 256 };

function walk(dir, rel = '') {
  for (const name of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = join(rel, name.name);
    if (name.isDirectory()) walk(dir, path);
    else if (name.name.endsWith('.png')) exportIcon(path);
  }
}

async function exportIcon(rel) {
  const id = rel.split(/[\\/]/).pop().replace(/\.png$/, '');
  if (EXCLUDED.has(id)) return;
  const top = rel.split(/[\\/]/)[0];
  const size = SIZE[top] ?? 128;
  const target = join(out, rel.replace(/\.png$/, '.webp'));
  mkdirSync(dirname(target), { recursive: true });
  await sharp(join(runtime, rel)).resize(size, size).webp({ quality: 88, alphaQuality: 100 }).toFile(target);
}

if (!existsSync(runtime)) throw new Error(`no runtime icons at ${runtime}`);
walk(runtime);
