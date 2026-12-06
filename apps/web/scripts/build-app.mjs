// Builds the browser version of the app (apps/mobile) into the site, under /app.
// Without the address of the API it is left out and the rest of the site builds as before.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = resolve(web, '../mobile');
const out = join(web, 'dist-lab/app');

if (!process.env.EXPO_PUBLIC_API_URL) {
  console.log('web app skipped: EXPO_PUBLIC_API_URL is not set');
  process.exit(0);
}

rmSync(out, { recursive: true, force: true });
execFileSync('pnpm', ['exec', 'expo', 'export', '--platform', 'web', '--output-dir', out], {
  cwd: mobile,
  stdio: 'inherit',
  env: {
    // the music list comes from the site itself, which forwards it to the audio host
    EXPO_PUBLIC_AUDIO_MANIFEST_URL: '/audio/manifest.json',
    // the published page is the production app: no "(dev)" name
    APP_VARIANT: 'production',
    ...process.env,
    CI: '1',
  },
});

// Hosts drop folders called node_modules, and dot folders, from the published files: the assets
// that Expo keeps under them (fonts and icons of libraries) are renamed and the references follow.
const HIDDEN = [
  ['node_modules', 'vendor'],
  ['__node_modules', 'vendor'],
  ['.pnpm', 'pnpm'],
];
const assets = join(out, 'assets');
const folders = readdirSync(assets, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => join(entry.parentPath, entry.name))
  // deepest first, so the paths still to be renamed stay valid
  .sort((x, y) => y.length - x.length);
for (const folder of folders) {
  const to = HIDDEN.find(([name]) => basename(folder) === name)?.[1];
  if (to) renameSync(folder, join(dirname(folder), to));
}

for (const entry of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.(js|html|css|json)$/.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const text = readFileSync(file, 'utf8');
  // only inside the addresses of the published assets
  const fixed = text.replace(/\/app\/assets\/[^"'`)\s]+/g, (address) =>
    HIDDEN.reduce((path, [name, to]) => path.replaceAll(`/${name}/`, `/${to}/`), address),
  );
  if (fixed !== text) writeFileSync(file, fixed);
}
console.log('web app built into dist-lab/app');
