// Um comando: sobe a versão, builda o APK no EAS e publica como GitHub Release.
// Os celulares veem o release, baixam e abrem o instalador sozinhos (src/lib/apkUpdate.js).
// Uso: npm run release:apk            -> patch (2.0.1 -> 2.0.2)
//      npm run release:apk -- minor   -> 2.0.1 -> 2.1.0
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Buffer } from 'node:buffer';

const run = (cmd, opts = {}) => execSync(cmd, { stdio: 'inherit', ...opts });
const out = (cmd) => execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });

if (out('git status --porcelain --untracked-files=no').trim()) {
  console.error('Tem alteração sem commit. Commita antes de lançar.');
  process.exit(1);
}

const bump = process.argv[2] || 'patch';
const app = JSON.parse(readFileSync('app.json', 'utf8'));
const [maj, min, pat] = app.expo.version.split('.').map(Number);
const version =
  bump === 'major' ? `${maj + 1}.0.0` : bump === 'minor' ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;
app.expo.version = version;
app.expo.android.versionCode += 1;
writeFileSync('app.json', `${JSON.stringify(app, null, 2)}\n`);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
pkg.version = version;
writeFileSync('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
const tag = `v${version}`;
console.log(`\n> ${tag} (versionCode ${app.expo.android.versionCode})`);

run(`git commit -qam "chore(release): ${version} (versionCode ${app.expo.android.versionCode})"`);
run('git push -q');

console.log('\n> build no EAS (espera a fila, pode demorar)…');
const builds = JSON.parse(
  out('npx eas-cli@latest build --platform android --profile preview --non-interactive --wait --json')
);
const url = builds[0] && builds[0].artifacts && builds[0].artifacts.applicationArchiveUrl;
if (!url) {
  console.error('Build sem APK. Veja os logs no expo.dev.');
  process.exit(1);
}

const dir = join(tmpdir(), `nos-dois-${tag}`);
mkdirSync(dir, { recursive: true });
const apk = join(dir, `nos-dois-${tag}.apk`);
const res = await fetch(url);
if (!res.ok) throw new Error(`download do APK falhou: ${res.status}`);
writeFileSync(apk, Buffer.from(await res.arrayBuffer()));

run(
  `gh release create ${tag} "${apk}" --title "Nós Dois ${version}" --notes "APK ${version}. O app avisa e instala por cima."`
);
rmSync(dir, { recursive: true, force: true });
console.log(`\n> pronto: os celulares vão oferecer a ${version} ao abrir o app.`);
