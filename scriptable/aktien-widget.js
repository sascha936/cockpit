// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: green; icon-glyph: chart-line;
/* global importModule, ListWidget, Script, config, args, Font */
// ---------------------------------------------------------------
// Cockpit – Aktien (Widget)
// Kurs, Veränderung und Top-Schlagzeile der wichtigen Aktien.
// Widget-Parameter "alle" zeigt die ganze Watchlist.
// Tippen öffnet das Skript „aktien“.
// Kurse können verzögert sein. Keine Anlageberatung.
// ---------------------------------------------------------------
const lib = importModule('lib');

const now = new Date();
const { config: cfg } = await lib.loadConfig();
const pal = lib.palette(cfg);
const f = lib.fonts();
const param = String(args.widgetParameter || '').trim().toLowerCase();
const family = config.runsInWidget || config.runsInAccessoryWidget ? lib.familyOf(config) : 'large';

let list = param === 'alle' ? cfg.watchlist : cfg.watchlist.filter((w) => w.important);
if (!list.length) list = cfg.watchlist;
const maxRows = { small: 2, medium: 3, large: 6, extraLarge: 8, accessoryRectangular: 3, accessoryInline: 2, accessoryCircular: 1 }[family] || 3;
list = list.slice(0, maxRows);
const withNews = !family.startsWith('accessory') && family !== 'small';

let res;
try {
  res = await lib.loadMarketCached(cfg, { now, withNews, onlySymbols: list.map((w) => w.symbol) });
} catch (e) {
  res = { quotes: {}, news: {}, stale: [], messages: [lib.friendlyError(e)], noKey: false };
}

const alerts = lib.checkThresholds(list, res.quotes, cfg, true);
const isAlert = (sym) => alerts.some((a) => a.symbol === sym);
const pct = (q) => (q ? lib.formatPercent(q.changePercent) : '–');
const colorFor = (q) => (!q || Math.abs(q.changePercent) < 0.005 ? pal.sub : q.changePercent > 0 ? pal.green : pal.red);
const emptyText = !cfg.watchlist.length ? 'Watchlist ist leer' : res.noKey ? 'API-Key fehlt (Skript „setup“)' : null;

function build() {
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);
  w.url = 'scriptable:///run/' + encodeURIComponent('aktien');

  if (family === 'accessoryInline') {
    w.addText(emptyText || list.map((x) => `${x.symbol} ${pct(res.quotes[x.symbol])}`).join('  '));
    return w;
  }
  if (family === 'accessoryCircular') {
    const x = list[0];
    const q = x && res.quotes[x.symbol];
    w.addSpacer();
    const s = w.addText(x ? x.symbol : '–');
    s.font = Font.boldSystemFont(11);
    s.centerAlignText();
    const p = w.addText(q ? lib.formatNumber(q.changePercent, 1) + '%' : '–');
    p.font = Font.systemFont(11);
    p.centerAlignText();
    w.addSpacer();
    return w;
  }
  if (family === 'accessoryRectangular') {
    if (emptyText) w.addText(emptyText).font = Font.systemFont(12);
    else
      for (const x of list) {
        const q = res.quotes[x.symbol];
        const t = w.addText(`${x.symbol}  ${q ? lib.formatNumber(q.price, 2) : '–'}  ${pct(q)}`);
        t.font = Font.systemFont(12);
        t.lineLimit = 1;
      }
    return w;
  }

  w.setPadding(14, 14, 12, 14);
  const h = w.addStack();
  h.centerAlignContent();
  const title = h.addText('Aktien');
  title.font = f.title;
  title.textColor = pal.text;
  h.addSpacer();
  const info = h.addText((res.stale.length ? 'gespeichert · ' : '') + lib.formatTime(now));
  info.font = f.tiny;
  info.textColor = pal.sub;
  w.addSpacer(8);

  if (emptyText) {
    const t = w.addText(emptyText);
    t.font = f.small;
    t.textColor = pal.sub;
  }
  for (const x of emptyText ? [] : list) {
    const q = res.quotes[x.symbol];
    const row = w.addStack();
    row.centerAlignContent();
    if (isAlert(x.symbol)) {
      lib.addSymbol(row, 'circle.fill', 6, colorFor(q));
      row.addSpacer(4);
    }
    const name = row.addText(family === 'small' ? x.symbol : x.name);
    name.font = f.bodyBold;
    name.textColor = pal.text;
    name.lineLimit = 1;
    row.addSpacer();
    if (family !== 'small' && q) {
      const p = row.addText(lib.formatPrice(q.price, q.currency || lib.guessCurrency(x)) + '  ');
      p.font = f.body;
      p.textColor = pal.text;
    }
    const c = row.addText(pct(q));
    c.font = f.bodyBold;
    c.textColor = colorFor(q);
    if (family === 'small' && q) {
      const p = w.addText(lib.formatPrice(q.price, q.currency || lib.guessCurrency(x)));
      p.font = f.small;
      p.textColor = pal.sub;
    }
    const n = withNews && res.news[x.symbol] && res.news[x.symbol][0];
    if (n) {
      const t = w.addText(n.headline);
      t.font = f.small;
      t.textColor = pal.sub;
      t.lineLimit = family === 'medium' ? 1 : 2;
    }
    w.addSpacer(family === 'small' ? 4 : 6);
  }
  w.addSpacer();
  if (res.messages.length && family !== 'small') {
    const m = w.addText(res.messages[0]);
    m.font = f.tiny;
    m.textColor = pal.sub;
    m.lineLimit = 1;
  }
  lib.addDisclaimer(w, pal);
  return w;
}

const widget = build();
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
