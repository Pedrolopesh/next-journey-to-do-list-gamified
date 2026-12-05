#!/usr/bin/env node
// Builds the folder to publish: tracks named by content plus manifest.json.
// Usage: node scripts/audio-manifest.mjs <folder with <slug>.m4a> <output folder> <https base url>
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 8 * 1024 * 1024; // same ceiling as the contract
const [source, output, base] = process.argv.slice(2);
if (!source || !output || !base?.startsWith('https://')) {
  console.error('usage: audio-manifest.mjs <source> <output> <https base url>');
  process.exit(1);
}

mkdirSync(output, { recursive: true });
const tracks = readdirSync(source)
  .filter((file) => /^[a-z][a-z0-9-]{0,39}\.m4a$/.test(file))
  .sort()
  .map((file) => {
    const data = readFileSync(join(source, file));
    if (data.length > MAX_BYTES) throw new Error(`${file} is larger than ${MAX_BYTES} bytes`);
    const slug = file.slice(0, -'.m4a'.length);
    const sha256 = createHash('sha256').update(data).digest('hex');
    const name = `${slug}-${sha256.slice(0, 12)}.m4a`;
    copyFileSync(join(source, file), join(output, name));
    return { slug, url: `${base.replace(/\/+$/, '')}/${name}`, bytes: data.length, sha256 };
  });
if (tracks.length === 0) throw new Error('no <slug>.m4a file in the source folder');

writeFileSync(join(output, 'manifest.json'), `${JSON.stringify({ v: 1, tracks }, null, 2)}\n`);
console.log(`${tracks.length} tracks written to ${output}`);
