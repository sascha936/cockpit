// Bündelt shared/src + scriptable/src/lib.entry.js zu scriptable/lib.js (CommonJS für importModule).
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: gray; icon-glyph: cogs;
// ---------------------------------------------------------------
// iPhone-Cockpit – gemeinsame Bibliothek (lib.js) v${pkg.version}
// AUTOMATISCH ERZEUGT aus shared/src und scriptable/src/lib.entry.js.
// Nicht von Hand bearbeiten, sondern "npm run build:scriptable" ausführen.
// Wird von den anderen Skripten mit importModule('lib') geladen.
// ---------------------------------------------------------------
`;

const res = await build({
  entryPoints: ['scriptable/src/lib.entry.js'],
  bundle: true,
  format: 'cjs',
  platform: 'neutral',
  target: 'es2020',
  write: false,
  legalComments: 'none',
  charset: 'utf8',
});
const out = banner + res.outputFiles[0].text;
writeFileSync('scriptable/lib.js', out);
console.log(`scriptable/lib.js geschrieben (${(out.length / 1024).toFixed(1)} KB)`);
