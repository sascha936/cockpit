// Variables used by Scriptable.
// These must be at the top of the file. Do not edit.
// icon-color: green; icon-glyph: chart-line;
/* global importModule, ListWidget, Script, config, args, Font */
// ---------------------------------------------------------------
// iPhone-Cockpit – Aktien-Widget
// Zeigt Kurs, %-Änderung und die Top-Schlagzeile deiner WICHTIGEN Aktien.
// Widget-Parameter: "alle" = ganze Watchlist statt nur wichtige.
// Tippen öffnet das Skript „aktien“ (Liste + News).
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
  res = { quotes: {}, news: {}, stale: [], messages: [lib.friendlyError(e)], demo: false };
}

const alerts = lib.checkThresholds(list, res.quotes, cfg, true);
const isAlert = (sym) => alerts.some((a) => a.symbol === sym);
const pct = (q) => (q ? lib.formatPercent(q.changePercent) : '–');
const colorFor = (q) => (!q ? pal.sub : q.changePercent > 0 ? pal.green : q.changePercent < 0 ? pal.red : pal.sub);

function build() {
  const w = new ListWidget();
  w.backgroundColor = pal.bg;
  w.refreshAfterDate = new Date(now.getTime() + cfg.general.refreshMinutes * 60000);
  w.url = 'scriptable:///run/' + encodeURIComponent('aktien');

  if (family === 'accessoryInline') {
    w.addText(list.map((x) => `${x.symbol} ${res.quotes[x.symbol] ? lib.trendArrow(res.quotes[x.symbol].changePercent) + lib.formatNumber(Math.abs(res.quotes[x.symbol].changePercent), 1) + '%' : '–'}`).join(' · '));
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
    for (const x of list) {
      const q = res.quotes[x.symbol];
      const t = w.addText(`${isAlert(x.symbol) ? '⚠︎' : ''}${x.symbol} ${q ? lib.formatNumber(q.price, 2) : '–'} ${pct(q)}`);
      t.font = Font.systemFont(12);
      t.lineLimit = 1;
    }
    return w;
  }

  w.setPadding(12, 12, 10, 12);
  const h = w.addStack();
  h.centerAlignContent();
  const title = h.addText(family === 'small' ? 'Aktien' : 'Wichtige Aktien');
  title.font = f.title;
  title.textColor = pal.accent;
  h.addSpacer();
  const info = h.addText((res.demo ? 'Demo · ' : '') + (res.stale.length ? 'gespeichert · ' : '') + lib.formatTime(now));
  info.font = f.tiny;
  info.textColor = pal.sub;
  w.addSpacer(6);

  for (const x of list) {
    const q = res.quotes[x.symbol];
    const row = w.addStack();
    row.centerAlignContent();
    if (isAlert(x.symbol)) {
      row.backgroundColor = pal.redBg;
      row.cornerRadius = 6;
      row.setPadding(2, 4, 2, 4);
    }
    const name = row.addText(family === 'small' ? x.symbol : `${x.symbol}  ${x.name}`);
    name.font = f.bodyBold;
    name.textColor = pal.text;
    name.lineLimit = 1;
    row.addSpacer();
    if (family !== 'small') {
      const p = row.addText(q ? lib.formatPrice(q.price, q.currency || lib.guessCurrency(x)) + '  ' : '');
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
      const t = w.addText(`${n.headline}`);
      t.font = f.small;
      t.textColor = pal.sub;
      t.lineLimit = family === 'medium' ? 1 : 2;
    }
    w.addSpacer(family === 'small' ? 4 : 5);
  }
  w.addSpacer();
  if (res.messages.length && family !== 'small') {
    const m = w.addText(res.messages[0]);
    m.font = f.tiny;
    m.textColor = pal.red;
    m.lineLimit = 1;
  }
  lib.addDisclaimer(w, pal);
  return w;
}

const widget = build();
if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(widget);
else await widget.presentLarge();
Script.complete();
