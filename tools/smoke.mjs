// Rauchtest der gebauten Web-App im iPhone-Format (Chromium/Playwright).
// Kursdaten werden im Test über abgefangene Netzwerkanfragen geliefert (Test-Fixtures).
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

// Alles Fremde blockieren (zuerst registriert = niedrigste Priorität), dann Test-Fixtures für die Datenquellen
await ctx.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
const cors = { 'access-control-allow-origin': '*', 'content-type': 'application/json' };
const json = (r, body) => r.fulfill({ status: 200, headers: cors, body: JSON.stringify(body) });
await ctx.route(/finnhub\.io\/api\/v1\/quote/, (r) => json(r, { c: 189.5, d: 2.4, dp: 1.28, o: 187.2, h: 190.1, l: 186.9, pc: 187.1, t: Math.floor(Date.now() / 1000) }));
await ctx.route(/finnhub\.io\/api\/v1\/company-news/, (r) => json(r, [{ id: 1, headline: 'Quartalszahlen über den Erwartungen', source: 'Testquelle', url: 'https://example.org/a', datetime: Math.floor(Date.now() / 1000) - 3600 }]));
await ctx.route(/finnhub\.io\/api\/v1\/stock\/metric/, (r) => json(r, { metric: { '52WeekHigh': 199.6, '52WeekLow': 164.1, marketCapitalization: 2850000, peTTM: 29.4, beta: 1.21 } }));
await ctx.route(/finnhub\.io\/api\/v1\/search/, (r) => json(r, { count: 1, result: [{ symbol: 'AAPL', description: 'APPLE INC', type: 'Common Stock' }] }));
await ctx.route(/api\.twelvedata\.com\/time_series/, (r) => {
  const values = [];
  const now = Date.now();
  for (let i = 0; i < 60; i++) {
    const d = new Date(now - i * 86400000);
    values.push({ datetime: d.toISOString().slice(0, 10), close: String(170 + 15 * Math.sin(i / 8) + i * 0.1) });
  }
  json(r, { meta: { exchange_timezone: 'America/New_York' }, status: 'ok', values });
});

const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text()) && errors.push('console: ' + m.text()));

const step = async (name, fn) => {
  try {
    await fn();
    console.log('ok  ', name);
  } catch (e) {
    errors.push(`${name}: ${e.message}`);
    console.log('FEHL', name, e.message);
  }
};
const noEmoji = async (where) => {
  const t = await page.evaluate(() => document.body.innerText);
  if (/\p{Extended_Pictographic}/u.test(t)) throw new Error(`Emoji gefunden (${where})`);
};

await page.goto(BASE);
await step('Leerzustand Termine', async () => {
  await page.getByRole('heading', { name: 'Termine', level: 1 }).waitFor();
  await page.getByText('Noch keine Termine').waitFor();
  await noEmoji('Termine');
  await page.screenshot({ path: `${OUT}/1-termine-leer.png` });
});
await step('Termine einfügen', async () => {
  const now = Date.now();
  const text = JSON.stringify({ format: 'cockpit-termine', version: 1, exportedAt: new Date().toISOString(), events: [
    { id: 'x1', title: 'Fußball Training', start: new Date(now + 2 * 86400000).toISOString(), allDay: false, source: 'scriptable', calendar: 'Verein' },
    { id: 'x2', title: 'Elternabend', start: new Date(now + 3 * 86400000).toISOString(), allDay: false, source: 'scriptable', notes: 'Bitte Rückmeldung' },
  ] });
  await page.evaluate((t) => navigator.clipboard.writeText(t), text);
  await page.getByRole('button', { name: 'Einfügen' }).first().click();
  await page.getByText('2 Termine übernommen').waitFor();
  await page.getByText('Fußball Training').first().waitFor();
});
await step('Regel anlegen', async () => {
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('button', { name: /^Regeln/ }).click();
  await page.getByRole('button', { name: 'Regel hinzufügen' }).click();
  const words = page.getByLabel('Wenn der Termin eines dieser Wörter enthält');
  await words.fill('Fußball');
  await words.blur();
  await page.getByLabel('Tage vorher', { exact: true }).fill('2');
  await page.getByRole('button', { name: 'Einstellungen' }).first().click();
});
await step('Aufgabe abhaken mit Snackbar', async () => {
  await page.getByRole('navigation').getByRole('button', { name: /Aufgaben/ }).click();
  await page.getByText('Zu- oder absagen').first().waitFor();
  await page.getByRole('button', { name: /Elternabend erledigen/ }).click();
  await page.getByText('Erledigt', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Rückgängig' }).waitFor();
  await page.screenshot({ path: `${OUT}/2-aufgaben.png` });
  await page.getByText(/^Erledigt · 1/).waitFor();
  await noEmoji('Aufgaben');
});
await step('Aktie ohne Key direkt hinzufügen', async () => {
  await page.getByRole('navigation').getByRole('button', { name: 'Aktien' }).click();
  await page.getByText('Keine Aktien in der Watchlist').waitFor();
  await page.getByRole('button', { name: 'Aktie hinzufügen' }).click();
  await page.getByText('Suche braucht einen API-Key').waitFor();
  await page.getByLabel('Kürzel', { exact: true }).fill('msft');
  await page.getByLabel('Name').fill('Microsoft');
  await page.getByRole('button', { name: 'Hinzufügen', exact: true }).click();
  await page.getByText('MSFT hinzugefügt').waitFor();
  await page.getByText('Watchlist · 1').waitFor();
  await page.getByLabel('Liste von Aktien').fill('1. Nvidia (NVDA)\n2. Tesla (TSLA)\nMSFT');
  await page.getByText('Erkannt: NVDA, TSLA, MSFT').waitFor();
  await page.getByRole('button', { name: '3 hinzufügen' }).click();
  await page.getByText('2 Aktien hinzugefügt, 1 schon vorhanden').waitFor();
  await page.getByText('Watchlist · 3').waitFor();
  await page.getByRole('navigation').getByRole('button', { name: 'Aktien' }).click();
  await page.getByText('API-Key fehlt').waitFor();
});
await step('Key und Watchlist', async () => {
  await page.getByRole('navigation').getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('button', { name: /^Datenquellen/ }).click();
  await page.getByLabel('API-Key').first().fill('TESTKEY');
  await page.getByLabel('API-Key').nth(1).fill('TESTKEY2');
  await page.getByRole('button', { name: 'Einstellungen' }).first().click();
  await page.getByRole('button', { name: /^Watchlist/ }).click();
  await page.getByLabel('Aktie suchen').fill('Apple');
  await page.getByRole('button', { name: 'Suchen' }).click();
  await page.getByText('APPLE INC').click();
  await page.getByText('AAPL hinzugefügt').waitFor();
});
await step('Aktien mit Kursen und Detail-Sheet', async () => {
  await page.getByRole('navigation').getByRole('button', { name: 'Aktien' }).click();
  await page.getByText('+1,28 %').first().waitFor();
  await page.screenshot({ path: `${OUT}/3-aktien.png` });
  await page.getByRole('button', { name: /Apple Inc öffnen/i }).click();
  await page.getByRole('dialog').waitFor();
  await page.getByRole('button', { name: '1M' }).click();
  await page.locator('.chart svg').waitFor();
  await page.getByText('Kennzahlen').waitFor();
  await page.getByText('29,4').waitFor();
  const box = await page.locator('.chart').boundingBox();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2);
  await page.locator('.chart-cross').waitFor({ state: 'attached' });
  await page.screenshot({ path: `${OUT}/4-sheet-fadenkreuz.png` });
  await page.mouse.up();
  await noEmoji('Sheet');
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'detached' });
});
await step('Für Scriptable kopieren', async () => {
  await page.getByRole('navigation').getByRole('button', { name: 'Einstellungen' }).click();
  await page.getByRole('button', { name: /^Scriptable/ }).click();
  await page.getByRole('button', { name: 'Für Scriptable kopieren' }).click();
  await page.getByText('In die Zwischenablage kopiert').waitFor();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const cfg = JSON.parse(clip);
  if (!cfg.watchlist.length || /TESTKEY|holdings/.test(clip)) throw new Error('Export enthält falsche Felder');
});
await step('Dunkelmodus und Speichern', async () => {
  await page.getByRole('button', { name: 'Einstellungen' }).first().click();
  await page.getByRole('button', { name: 'Dunkel' }).click();
  await page.screenshot({ path: `${OUT}/5-einstellungen-dunkel.png` });
  await page.reload();
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== 'dunkel') throw new Error('Theme nicht gespeichert');
});
await step('Manifest + Service Worker', async () => {
  const m = await (await page.request.get(BASE + 'manifest.webmanifest')).json();
  if (m.display !== 'standalone' || m.icons.length < 3) throw new Error('Manifest unvollständig');
  if (!(await page.request.get(BASE + 'sw.js')).ok()) throw new Error('sw.js fehlt');
});
await browser.close();
if (errors.length) {
  console.log('\nFEHLER:\n' + errors.join('\n'));
  process.exit(1);
}
console.log('\nAlle Rauchtests bestanden. Screenshots in', OUT);
