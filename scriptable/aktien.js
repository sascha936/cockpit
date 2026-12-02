// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: green; icon-glyph: list-alt;
/* global importModule, Script, UITable, UITableRow, Safari, Font, config */
// ---------------------------------------------------------------
// Cockpit – Aktien und Nachrichten (Liste)
// Watchlist mit Kurs und Veränderung, darunter Schlagzeilen zu wichtigen Aktien.
// Tippen auf eine Schlagzeile öffnet den Artikel.
// Kurse können verzögert sein. Keine Anlageberatung.
// ---------------------------------------------------------------
const lib = importModule('lib');

const { config: cfg } = await lib.loadConfig();
const pal = lib.palette(cfg);
const f = lib.fonts();
const table = new UITable();
table.showSeparators = true;

function textRow(title, subtitle, color) {
  const r = new UITableRow();
  r.height = 60;
  const c = r.addText(title, subtitle);
  c.subtitleFont = f.small;
  if (color) c.titleColor = color;
  table.addRow(r);
}

async function render(force) {
  const now = new Date();
  let res;
  try {
    res = await lib.loadMarketCached(cfg, { now, force, withNews: true });
  } catch (e) {
    res = { quotes: {}, news: {}, stale: [], messages: [lib.friendlyError(e)], noKey: false };
  }
  const alerts = lib.checkThresholds(cfg.watchlist, res.quotes, cfg);
  table.removeAllRows();

  const head = new UITableRow();
  head.isHeader = true;
  head.height = 56;
  const hc = head.addText('Aktien', `Stand ${lib.formatTime(now)} · ${lib.DISCLAIMER}`);
  hc.titleFont = Font.boldSystemFont(22);
  hc.subtitleFont = f.small;
  table.addRow(head);

  if (!cfg.watchlist.length) {
    textRow('Watchlist ist leer', 'Aktien in der Web-App hinzufügen und mit „setup“ übertragen.');
    return;
  }
  if (res.noKey) {
    textRow('API-Key fehlt', 'Im Skript „setup“ unter „API-Key eintragen“ hinterlegen.');
    return;
  }
  for (const m of res.messages) textRow('Hinweis', m);
  for (const a of alerts) textRow(`${a.name} ${lib.formatPercent(a.changePercent)}`, `Schwelle ±${lib.formatNumber(a.threshold, 1)} % überschritten`, a.direction === 'hoch' ? pal.green : pal.red);

  const refresh = new UITableRow();
  refresh.addButton('Aktualisieren').onTap = () => render(true).then(() => table.reload());
  table.addRow(refresh);

  for (const w of cfg.watchlist) {
    const q = res.quotes[w.symbol];
    const r = new UITableRow();
    r.height = 56;
    const n = r.addText(w.symbol, w.name);
    n.widthWeight = 45;
    n.titleFont = f.big;
    if (res.stale.includes(w.symbol)) n.subtitleColor = pal.sub;
    const p = r.addText(q ? lib.formatPrice(q.price, q.currency || lib.guessCurrency(w)) : '–', q ? lib.formatChange(q.change) : '');
    p.widthWeight = 30;
    p.rightAligned();
    const c = r.addText(q ? lib.formatPercent(q.changePercent) : '–');
    c.widthWeight = 25;
    c.rightAligned();
    c.titleFont = f.bodyBold;
    c.titleColor = !q || Math.abs(q.changePercent) < 0.005 ? pal.sub : q.changePercent > 0 ? pal.green : pal.red;
    table.addRow(r);

    for (const it of res.news[w.symbol] || []) {
      const nr = new UITableRow();
      nr.height = 66;
      const t = nr.addText(it.headline, `${it.source || 'Quelle unbekannt'} · ${lib.formatAgo(new Date(it.datetime), now)}`);
      t.titleFont = f.body;
      t.subtitleFont = f.small;
      t.subtitleColor = pal.sub;
      nr.onSelect = () => Safari.open(it.url);
      nr.dismissOnSelect = false;
      table.addRow(nr);
    }
  }
}

await render(false);
if (config.runsInApp || config.runsFromShortcut) await table.present(false);
Script.complete();
