// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: green; icon-glyph: list-alt;
/* global importModule, Script, UITable, UITableRow, Safari, config */
// ---------------------------------------------------------------
// iPhone-Cockpit – Aktien & News (Liste)
// Watchlist mit Kurs und %-Änderung, darunter 3–5 Schlagzeilen zu wichtigen Aktien.
// Tippen auf eine Schlagzeile öffnet den Artikel.
// Kurse können verzögert sein. Keine Anlageberatung.
// ---------------------------------------------------------------
const lib = importModule('lib');

const { config: cfg } = await lib.loadConfig();
const pal = lib.palette(cfg);
const f = lib.fonts();
const table = new UITable();
table.showSeparators = true;

async function render(force) {
  const now = new Date();
  let res;
  try {
    res = await lib.loadMarketCached(cfg, { now, force, withNews: true });
  } catch (e) {
    res = { quotes: {}, news: {}, stale: [], messages: [lib.friendlyError(e)], demo: false };
  }
  const alerts = lib.checkThresholds(cfg.watchlist, res.quotes, cfg);
  table.removeAllRows();

  const head = new UITableRow();
  head.isHeader = true;
  head.height = 60;
  head.addText('Aktien & News', `${res.demo ? 'Demo-Daten · ' : ''}Stand ${lib.formatTime(now)} · ${lib.DISCLAIMER}`).subtitleFont = f.small;
  table.addRow(head);

  for (const m of res.messages) {
    const r = new UITableRow();
    r.backgroundColor = pal.redBg;
    r.height = 64;
    const c = r.addText('Hinweis', m);
    c.subtitleFont = f.small;
    table.addRow(r);
  }
  for (const a of alerts) {
    const r = new UITableRow();
    r.backgroundColor = pal.redBg;
    const c = r.addText(`⚠️ ${a.name} ${lib.formatPercent(a.changePercent)}`, `Schwelle ±${lib.formatNumber(a.threshold, 1)} % überschritten`);
    c.titleColor = pal.red;
    table.addRow(r);
  }

  const refresh = new UITableRow();
  refresh.addButton('↻ Jetzt aktualisieren').onTap = () => render(true).then(() => table.reload());
  table.addRow(refresh);

  for (const w of cfg.watchlist) {
    const q = res.quotes[w.symbol];
    const r = new UITableRow();
    r.height = 56;
    const n = r.addText(`${w.important ? '★ ' : ''}${w.symbol}`, w.name);
    n.widthWeight = 45;
    n.titleFont = f.big;
    const p = r.addText(q ? lib.formatPrice(q.price, q.currency || lib.guessCurrency(w)) : '–', q ? lib.formatChange(q.change) : '');
    p.widthWeight = 30;
    p.rightAligned();
    const c = r.addText(q ? `${lib.trendArrow(q.changePercent)} ${lib.formatPercent(q.changePercent)}` : '–');
    c.widthWeight = 25;
    c.rightAligned();
    c.titleFont = f.bodyBold;
    c.titleColor = !q ? pal.sub : q.changePercent > 0 ? pal.green : q.changePercent < 0 ? pal.red : pal.sub;
    if (res.stale.includes(w.symbol)) n.subtitleColor = pal.red;
    table.addRow(r);

    const news = res.news[w.symbol] || [];
    for (const it of news) {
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
  if (!cfg.watchlist.length) {
    const r = new UITableRow();
    r.addText('Watchlist ist leer', 'Aktien fügst du in der Web-App unter Einstellungen hinzu und überträgst sie mit „setup“.');
    table.addRow(r);
  }
}

await render(false);
if (config.runsInApp || config.runsFromShortcut) await table.present(false);
Script.complete();
