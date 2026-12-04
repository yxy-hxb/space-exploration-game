// Deterministic hand-in for Starlight Survey: static game, real captures, canonical dossier.
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, openSync, readSync, closeSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const destinationRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(destinationRoot, { recursive: true });
cpSync(join(repositoryRoot, 'game'), join(destinationRoot, 'game'), { recursive: true });
mkdirSync(join(destinationRoot, 'screenshots'), { recursive: true });
if (existsSync(join(repositoryRoot, 'screenshots'))) {
  cpSync(join(repositoryRoot, 'screenshots'), join(destinationRoot, 'screenshots'), { recursive: true });
}
try {
  const canonicalDossier = buildDossier(destinationRoot, caps);
  writeFileSync(join(destinationRoot, 'dossier.json'), canonicalDossier);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(refusalReport(destinationRoot, 'game', caps, error));
  process.exitCode = 1;
}

// Diagnose every cap violation locally rather than hiding all but the first refusal.
function dossierRefusals(dir: string, root: 'game' | 'app', limits: DossierCaps): string[] {
  const problems: string[] = [];
  const number = (value: number) => value.toLocaleString('en-US');
  const limit = (name: 'max_files' | 'max_bytes' | 'path_max_bytes') =>
    (limits as unknown as Record<string, number | undefined>)[`${root}_${name}`];
  const directory = (path: string) => {
    try { return lstatSync(path).isDirectory(); } catch { return false; }
  };
  const entriesAt = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); }
    catch { problems.push(`dossier: ${shown} cannot be read`); return []; }
  };
  const tree = join(dir, root);
  if (!directory(tree)) problems.push(`dossier: ${root}/ must be a directory containing index.html`);
  else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const groups = new Map<string, number>();
    const pending = [''];
    let count = 0;
    const maxPath = limit('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
    while (pending.length) {
      const parent = pending.pop()!;
      for (const entry of entriesAt(join(tree, parent), `${root}/${parent}`)) {
        const path = parent ? `${parent}/${entry.name}` : entry.name;
        count += 1;
        const bytes = Buffer.byteLength(path);
        if (bytes > maxPath) longPaths.push(`dossier cap: ${root}/${path} is a ${number(bytes)} byte path (max ${number(maxPath)})`);
        const info = lstatSync(join(tree, path));
        if (info.isDirectory()) { directories.push(path); pending.push(path); }
        else if (info.isFile()) files.push({ path, bytes: info.size });
        else problems.push(`dossier: ${root}/${path} is a symbolic link or special file`);
        if (parent) {
          const top = path.split('/')[0]!;
          groups.set(top, (groups.get(top) || 0) + 1);
        }
      }
    }
    problems.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) problems.push(`dossier cap: ${longPaths.length - 5} more paths exceed ${maxPath} bytes`);
    const maxCount = limit('max_files') ?? Infinity;
    if (count > maxCount) {
      const busiest = [...groups].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, total]) => `${root}/${name}/ (${number(total)})`);
      problems.push(`dossier cap: ${root}/ has ${number(count)} entries (max ${number(maxCount)}); largest groups: ${busiest.join(', ')}`);
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    const maxBytes = limit('max_bytes') ?? Infinity;
    if (totalBytes > maxBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map(file => `${root}/${file.path} (${number(file.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/ totals ${number(totalBytes)} bytes (max ${number(maxBytes)}); largest: ${largest.join(', ')}`);
    }
    const index = files.find(file => file.path === 'index.html');
    if (directories.includes('index.html')) problems.push(`dossier: ${root}/index.html is a directory`);
    else if (!index) problems.push(`dossier: ${root}/index.html is missing`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${number(index.bytes)} bytes (max ${number(INDEX_HTML_MAX_BYTES)})`);
  }
  const shots = join(dir, 'screenshots');
  const maxImages = Math.min(limits.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxImageBytes = Math.min(limits.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!directory(shots)) problems.push('dossier: screenshots/ is missing or is not a directory');
  else {
    const names = entriesAt(shots, 'screenshots/').filter(entry => entry.isFile() && !entry.name.startsWith('.')).map(entry => entry.name).sort();
    if (!names.length) problems.push('dossier: screenshots/ holds no image; capture the actual game in a browser first');
    if (names.length > maxImages) problems.push(`dossier cap: screenshots/ has ${names.length} files (max ${maxImages}): ${names.join(', ')}`);
    const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    for (const name of names) {
      const file = join(shots, name), bytes = lstatSync(file).size;
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name} has an invalid image name`);
      if (bytes > maxImageBytes) problems.push(`dossier cap: screenshots/${name} is ${number(bytes)} bytes (max ${number(maxImageBytes)})`);
      const header = Buffer.alloc(8), descriptor = openSync(file, 'r');
      try { readSync(descriptor, header, 0, 8, 0); } finally { closeSync(descriptor); }
      if (!header.equals(pngHeader) && !(header[0] === 255 && header[1] === 216 && header[2] === 255)) {
        problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
      }
    }
  }
  return problems;
}

function refusalReport(dir: string, root: 'game' | 'app', limits: DossierCaps, error: Error): string {
  let problems: string[] = [];
  try { problems = dossierRefusals(dir, root, limits); } catch { /* Preserve the original refusal if a file disappears. */ }
  if (!problems.length) return `main.ts: no dossier.json written: ${error.message}`;
  return [`main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length} reasons):`,
    ...problems.map(problem => `  ${problem}`), `(buildDossier stopped at: ${error.message})`].join('\n');
}
