import { useState } from 'react';
import {
  configToText,
  DEFAULT_KEYWORDS,
  formatOffset,
  parseConfigText,
  slugId,
  toScriptableConfig,
  type CockpitConfig,
  type ProviderName,
  type Rule,
  type SearchResult,
  type Theme,
} from '../../../shared/src/index';
import { Section, useToast } from '../components/ui';
import { addIcsLink, refreshGoogle } from '../lib/calendarActions';
import { copyText, downloadFile, readFileText } from '../lib/clipboard';
import { disconnectGoogle, hasValidToken, listCalendars, type GoogleCalendarInfo } from '../lib/google';
import { currentProvider } from '../lib/market';
import { isStandalone, notificationsSupported, requestNotifyPermission } from '../lib/notify';
import { getState, resetAll, setState, updateConfig, updateLocal, updateSecrets, useAppState } from '../lib/store';

const SCRIPTS: [string, string][] = [
  ['lib', 'gemeinsame Bibliothek (Pflicht)'],
  ['setup', 'Einrichtung, Key'],
  ['termine-widget', 'Termine-Widget'],
  ['aufgaben', 'Aufgaben & Erinnerungen'],
  ['aktien-widget', 'Aktien-Widget'],
  ['aktien', 'Aktien-Liste mit News'],
  ['export-termine', 'Termine → Web-App'],
];

const OFFSET_CHOICES = [10080, 4320, 2880, 1440, 720, 180, 60, 30];

function Num({ label, value, onChange, min, max, step = 1, hint }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number; hint?: string }) {
  const id = slugId(label);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value.replace(',', '.'));
          if (Number.isFinite(n)) onChange(n);
        }}
      />
      {hint && <div className="field-hint">{hint}</div>}
    </>
  );
}

// ---------------- Watchlist ----------------

function WatchlistEditor() {
  const s = useAppState();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const wl = s.config.watchlist;
  const set = (fn: (c: CockpitConfig) => CockpitConfig) => updateConfig(fn);

  const search = async () => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      const r = await currentProvider().search(q.trim());
      setResults(r.slice(0, 12));
    } catch (e) {
      toast((e as Error).message || 'Suche fehlgeschlagen');
    } finally {
      setBusy(false);
    }
  };
  const add = (symbol: string, name: string) => {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    if (wl.some((w) => w.symbol === sym)) return toast(`${sym} ist schon in der Watchlist`);
    set((c) => ({ ...c, watchlist: [...c.watchlist, { symbol: sym, name: name || sym, important: false }] }));
    toast(`✅ ${sym} hinzugefügt`);
  };

  return (
    <>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, Ticker oder ISIN" aria-label="Aktie suchen" style={{ flex: 1 }} />
        <button className="primary" type="submit" disabled={busy}>
          {busy ? '…' : 'Suchen'}
        </button>
      </form>
      {currentProvider().name === 'mock' && <div className="field-hint">Demo-Suche kennt nur wenige Beispielaktien. Mit API-Key wird echt gesucht. Du kannst ein Kürzel auch direkt hinzufügen.</div>}
      {results && (
        <div className="card" style={{ padding: 8 }}>
          {results.length === 0 && (
            <div className="row">
              <span className="grow">Nichts gefunden.</span>
              <button className="small" onClick={() => add(q, q)}>„{q.toUpperCase()}“ trotzdem hinzufügen</button>
            </div>
          )}
          {results.map((r) => (
            <div key={r.symbol} className="spread" style={{ padding: '6px 4px' }}>
              <span className="grow">
                <b>{r.symbol}</b> <span className="sub small">{r.description}</span>
              </span>
              <button className="small" onClick={() => add(r.symbol, titleCase(r.description))}>+</button>
            </div>
          ))}
          <button className="small" onClick={() => setResults(null)}>Schließen</button>
        </div>
      )}

      {wl.map((w, i) => (
        <div key={w.symbol} className="card">
          <div className="spread">
            <b style={{ fontSize: 20 }}>{w.symbol}</b>
            <div className="row">
              <button className="small" disabled={i === 0} aria-label="nach oben" onClick={() => set((c) => ({ ...c, watchlist: move(c.watchlist, i, -1) }))}>↑</button>
              <button className="small" disabled={i === wl.length - 1} aria-label="nach unten" onClick={() => set((c) => ({ ...c, watchlist: move(c.watchlist, i, 1) }))}>↓</button>
              <button className="small danger" aria-label={`${w.symbol} entfernen`} onClick={() => set((c) => ({ ...c, watchlist: c.watchlist.filter((x) => x.symbol !== w.symbol) }))}>🗑</button>
            </div>
          </div>
          <label className="inline">
            <input type="checkbox" checked={w.important} onChange={(e) => set((c) => ({ ...c, watchlist: c.watchlist.map((x) => (x.symbol === w.symbol ? { ...x, important: e.target.checked } : x)) }))} />
            ★ Wichtig (Schlagzeilen + Bewegungs-Hinweis)
          </label>
          <label htmlFor={`n-${w.symbol}`}>Name</label>
          <input id={`n-${w.symbol}`} value={w.name} onChange={(e) => set((c) => ({ ...c, watchlist: c.watchlist.map((x) => (x.symbol === w.symbol ? { ...x, name: e.target.value } : x)) }))} />
          <div className="row">
            <div className="grow">
              <label htmlFor={`th-${w.symbol}`}>Schwelle %</label>
              <input
                id={`th-${w.symbol}`}
                inputMode="decimal"
                placeholder={`Standard ${s.config.stocks.defaultThresholdPercent}`}
                value={w.thresholdPercent ?? ''}
                onChange={(e) => {
                  const v = e.target.value.replace(',', '.');
                  set((c) => ({ ...c, watchlist: c.watchlist.map((x) => (x.symbol === w.symbol ? { ...x, thresholdPercent: v === '' ? undefined : Number(v) || x.thresholdPercent } : x)) }));
                }}
              />
            </div>
            <div className="grow">
              <label htmlFor={`tv-${w.symbol}`}>TradingView-Symbol</label>
              <input id={`tv-${w.symbol}`} placeholder="z. B. NASDAQ:AAPL" value={w.tvSymbol ?? ''} onChange={(e) => set((c) => ({ ...c, watchlist: c.watchlist.map((x) => (x.symbol === w.symbol ? { ...x, tvSymbol: e.target.value || undefined } : x)) }))} />
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

function move<T>(arr: T[], i: number, d: number): T[] {
  const a = [...arr];
  const j = i + d;
  if (j < 0 || j >= a.length) return a;
  [a[i], a[j]] = [a[j], a[i]];
  return a;
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase());
}

// ---------------- Schlüsselwörter & Regeln ----------------

function KeywordsEditor() {
  const s = useAppState();
  const [v, setV] = useState('');
  const kws = s.config.keywords;
  const add = () => {
    const t = v.trim();
    if (t && !kws.includes(t)) updateConfig((c) => ({ ...c, keywords: [...c.keywords, t] }));
    setV('');
  };
  return (
    <>
      <p className="sub small">Kommt eines dieser Wörter im Titel, Ort oder in der Notiz eines Termins vor, erscheint er unter „Noch zu erledigen“.</p>
      <div className="chips">
        {kws.map((k) => (
          <span key={k} className="chip">
            {k}
            <button aria-label={`${k} entfernen`} onClick={() => updateConfig((c) => ({ ...c, keywords: c.keywords.filter((x) => x !== k) }))}>×</button>
          </span>
        ))}
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <input style={{ flex: 1 }} value={v} onChange={(e) => setV(e.target.value)} placeholder="Neues Schlüsselwort" aria-label="Neues Schlüsselwort" />
        <button type="submit" className="primary">+</button>
      </form>
      <Num label="Frist ohne Datum im Text: Stunden vor Terminbeginn" value={s.config.general.keywordLeadHours} min={0} max={720} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, keywordLeadHours: n } }))} />
      <button className="small" style={{ marginTop: 10 }} onClick={() => updateConfig((c) => ({ ...c, keywords: [...DEFAULT_KEYWORDS] }))}>Standardwörter wiederherstellen</button>
    </>
  );
}

function RulesEditor() {
  const s = useAppState();
  const setRule = (id: string, patch: Partial<Rule>) => updateConfig((c) => ({ ...c, rules: c.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  return (
    <>
      <p className="sub small">Beispiel: Termine mit „Fußball“ brauchen eine Anmeldung 2 Tage vorher.</p>
      {s.config.rules.map((r) => (
        <div key={r.id} className="card">
          <div className="spread">
            <label className="inline" style={{ margin: 0 }}>
              <input type="checkbox" checked={r.enabled} onChange={(e) => setRule(r.id, { enabled: e.target.checked })} /> aktiv
            </label>
            <button className="small danger" onClick={() => updateConfig((c) => ({ ...c, rules: c.rules.filter((x) => x.id !== r.id) }))}>Löschen</button>
          </div>
          <label htmlFor={`rn-${r.id}`}>Name</label>
          <input id={`rn-${r.id}`} value={r.name} onChange={(e) => setRule(r.id, { name: e.target.value })} />
          <label htmlFor={`rc-${r.id}`}>Wenn der Termin eines dieser Wörter enthält (mit Komma trennen)</label>
          <input id={`rc-${r.id}`} defaultValue={r.contains.join(', ')} onBlur={(e) => { const list = e.target.value.split(',').map((x) => x.trim()).filter(Boolean); if (list.length) setRule(r.id, { contains: list }); }} />
          <label htmlFor={`rm-${r.id}`}>Suchen in</label>
          <select id={`rm-${r.id}`} value={r.matchIn} onChange={(e) => setRule(r.id, { matchIn: e.target.value as Rule['matchIn'] })}>
            <option value="titel">Titel</option>
            <option value="titel+notizen">Titel, Ort und Notizen</option>
          </select>
          <label htmlFor={`ra-${r.id}`}>Dann zu tun</label>
          <input id={`ra-${r.id}`} value={r.action} onChange={(e) => setRule(r.id, { action: e.target.value })} />
          <div className="row">
            <div className="grow"><Num label="Tage vorher" value={r.daysBefore} min={0} max={365} onChange={(n) => setRule(r.id, { daysBefore: n })} /></div>
            <div className="grow"><Num label="+ Stunden vorher" value={r.hoursBefore} min={0} max={552} onChange={(n) => setRule(r.id, { hoursBefore: n })} /></div>
          </div>
          <label htmlFor={`rt-${r.id}`}>Feste Uhrzeit am Fristtag (optional)</label>
          <input id={`rt-${r.id}`} type="time" value={r.atTime ?? ''} onChange={(e) => setRule(r.id, { atTime: e.target.value || undefined })} />
        </div>
      ))}
      <button
        className="primary"
        onClick={() =>
          updateConfig((c) => ({
            ...c,
            rules: [...c.rules, { id: `regel-${Date.now().toString(36)}`, name: 'Neue Regel', contains: ['Stichwort'], matchIn: 'titel', action: 'Zusagen oder absagen', daysBefore: 1, hoursBefore: 0, enabled: true }],
          }))
        }
      >
        + Regel hinzufügen
      </button>
    </>
  );
}

// ---------------- Kalender ----------------

function CalendarSettings() {
  const s = useAppState();
  const toast = useToast();
  const [icsUrl, setIcsUrl] = useState('');
  const [icsName, setIcsName] = useState('');
  const [gcals, setGcals] = useState<GoogleCalendarInfo[] | null>(null);
  const [incl, setIncl] = useState(s.config.calendars.include.join(', '));

  return (
    <>
      <Num label="Termine für so viele Tage anzeigen" value={s.config.general.daysAhead} min={1} max={90} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, daysAhead: n } }))} />
      <label className="inline">
        <input type="checkbox" checked={s.local.showDemoEvents} onChange={(e) => updateLocal((l) => ({ ...l, showDemoEvents: e.target.checked }))} />
        Demo-Termine zeigen, solange keine echten da sind
      </label>

      <h3>a) iPhone-Kalender über Scriptable (empfohlen)</h3>
      <p className="small">In Scriptable „export-termine“ starten, dann hier unter <b>Termine → Aus Scriptable einfügen</b>. Zuletzt: {s.local.scriptableImportedAt ? new Date(s.local.scriptableImportedAt).toLocaleString('de-DE') : 'noch nie'} ({s.local.scriptableEvents.length} Termine).</p>
      <label htmlFor="incl">Nur diese Kalender in Scriptable (Namen, mit Komma; leer = alle)</label>
      <input id="incl" value={incl} onChange={(e) => setIncl(e.target.value)} onBlur={() => updateConfig((c) => ({ ...c, calendars: { include: incl.split(',').map((x) => x.trim()).filter(Boolean) } }))} placeholder="z. B. Privat, Verein" />
      {s.local.scriptableEvents.length > 0 && (
        <button className="small danger" style={{ marginTop: 8 }} onClick={() => updateLocal((l) => ({ ...l, scriptableEvents: [], scriptableImportedAt: undefined }))}>Scriptable-Termine entfernen</button>
      )}

      <h3>b) Google Kalender</h3>
      <p className="small">Kostenlos, braucht einmalig eine eigene „Client-ID“ (Anleitung in TODO_FUER_MICH.md). Die Anmeldung gilt ca. 1 Stunde; die geladenen Termine bleiben gespeichert.</p>
      <label htmlFor="gcid">Google-Client-ID</label>
      <input id="gcid" value={s.secrets.googleClientId} onChange={(e) => updateSecrets({ googleClientId: e.target.value.trim() })} placeholder="…apps.googleusercontent.com" autoComplete="off" />
      <div className="row" style={{ marginTop: 8 }}>
        <button
          className="primary"
          disabled={!s.secrets.googleClientId}
          onClick={async () => {
            try {
              toast(`✅ ${await refreshGoogle(true)} Google-Termine geladen`);
              setGcals(await listCalendars());
            } catch (e) {
              toast((e as Error).message);
            }
          }}
        >
          {hasValidToken() ? 'Google aktualisieren' : 'Mit Google verbinden'}
        </button>
        {(hasValidToken() || s.local.googleEvents.length > 0) && (
          <button className="danger" onClick={() => { disconnectGoogle(); updateLocal((l) => ({ ...l, googleEvents: [], googleImportedAt: undefined })); setGcals(null); toast('Google getrennt'); }}>Trennen</button>
        )}
      </div>
      {gcals && (
        <div className="card">
          <b>Welche Google-Kalender?</b>
          {gcals.map((c) => (
            <label key={c.id} className="inline">
              <input
                type="checkbox"
                checked={s.local.googleCalendarIds.includes(c.primary ? 'primary' : c.id) || s.local.googleCalendarIds.includes(c.id)}
                onChange={(e) => {
                  const id = c.primary ? 'primary' : c.id;
                  updateLocal((l) => ({ ...l, googleCalendarIds: e.target.checked ? [...new Set([...l.googleCalendarIds, id])] : l.googleCalendarIds.filter((x) => x !== id && x !== c.id) }));
                }}
              />
              {c.summary}
            </label>
          ))}
        </div>
      )}

      <h3>c) ICS-Link oder -Datei</h3>
      <p className="small">Links von Google und iCloud lassen sich im Browser meist <b>nicht</b> laden (der Server blockiert Webseiten – „CORS“). Dann die .ics-Datei herunterladen und unter Termine importieren.</p>
      <label htmlFor="icsurl">ICS-Link (https:// oder webcal://)</label>
      <input id="icsurl" value={icsUrl} onChange={(e) => setIcsUrl(e.target.value)} placeholder="webcal://…" inputMode="url" />
      <label htmlFor="icsname">Name</label>
      <input id="icsname" value={icsName} onChange={(e) => setIcsName(e.target.value)} placeholder="z. B. Verein" />
      <button
        style={{ marginTop: 8 }}
        disabled={!icsUrl.trim()}
        onClick={async () => {
          try {
            const n = await addIcsLink(icsUrl, icsName || 'Kalender-Link');
            toast(`✅ ${n} Termine geladen`);
            setIcsUrl('');
            setIcsName('');
          } catch (e) {
            toast((e as Error).message);
          }
        }}
      >
        Link hinzufügen
      </button>
      {s.local.icsSources.map((src) => (
        <div key={src.id} className="card spread small">
          <span className="grow">
            <b>{src.name}</b> ({src.kind === 'link' ? 'Link' : 'Datei'}, {new Date(src.importedAt).toLocaleDateString('de-DE')})
            {src.error && <div className="red-text">{src.error}</div>}
          </span>
          <button className="small danger" onClick={() => updateLocal((l) => ({ ...l, icsSources: l.icsSources.filter((x) => x.id !== src.id) }))}>🗑</button>
        </div>
      ))}
    </>
  );
}

// ---------------- Erinnerungen ----------------

function ReminderSettings() {
  const s = useAppState();
  const toast = useToast();
  const offs = s.config.reminders.offsetsMinutes;
  return (
    <>
      <p className="small">Diese Zeiten nutzt Scriptable („aufgaben“) für lokale Erinnerungen vor jeder Frist.</p>
      {OFFSET_CHOICES.map((o) => (
        <label key={o} className="inline">
          <input
            type="checkbox"
            checked={offs.includes(o)}
            onChange={(e) => updateConfig((c) => ({ ...c, reminders: { ...c.reminders, offsetsMinutes: e.target.checked ? [...c.reminders.offsetsMinutes, o] : c.reminders.offsetsMinutes.filter((x) => x !== o) } }))}
          />
          {formatOffset(o)}
        </label>
      ))}
      <label htmlFor="daily">Uhrzeit der täglichen Prüfung (Kurzbefehle-Automation)</label>
      <input id="daily" type="time" value={s.config.reminders.dailyTime} onChange={(e) => e.target.value && updateConfig((c) => ({ ...c, reminders: { ...c.reminders, dailyTime: e.target.value } }))} />

      <h3>Hinweis beim Öffnen der Web-App</h3>
      <label className="inline">
        <input
          type="checkbox"
          checked={s.local.notifyOnOpen}
          onChange={async (e) => {
            if (e.target.checked) {
              const p = await requestNotifyPermission();
              if (p !== 'granted') {
                toast(p === 'unsupported' ? 'Benachrichtigungen gehen nur, wenn die App zum Home-Bildschirm hinzugefügt wurde (iOS 16.4+).' : 'Benachrichtigungen wurden nicht erlaubt.');
                return;
              }
            }
            updateLocal((l) => ({ ...l, notifyOnOpen: e.target.checked }));
          }}
        />
        Mitteilung zeigen, wenn beim Öffnen etwas dringend ist
      </label>
      <p className="field-hint">
        Ehrliche Grenze: Eine Web-App kann auf dem iPhone ohne eigenen Push-Server keine Mitteilungen zu einer späteren Uhrzeit senden. Zuverlässige
        Erinnerungen kommen deshalb aus Scriptable. {!notificationsSupported() && 'Dieses Gerät/dieser Modus unterstützt Web-Mitteilungen nicht.'}
        {notificationsSupported() && !isStandalone() && ' Auf dem iPhone funktionieren Web-Mitteilungen nur in der zum Home-Bildschirm hinzugefügten App.'}
      </p>
    </>
  );
}

// ---------------- Aktien-Daten ----------------

function StockSettings() {
  const s = useAppState();
  const toast = useToast();
  const [show, setShow] = useState(false);
  const st = s.config.stocks;
  const setSt = (patch: Partial<CockpitConfig['stocks']>) => updateConfig((c) => ({ ...c, stocks: { ...c.stocks, ...patch } }));
  return (
    <>
      <label htmlFor="prov">Datenquelle</label>
      <select id="prov" value={st.provider} onChange={(e) => setSt({ provider: e.target.value as ProviderName })}>
        <option value="mock">Demo-Daten (ohne Key)</option>
        <option value="finnhub">Finnhub (kostenlos, 60 Abrufe/Min., empfohlen)</option>
        <option value="alphavantage">Alpha Vantage (kostenlos, nur ca. 25 Abrufe/Tag)</option>
      </select>
      {st.provider !== 'mock' && (
        <>
          <label htmlFor="key">API-Key (wird nur auf diesem Gerät gespeichert)</label>
          <div className="row">
            <input id="key" style={{ flex: 1 }} type={show ? 'text' : 'password'} value={s.secrets.apiKey} onChange={(e) => updateSecrets({ apiKey: e.target.value.trim() })} autoComplete="off" spellCheck={false} />
            <button className="small" onClick={() => setShow(!show)}>{show ? 'Verbergen' : 'Zeigen'}</button>
          </div>
          {!s.secrets.apiKey && <div className="field-hint">Ohne Key werden Demo-Daten gezeigt. So bekommst du einen kostenlosen Key: siehe TODO_FUER_MICH.md.</div>}
          <button
            style={{ marginTop: 8 }}
            disabled={!s.secrets.apiKey}
            onClick={async () => {
              try {
                const q = await currentProvider().quote(s.config.watchlist[0]?.symbol ?? 'AAPL');
                toast(`✅ Verbindung ok: ${q.symbol} ${q.price}`);
                setState({ marketCache: null });
              } catch (e) {
                toast(`❌ ${(e as Error).message}`);
              }
            }}
          >
            Verbindung testen
          </button>
        </>
      )}
      <Num label="Aktualisieren alle … Minuten" value={s.config.general.refreshMinutes} min={5} max={1440} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, refreshMinutes: n } }))} hint="Gilt für Web-App und Widgets. iOS entscheidet bei Widgets selbst, wann wirklich aktualisiert wird." />
      <Num label="Schlagzeilen pro wichtiger Aktie (1–5)" value={st.newsPerStock} min={1} max={5} onChange={(n) => setSt({ newsPerStock: n })} />
      <Num label="News der letzten … Tage" value={st.newsDays} min={1} max={30} onChange={(n) => setSt({ newsDays: n })} />
      <Num label="Standard-Schwelle für Bewegungs-Hinweis (%)" value={st.defaultThresholdPercent} min={0.1} max={100} step={0.1} onChange={(n) => setSt({ defaultThresholdPercent: n })} />
      <Num label="Wechselkurs: 1 US-Dollar = … Euro (fürs Depot)" value={s.local.usdToEur} min={0.1} max={10} step={0.0001} onChange={(n) => updateLocal((l) => ({ ...l, usdToEur: n }))} hint="Bitte gelegentlich anpassen. Kostenlose Live-Wechselkurse sind in den freien API-Tarifen nicht enthalten." />
      <label className="inline">
        <input type="checkbox" checked={s.local.showTradingView} onChange={(e) => updateLocal((l) => ({ ...l, showTradingView: e.target.checked }))} />
        TradingView-Widgets anzeigen
      </label>
      <p className="field-hint">TradingView-Widgets werden von tradingview.com geladen (kein Login). Dabei sieht TradingView deine Watchlist-Symbole.</p>
    </>
  );
}

// ---------------- Scriptable & Sicherung ----------------

function ScriptableExport() {
  const s = useAppState();
  const toast = useToast();
  const [withTasks, setWithTasks] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const build = () =>
    configToText(
      toScriptableConfig(s.config, {
        includeTasks: withTasks ? s.local.manualTasks.filter((t) => !t.done).map((t) => ({ id: t.id, title: t.title, ...(t.deadline ? { deadline: t.deadline } : {}) })) : undefined,
      }),
    );
  return (
    <>
      <p className="small">Kopiert Watchlist, wichtige Aktien, Regeln, Schlüsselwörter und Erinnerungszeiten. <b>Keine Bestände, keine Keys.</b> Danach in Scriptable das Skript „setup“ starten → „Aus Zwischenablage übernehmen“.</p>
      <label className="inline">
        <input type="checkbox" checked={withTasks} onChange={(e) => setWithTasks(e.target.checked)} />
        Offene eigene Aufgaben mitkopieren (für Erinnerungen in Scriptable)
      </label>
      <button
        className="primary"
        style={{ width: '100%' }}
        onClick={async () => {
          const t = build();
          if (await copyText(t)) toast('✅ Kopiert – jetzt Scriptable → setup öffnen');
          else {
            setText(t);
            toast('Bitte den Text unten markieren und kopieren');
          }
        }}
      >
        📋 Für Scriptable kopieren
      </button>
      {text && <textarea readOnly value={text} onFocus={(e) => e.target.select()} style={{ marginTop: 8 }} />}
    </>
  );
}

function BackupSettings() {
  const s = useAppState();
  const toast = useToast();
  const [paste, setPaste] = useState('');
  const applyConfig = (t: string) => {
    try {
      const r = parseConfigText(t);
      updateConfig(() => r.config);
      toast(`✅ Konfiguration übernommen${r.warnings.length ? ` (${r.warnings.length} Hinweise)` : ''}`);
      setPaste('');
    } catch (e) {
      toast((e as Error).message);
    }
  };
  return (
    <>
      <p className="small">Die Konfiguration ist ohne persönliche Daten. Die Sicherung enthält zusätzlich Aufgaben, Bestände und Termine – aber nie Keys.</p>
      <div className="row">
        <button onClick={() => downloadFile('cockpit-config.json', configToText(s.config))}>⬇︎ Konfiguration</button>
        <button
          onClick={() => {
            const { secrets: _s, marketCache: _m, portfolioCache: _p, ...rest } = getState();
            downloadFile(`cockpit-sicherung-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ format: 'cockpit-sicherung', version: 1, ...rest }, null, 2));
          }}
        >
          ⬇︎ Vollständige Sicherung
        </button>
      </div>
      <label htmlFor="cfgfile">Konfiguration oder Sicherung laden</label>
      <input
        id="cfgfile"
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const t = await readFileText(f);
          try {
            const j = JSON.parse(t);
            if (j.format === 'cockpit-sicherung') {
              if (!confirm('Sicherung laden? Aktuelle Daten auf diesem Gerät werden ersetzt.')) return;
              updateConfig(() => j.config);
              updateLocal((l) => ({ ...l, ...j.local }));
              toast('✅ Sicherung geladen');
              return;
            }
          } catch {
            /* unten verständliche Meldung */
          }
          applyConfig(t);
        }}
      />
      <label htmlFor="cfgpaste">… oder Konfigurations-JSON einfügen</label>
      <textarea id="cfgpaste" value={paste} onChange={(e) => setPaste(e.target.value)} />
      <button disabled={!paste.trim()} onClick={() => applyConfig(paste)} style={{ marginTop: 8 }}>Übernehmen</button>

      <h3>Alles zurücksetzen</h3>
      <button
        className="danger"
        onClick={() => {
          if (confirm('Wirklich ALLE Daten dieser App auf diesem Gerät löschen (Einstellungen, Aufgaben, Bestände, Key)?')) {
            disconnectGoogle();
            resetAll();
            toast('Alles gelöscht');
          }
        }}
      >
        Alle Daten löschen
      </button>
    </>
  );
}

export function EinstellungenPage() {
  const s = useAppState();
  return (
    <>
      <h1>Einstellungen</h1>
      <Section title="🎨 Darstellung" open>
        <div className="row" role="radiogroup" aria-label="Farbschema">
          {(['auto', 'hell', 'dunkel'] as Theme[]).map((t) => (
            <button key={t} role="radio" aria-checked={s.config.general.theme === t} className={s.config.general.theme === t ? 'primary' : ''} onClick={() => updateConfig((c) => ({ ...c, general: { ...c.general, theme: t } }))}>
              {t === 'auto' ? 'Automatisch' : t === 'hell' ? 'Hell' : 'Dunkel'}
            </button>
          ))}
        </div>
      </Section>
      <Section title="📈 Watchlist & wichtige Aktien">
        <WatchlistEditor />
      </Section>
      <Section title="📅 Kalender">
        <CalendarSettings />
      </Section>
      <Section title="🔑 Schlüsselwörter">
        <KeywordsEditor />
      </Section>
      <Section title="📋 Regeln">
        <RulesEditor />
      </Section>
      <Section title="⏰ Erinnerungen">
        <ReminderSettings />
      </Section>
      <Section title="💹 Aktien-Daten & API-Key">
        <StockSettings />
      </Section>
      <Section title="📲 Für Scriptable kopieren">
        <ScriptableExport />
      </Section>
      <Section title="🧩 Scriptable-Skripte holen">
        <p className="small">
          Jede Datei öffnen → <b>Teilen</b> → <b>In Dateien sichern</b> → Ordner <b>iCloud Drive › Scriptable</b>, Dateiendung auf <b>.js</b> ändern.
          Oder: Text kopieren, in Scriptable mit „+“ ein neues Skript anlegen, einfügen und genau so benennen.
        </p>
        {SCRIPTS.map(([n, d]) => (
          <div key={n} className="spread" style={{ padding: '6px 0' }}>
            <span className="grow"><b>{n}</b> <span className="sub small">{d}</span></span>
            <a className="btn small" href={`./scriptable/${n}.txt`} target="_blank" rel="noopener">Öffnen</a>
          </div>
        ))}
      </Section>
      <Section title="💾 Export, Import & Zurücksetzen">
        <BackupSettings />
      </Section>
      <Section title="🔒 Datenschutz & Grenzen">
        <ul className="small">
          <li>Alle Daten (Termine, Aufgaben, Watchlist, Bestände, Key) liegen nur in diesem Browser auf diesem Gerät.</li>
          <li>An die Aktien-API gehen nur Ticker bzw. ISIN (für die Suche). TradingView-Widgets laden Daten direkt von TradingView.</li>
          <li>Kein Login bei Broker oder TradingView, keine Zugangsdaten.</li>
          <li>iOS erlaubt keine Overlays über anderen Apps – dafür gibt es die Scriptable-Widgets.</li>
          <li>Safari löscht Daten von Webseiten, die 7 Tage nicht genutzt wurden. Als App auf dem Home-Bildschirm gilt das nicht. Trotzdem gelegentlich „Vollständige Sicherung“ machen.</li>
          <li>Kurse können verzögert sein und sind keine Anlageberatung.</li>
        </ul>
        <p className="sub small">Version 1.0.0</p>
      </Section>
    </>
  );
}
