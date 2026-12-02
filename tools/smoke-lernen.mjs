// Rauchtest Lernen: eine Lektion komplett durchspielen (Chromium/Playwright, iPhone-Format).
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const BASE = process.env.SMOKE_URL || 'http://localhost:4173/';
const OUT = process.env.SMOKE_OUT || 'smoke-screens';
mkdirSync(OUT, { recursive: true });
const u = JSON.parse(readFileSync('content/serbisch/einheiten/01-begruessung.json', 'utf8'));
const deVon = new Map(u.eintraege.map((e) => [e.sr, e.de.split('|')[0]]));

const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(BASE + '#lernen');
await page.getByRole('heading', { name: 'Serbisch' }).waitFor();
await page.screenshot({ path: `${OUT}/l1-uebersicht.png`, fullPage: true });
await page.getByRole('button', { name: /^Weiterlernen/ }).click();
const typen = new Set();
let shot = 0;
for (let schritt = 0; schritt < 80; schritt++) {
  if (await page.getByRole('heading', { name: /abgeschlossen/ }).count()) break;
  const body = page.locator('.lesson-body');
  const label = (await body.locator('.ex-label').first().textContent().catch(() => '')) || '';
  typen.add(label.replace(/:.*/, ''));
  if (process.env.DEBUG) console.log('schritt', schritt, JSON.stringify(label));
  if (shot < 8 && !/Neu/.test(label)) {
    await page.screenshot({ path: `${OUT}/l2-uebung-${shot++}.png` });
  }
  if (/Finde die Paare/.test(label)) {
    const links = body.locator('.paare-spalte').first().locator('button');
    const n = await links.count();
    for (let i = 0; i < n; i++) {
      const b = links.nth(i);
      if (await b.isDisabled()) continue;
      const sr = (await b.textContent()).trim();
      await b.click();
      const ziel = body.locator('.paare-spalte').nth(1).getByRole('button', { name: deVon.get(sr), exact: true });
      if (process.env.DEBUG) console.log('paar', sr, '→', deVon.get(sr), await ziel.count());
      await ziel.first().click();
    }
  } else if (/Sag es|Hör zu und sprich/.test(label)) {
    if (await page.getByRole('button', { name: 'Lösung zeigen' }).count()) await page.getByRole('button', { name: 'Lösung zeigen' }).click();
    await page.getByRole('button', { name: 'Konnte ich' }).click();
  } else if (/Gespräch/.test(label)) {
    for (let k = 0; k < 20; k++) {
      const end = page.getByRole('button', { name: 'Gespräch beenden' });
      if (await end.count()) { await end.click(); break; }
      const opts = body.locator('.opt-list .opt');
      if (await opts.count()) await opts.first().click();
      else await page.getByRole('button', { name: 'Weiter', exact: true }).first().click();
    }
  } else if (/Ergänze|Übersetze/.test(label)) {
    await body.locator('.tile-pool .tile:not([disabled])').first().click();
  } else if (/Schreib/.test(label)) {
    await body.locator('input').fill('test');
  } else if (!/Neu/.test(label)) {
    await body.locator('.opt').first().click();
  }
  const pruefen = page.getByRole('button', { name: 'Prüfen' });
  if (await pruefen.count() && (await pruefen.isEnabled())) await pruefen.click();
  try {
    await page.locator('.lesson-foot').getByRole('button', { name: 'Weiter' }).click({ timeout: 4000 });
  } catch (e) {
    await page.screenshot({ path: `${OUT}/l-fehler.png` });
    console.log('Hängt bei:', label);
    throw e;
  }
}
await page.getByRole('heading', { name: /abgeschlossen/ }).waitFor({ timeout: 3000 });
await page.screenshot({ path: `${OUT}/l3-ergebnis.png` });
await page.getByRole('button', { name: 'Weiter' }).click();
const txt = await page.locator('main').innerText();
console.log('Übungstypen:', [...typen].join(' | '));
console.log('Punkte heute sichtbar:', /10\s*\/ 20/.test(txt.replace(/\n/g, ' ')));
console.log('Fehler:', errors);
await browser.close();
if (errors.length) process.exit(1);
