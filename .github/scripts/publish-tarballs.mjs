/* oxlint-disable no-console */
// Checks packed tarballs and publishes them in dependency order.
// Usage: node publish-tarballs.mjs <dir> [--publish] [--provenance]
// Without --publish it runs `npm publish --dry-run`.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const SCOPE = '@mytracelight/';
const REGISTRY = 'https://registry.npmjs.org';
const DEPENDENCY_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies'];

const args = process.argv.slice(2);
const dir = resolve(args.find(arg => !arg.startsWith('--')) ?? '.');
const publish = args.includes('--publish');
const provenance = args.includes('--provenance');

const tar = (...tarArgs) => execFileSync('tar', tarArgs, { cwd: dir, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

async function isPublished(name, version) {
  const res = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}/${version}`);
  if (res.status === 404) return false;
  if (!res.ok) throw new Error(`${REGISTRY} answered ${res.status} for ${name}@${version}`);
  return true;
}

const packages = new Map();
for (const file of readdirSync(dir)
  .filter(name => name.endsWith('.tgz'))
  .sort()) {
  const manifest = JSON.parse(tar('-xzOf', file, 'package/package.json'));
  if (packages.has(manifest.name)) throw new Error(`Two tarballs for ${manifest.name}`);
  packages.set(manifest.name, { file, manifest, entries: tar('-tzf', file).split(/\r?\n/) });
}
if (!packages.size) throw new Error(`No tarballs in ${dir}`);

const errors = [];
const missing = new Set();
for (const { manifest, entries } of packages.values()) {
  const id = `${manifest.name}@${manifest.version}`;
  if (!manifest.name.startsWith(SCOPE) || manifest.private) errors.push(`${id}: not a public ${SCOPE}* package`);
  if (!entries.some(entry => /^package\/LICENSE/i.test(entry))) errors.push(`${id}: no LICENSE`);
  const junk = entries.find(entry =>
    /(^|\/)(\.env[^/]*|\.npmrc|node_modules\/.*|[^/]+\.(pem|key|p12|keystore))$/.test(entry),
  );
  if (junk) errors.push(`${id}: contains ${junk}`);

  for (const field of DEPENDENCY_FIELDS) {
    for (const [name, spec] of Object.entries(manifest[field] ?? {})) {
      if (/^(file|link|portal|patch|workspace|catalog|git|https?)[:+]/.test(spec)) {
        errors.push(`${id}: ${field} ${name} uses "${spec}"`);
      } else if (name.startsWith(SCOPE)) {
        const sibling = packages.get(name);
        if (sibling ? sibling.manifest.version !== spec : !(await isPublished(name, spec)))
          missing.add(`${name}@${spec}`);
      }
    }
  }
}
if (missing.size) errors.push(`neither in this release nor on npm: ${[...missing].join(', ')}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}

const ordered = new Set();
function visit(name) {
  if (ordered.has(name) || !packages.has(name)) return;
  const { manifest } = packages.get(name);
  for (const field of DEPENDENCY_FIELDS) Object.keys(manifest[field] ?? {}).forEach(visit);
  ordered.add(name);
}
[...packages.keys()].forEach(visit);

for (const name of ordered) {
  const { file, manifest } = packages.get(name);
  const id = `${name}@${manifest.version}`;
  const tag = manifest.version.includes('-') ? 'next' : 'latest';
  let result = 'skipped, already on npm';
  if (!(await isPublished(name, manifest.version))) {
    const npmArgs = ['publish', `./${file}`, '--access', 'public', '--tag', tag];
    if (provenance) npmArgs.push('--provenance');
    if (!publish) npmArgs.push('--dry-run');
    // Tarball names only hold [a-z0-9.-], so the shell npm.cmd needs on Windows is safe here.
    execFileSync('npm', npmArgs, { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });
    result = `${publish ? 'published' : 'dry run'} (${tag})`;
  }
  console.log(`${id}: ${result}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `- ${id}: ${result}\n`);
}
