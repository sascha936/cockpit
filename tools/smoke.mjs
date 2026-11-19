// Rauchtest der gebauten Web-App im iPhone-Format (Chromium/Playwright).
// Start: npm run build && npx vite preview --port 4173 & node tools/smoke.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');

const BASE = process.env.SMOKE_URL || 'http://localhost:4173/';
const OUT = process.env.SMOKE_OUT || 'smoke-screens';
mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ ...devices['iPhone 13'], permissions: ['clipboard-read', 'clipboard-write'] });
// Fremde Hosts im Test blockieren (TradingView usw.) – die App muss trotzdem funktionieren
await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text()) && errors.push('console: ' + m.text()));

const step = async (name, fn) => {
  try {
    await fn();
    console.log('✓', name);
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
    console.log('✗', name, e.message);
  }
};

await page.goto(BASE);
await step('Termine mit Demo-Daten', async () => {
  await page.getByRole('heading', { name: 'Termine' }).waitFor();
  await page.getByText('Das sind Beispieltermine').waitFor();
  await page.getByText(/brauchen eine Aktion/).waitFor();
  await page.screenshot({ path: `${OUT}/1-termine.png`, fullPage: true });
});
await step('Scriptable-Termine einfügen', async () => {
  const now = Date.now();
  const json = JSON.stringify({ format: 'cockpit-termine', version: 1, exportedAt: new Date().toISOString(), events: [
    { id: 'x1', title: 'Fußball Training', start: new Date(now + 2 * 86400000).toISOString(), allDay: false, source: 'scriptable', calendar: 'Verein' },
    { id: 'x2', title: 'Arzt', start: new Date(now + 5 * 3600000).toISOString(), allDay: false, source: 'scriptable' },
  ] });
  await page.evaluate((t) => navigator.clipboard.writeText(t), json);
  await page.getByRole('button', { name: /Aus Scriptable einfügen/ }).click();
  await page.getByText('2 Termine übernommen').waitFor();
  await page.getByText('Fußball Training').first().waitFor();
});
await step('Aufgaben + eigene Aufgabe', async () => {
  await page.getByRole('button', { name: /Zu erledigen/ }).click();
  await page.getByText('Beim Fußball anmelden').waitFor();
  await page.getByLabel('Was?').fill('Steuer abgeben');
  await page.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByText('Steuer abgeben').waitFor();
  await page.getByLabel('Beim Fußball anmelden erledigt').check();
  await page.getByText('Erledigt (1)').waitFor();
  await page.screenshot({ path: `${OUT}/2-aufgaben.png`, fullPage: true });
});
await step('Aktien (Demo)', async () => {
  await page.getByRole('button', { name: /Aktien & News/ }).click();
  await page.getByText(/Demo-Daten \(kein API-Key\)/).waitFor();
  await page.getByText('[Demo]', { exact: false }).first().waitFor();
  await page.getByText(/Keine Anlageberatung/).first().waitFor();
  await page.screenshot({ path: `${OUT}/3-aktien.png`, fullPage: true });
});
await step('CSV-Import', async () => {
  await page.getByRole('button', { name: /CSV importieren/ }).click();
  await page.setInputFiles('#csvfile', 'tests/fixtures/csv/trade-republic-bestand.csv');
  await page.getByRole('button', { name: 'Vorschau anzeigen' }).click();
  await page.getByRole('button', { name: /Ticker zu ISIN/ }).click();
  await page.getByText(/Ticker automatisch gefunden/).waitFor();
  await page.getByRole('button', { name: /Positionen übernehmen/ }).click();
  await page.getByText('Gesamtwert').waitFor();
  await page.screenshot({ path: `${OUT}/4-depot.png`, fullPage: true });
});
await step('Einstellungen + Scriptable-Export', async () => {
  await page.getByRole('button', { name: /Einstellungen/ }).click();
  await page.getByText('📲 Für Scriptable kopieren').click();
  await page.getByRole('button', { name: /Für Scriptable kopieren/ }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const cfg = JSON.parse(clip);
  if (!cfg.watchlist || cfg.holdings || /apiKey/.test(clip)) throw new Error('Export enthält falsche Felder');
  await page.getByText('🌙', { exact: false }).count();
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  await page.getByText('📈 Watchlist & wichtige Aktien').click();
  await page.screenshot({ path: `${OUT}/5-einstellungen-dunkel.png`, fullPage: true });
});
await step('Persistenz nach Neuladen', async () => {
  await page.reload();
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  if (theme !== 'dunkel') throw new Error('Theme nicht gespeichert');
  const ls = await page.evaluate(() => JSON.stringify(localStorage));
  if (!ls.includes('Steuer abgeben')) throw new Error('Aufgabe nicht gespeichert');
});
await step('Manifest + Service Worker', async () => {
  const m = await (await page.request.get(BASE + 'manifest.webmanifest')).json();
  if (m.display !== 'standalone' || m.icons.length < 3) throw new Error('Manifest unvollständig');
  const sw = await page.request.get(BASE + 'sw.js');
  if (!sw.ok()) throw new Error('sw.js fehlt');
});
await browser.close();
if (errors.length) {
  console.log('\nFEHLER:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('\nAlle Rauchtests bestanden. Screenshots in', OUT);
