// Ergänzt in content/serbisch/**/*.json die kyrillische Schrift, die Aussprachehilfe und die Audio-Referenz
// und prüft die Struktur. Aufruf: npm run lernen:anreichern
// Von Hand gesetzte Aussprache bleibt erhalten, wenn "aussprache_manuell": true.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const r = await build({ entryPoints: ['shared/src/lernen/translit.ts'], bundle: true, write: false, format: 'esm', platform: 'node' });
const { latinToCyrillic, ausspracheHilfe } = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64'));

const DIR = 'content/serbisch';
const fehler = [];
let review = 0;
const alleIds = new Set();

function satz(o) {
  if (!o) return o;
  return { sr: o.sr, cyr: latinToCyrillic(o.sr), de: o.de };
}
function schreib(path, obj) {
  writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
}

for (const f of readdirSync(join(DIR, 'einheiten')).filter((x) => x.endsWith('.json')).sort()) {
  const path = join(DIR, 'einheiten', f);
  const u = JSON.parse(readFileSync(path, 'utf8'));
  const ids = new Set();
  u.eintraege = u.eintraege.map((e) => {
    if (!e.id || !e.sr || !e.de || !e.bsp?.sr || !e.bsp?.de) fehler.push(`${f}: Eintrag unvollständig: ${JSON.stringify(e).slice(0, 80)}`);
    if (ids.has(e.id) || alleIds.has(e.id)) fehler.push(`${f}: doppelte ID ${e.id}`);
    ids.add(e.id);
    alleIds.add(e.id);
    if (e.needs_review) review++;
    const out = {
      id: e.id,
      sr: e.sr,
      cyr: latinToCyrillic(e.sr),
      de: e.de,
      aussprache: e.aussprache_manuell ? e.aussprache : ausspracheHilfe(e.sr),
      bsp: satz(e.bsp),
      audio: e.audio || 'tts',
      typ: e.typ || 'wort',
    };
    for (const k of ['bild', 'hinweis', 'needs_review', 'aussprache_manuell']) if (e[k] !== undefined) out[k] = e[k];
    return out;
  });
  for (const l of u.lektionen) for (const id of l.eintraege) if (!ids.has(id)) fehler.push(`${f}: Lektion ${l.id} verweist auf unbekannte ID ${id}`);
  const inLektion = new Set(u.lektionen.flatMap((l) => l.eintraege));
  for (const id of ids) if (!inLektion.has(id)) fehler.push(`${f}: ${id} ist keiner Lektion zugeordnet`);
  if (u.eintraege.length < 20 || u.eintraege.length > 40) fehler.push(`${f}: ${u.eintraege.length} Einträge (erwartet 20–40)`);
  if (u.lektionen.length < 5 || u.lektionen.length > 8) fehler.push(`${f}: ${u.lektionen.length} Lektionen (erwartet 5–8)`);
  u.dialoge = (u.dialoge || []).map((d) => ({ ...d, zeilen: d.zeilen.map((z) => ({ ...z, cyr: latinToCyrillic(z.sr), ...(z.falsch ? { falsch: z.falsch } : {}) })) }));
  schreib(path, u);
  console.log(`${f}: ${u.eintraege.length} Einträge, ${u.lektionen.length} Lektionen, ${u.dialoge.length} Dialoge`);
}

for (const name of ['gespraech.json', 'partner.json', 'checks.json']) {
  const path = join(DIR, name);
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    continue;
  }
  if (name === 'gespraech.json')
    data.pakete = data.pakete.map((p) => ({ ...p, phrasen: p.phrasen.map((x) => ({ ...x, cyr: latinToCyrillic(x.sr), aussprache: ausspracheHilfe(x.sr) })) }));
  if (name === 'partner.json')
    data.fragen = data.fragen.map((q) => ({ ...q, frage: satz(q.frage), antworten: q.antworten.map(satz) }));
  if (name === 'checks.json') data.checks = data.checks.map((c) => ({ ...c, aufgaben: c.aufgaben.map((a) => ({ ...a, cyr: latinToCyrillic(a.sr) })) }));
  const s = JSON.stringify(data);
  review += (s.match(/"needs_review":true/g) || []).length;
  schreib(path, data);
  console.log(`${name}: angereichert`);
}

// Prüfliste für Gesprächspartner
{
  const zeilen = ['# Prüfliste Serbisch', '', 'Automatisch erzeugt von `npm run lernen:anreichern`. Einträge mit `needs_review` bitte mit Muttersprachlern prüfen und danach in der JSON-Datei das Feld entfernen.', ''];
  for (const f of readdirSync(join(DIR, 'einheiten')).filter((x) => x.endsWith('.json')).sort()) {
    const u = JSON.parse(readFileSync(join(DIR, 'einheiten', f), 'utf8'));
    const offen = u.eintraege.filter((e) => e.needs_review);
    if (!offen.length) continue;
    zeilen.push(`## ${u.nr}. ${u.titel}`, '', '| Serbisch | Deutsch | Beispiel | Hinweis |', '|---|---|---|---|');
    for (const e of offen) zeilen.push(`| ${e.sr} | ${e.de.replace(/\|/g, ' / ')} | ${e.bsp.sr} – ${e.bsp.de} | ${e.hinweis ?? ''} |`);
    zeilen.push('');
  }
  for (const [name, feld] of [['gespraech.json', 'pakete'], ['partner.json', 'fragen']]) {
    try {
      const d = JSON.parse(readFileSync(join(DIR, name), 'utf8'));
      const offen = feld === 'pakete' ? d.pakete.flatMap((p) => p.phrasen.filter((x) => x.needs_review).map((x) => `| ${x.sr} | ${x.de} | ${p.titel} |`)) : d.fragen.filter((q) => q.needs_review).map((q) => `| ${q.frage.sr} | ${q.frage.de} | ${q.thema} |`);
      if (offen.length) zeilen.push(`## ${name}`, '', '| Serbisch | Deutsch | Bereich |', '|---|---|---|', ...offen, '');
    } catch {
      /* Datei fehlt */
    }
  }
  writeFileSync('LERN_PRUEFLISTE.md', zeilen.join('\n') + '\n');
}

console.log(`\nZu prüfen (needs_review): ${review}`);
if (fehler.length) {
  console.error('\nFEHLER:\n' + fehler.join('\n'));
  process.exit(1);
}
