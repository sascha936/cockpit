import { useState, type ReactNode } from 'react';
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Database,
  FileCode,
  KeyRound,
  ListFilter,
  Shield,
  Smartphone,
  Tags,
  Trash2,
  TrendingUp,
  Plus,
} from 'lucide-react';
import {
  configToText,
  DEFAULT_KEYWORDS,
  formatOffset,
  parseConfigText,
  parseSymbolList,
  slugId,
  toScriptableConfig,
  type CockpitConfig,
  type ProviderName,
  type Rule,
  type SearchResult,
  type Theme,
} from '../../../shared/src/index';
import { Empty, PageHeader, Section, SwitchRow, useSnackbar } from '../components/ui';
import { addIcsLink, refreshGoogle } from '../lib/calendarActions';
import { copyText, downloadFile, readFileText } from '../lib/clipboard';
import { disconnectGoogle, hasValidToken, listCalendars, type GoogleCalendarInfo } from '../lib/google';
import { chartProvider, currentProvider } from '../lib/market';
import { isStandalone, notificationsSupported, requestNotifyPermission } from '../lib/notify';
import { ersetzeLernState, lernState } from '../lernen/store';
import { getState, resetAll, setState, updateConfig, updateLocal, updateSecrets, useAppState } from '../lib/store';

type Sub = 'watchlist' | 'kalender' | 'stichwoerter' | 'regeln' | 'erinnerungen' | 'daten' | 'scriptable' | 'sicherung' | 'info';

const PROVIDERS: { v: ProviderName; l: string; note: string }[] = [
  { v: 'finnhub', l: 'Finnhub', note: 'Kostenlos 60 Abrufe/Min. Kurse, Nachrichten, Kennzahlen. Kursverlauf nur im Bezahltarif.' },
  { v: 'twelvedata', l: 'Twelve Data', note: 'Kostenlos 800 Abrufe/Tag, 8/Min. Kurse und Kursverlauf, keine Nachrichten.' },
  { v: 'alphavantage', l: 'Alpha Vantage', note: 'Kostenlos ca. 25 Abrufe/Tag. Nur für sehr kleine Watchlists.' },
];

const SCRIPTS: [string, string][] = [
  ['lib', 'Gemeinsame Bibliothek (erforderlich)'],
  ['setup', 'Einrichtung und API-Key'],
  ['termine-widget', 'Widget Termine'],
  ['aufgaben', 'Aufgaben und Erinnerungen'],
  ['aktien-widget', 'Widget Aktien'],
  ['aktien', 'Aktienliste mit Nachrichten'],
  ['export-termine', 'Termine an die Web-App'],
];

const OFFSET_CHOICES = [10080, 4320, 2880, 1440, 720, 180, 60, 30];

// ---------- kleine Bausteine ----------

function NavRow({ icon, label, value, onClick }: { icon: ReactNode; label: string; value?: ReactNode; onClick: () => void }) {
  return (
    <button className="row inset" onClick={onClick}>
      <span className="row-icon" aria-hidden>
        {icon}
      </span>
      <span className="row-main row-title">{label}</span>
      {value !== undefined && <span className="row-value">{value}</span>}
      <ChevronRight size={18} className="row-chevron" aria-hidden />
    </button>
  );
}

function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function NumField({ label, value, onChange, min, max, step = 1, hint }: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; step?: number; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input
        id={slugId(label)}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={step}
        value={value}
        className="num"
        onChange={(e) => {
          const n = Number(e.target.value.replace(',', '.'));
          if (Number.isFinite(n) && e.target.value !== '') onChange(n);
        }}
      />
    </Field>
  );
}

function SubPage({ title, back, children }: { title: string; back: () => void; children: ReactNode }) {
  return (
    <>
      <button className="back" onClick={back}>
        <ChevronLeft size={24} strokeWidth={2} aria-hidden />
        Einstellungen
      </button>
      <PageHeader title={title} />
      {children}
    </>
  );
}

const setWatch = (symbol: string, patch: Partial<CockpitConfig['watchlist'][number]>) =>
  updateConfig((c) => ({ ...c, watchlist: c.watchlist.map((x) => (x.symbol === symbol ? { ...x, ...patch } : x)) }));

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

// ---------- Watchlist ----------

function WatchlistPage({ openData }: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<string | null>(null);
  const [sym, setSym] = useState('');
  const [symName, setSymName] = useState('');
  const [list, setList] = useState('');
  const wl = s.config.watchlist;
  const parsed = parseSymbolList(list);
  const addMany = () => {
    const known = new Set(wl.map((w) => w.symbol));
    const fresh = parsed.filter((p) => !known.has(p.symbol));
    if (fresh.length) updateConfig((c) => ({ ...c, watchlist: [...c.watchlist, ...fresh.map((p) => ({ symbol: p.symbol, name: p.name, important: false }))] }));
    const skipped = parsed.length - fresh.length;
    snack(`${fresh.length === 1 ? '1 Aktie' : `${fresh.length} Aktien`} hinzugefügt${skipped ? `, ${skipped} schon vorhanden` : ''}`);
    setList('');
  };
  const hasKey = !!s.secrets.apiKey;

  const add = (symbol: string, name: string): boolean => {
    const t = symbol.trim().toUpperCase().replace(/\s+/g, '');
    if (!t) return false;
    if (!/^[A-Z0-9.:\-]{1,15}$/.test(t)) {
      snack('Kürzel enthält ungültige Zeichen');
      return false;
    }
    if (wl.some((w) => w.symbol === t)) {
      snack(`${t} ist bereits in der Watchlist`);
      return false;
    }
    updateConfig((c) => ({ ...c, watchlist: [...c.watchlist, { symbol: t, name: name.trim() || t, important: false }] }));
    snack(`${t} hinzugefügt`);
    return true;
  };
  const search = async () => {
    const p = currentProvider();
    if (!q.trim() || !p) return;
    setBusy(true);
    setSearchError(null);
    try {
      setResults((await p.search(q.trim())).slice(0, 12));
    } catch (e) {
      setResults(null);
      setSearchError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Section title="Suchen" foot={hasKey ? 'Nach Name, Kürzel oder ISIN, z. B. „Apple“ oder „US0378331005“.' : undefined}>
        {hasKey ? (
          <>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                search();
              }}
            >
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, Kürzel oder ISIN" aria-label="Aktie suchen" enterKeyHint="search" style={{ flex: 1 }} />
              <button className="btn" type="submit" disabled={busy || !q.trim()}>
                {busy ? 'Sucht …' : 'Suchen'}
              </button>
            </form>
            {searchError && (
              <div className="row">
                <div className="row-main row-sub urgent" style={{ marginTop: 0 }}>
                  {searchError}
                </div>
                <button className="btn plain" onClick={search}>
                  Erneut
                </button>
              </div>
            )}
            {results && results.length === 0 && (
              <div className="row">
                <div className="row-main row-sub" style={{ marginTop: 0 }}>
                  Keine Treffer. Kürzel unten direkt eintragen.
                </div>
              </div>
            )}
            {results?.map((r) => (
              <button key={r.symbol} className="row" onClick={() => add(r.symbol, titleCase(r.description))}>
                <div className="row-main">
                  <div className="row-title strong">{r.symbol}</div>
                  <div className="row-sub ellipsis">{r.description}</div>
                </div>
                <Plus size={20} style={{ color: 'var(--accent)' }} aria-label="hinzufügen" />
              </button>
            ))}
          </>
        ) : (
          <Empty title="Suche braucht einen API-Key" text="Mit einem kostenlosen Finnhub-Key lassen sich Aktien nach Name oder ISIN finden. Ohne Key das Kürzel unten direkt eintragen.">
            <button className="btn" onClick={openData}>
              Key eintragen
            </button>
          </Empty>
        )}
      </Section>

      <Section title="Liste einfügen" foot="Eine Aktie pro Zeile oder mit Komma getrennt, z. B. „Nvidia (NVDA)“ oder nur „NVDA“.">
        <Field label="Liste">
          <textarea value={list} onChange={(e) => setList(e.target.value)} aria-label="Liste von Aktien" style={{ fontFamily: 'var(--font)', fontSize: 'var(--fs-body)', lineHeight: 'var(--lh-body)' }} />
        </Field>
        <div className="row">
          <span className="row-main row-sub" style={{ marginTop: 0 }}>
            {parsed.length ? `Erkannt: ${parsed.map((p) => p.symbol).join(', ')}` : list.trim() ? 'Keine Kürzel erkannt' : ''}
          </span>
          <button className="btn primary" disabled={!parsed.length} onClick={addMany}>
            {parsed.length > 1 ? `${parsed.length} hinzufügen` : 'Liste übernehmen'}
          </button>
        </div>
      </Section>

      <Section title="Kürzel direkt hinzufügen" foot="Börsenkürzel wie AAPL (Apple), MSFT (Microsoft), NVDA (NVIDIA), SAP (SAP).">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (add(sym, symName)) {
              setSym('');
              setSymName('');
            }
          }}
        >
          <Field label="Kürzel">
            <input value={sym} onChange={(e) => setSym(e.target.value.toUpperCase())} placeholder="AAPL" autoCapitalize="characters" autoCorrect="off" spellCheck={false} aria-label="Kürzel" />
          </Field>
          <Field label="Name (optional)">
            <input value={symName} onChange={(e) => setSymName(e.target.value)} placeholder="Apple" aria-label="Name" />
          </Field>
          <div className="row">
            <button className="btn primary" type="submit" disabled={!sym.trim()}>
              Hinzufügen
            </button>
          </div>
        </form>
      </Section>

      <Section title={`Watchlist · ${wl.length}`}>
        {wl.length === 0 && <Empty title="Noch keine Aktien" text="Hinzugefügte Aktien erscheinen hier." />}
        {wl.map((w, i) => (
          <div key={w.symbol}>
            <button className="row" onClick={() => setEdit(edit === w.symbol ? null : w.symbol)} aria-expanded={edit === w.symbol}>
              <div className="row-main">
                <div className="row-title strong">{w.name}</div>
                <div className="row-sub">
                  {w.symbol}
                  {w.important ? ' · wichtig' : ''}
                  {w.thresholdPercent ? ` · ±${String(w.thresholdPercent).replace('.', ',')} %` : ''}
                </div>
              </div>
              <ChevronRight size={18} className="row-chevron" style={{ transform: edit === w.symbol ? 'rotate(90deg)' : undefined, transition: 'transform var(--dur) var(--ease)' }} aria-hidden />
            </button>
            {edit === w.symbol && (
              <div style={{ background: 'var(--bg)' }}>
                <SwitchRow label="Wichtig" sub="Nachrichten und Hinweis bei starker Bewegung" checked={w.important} onChange={(v) => setWatch(w.symbol, { important: v })} />
                <Field label="Name">
                  <input value={w.name} onChange={(e) => setWatch(w.symbol, { name: e.target.value })} />
                </Field>
                <Field label="Schwelle in %" hint={`Leer = Standard (${String(s.config.stocks.defaultThresholdPercent).replace('.', ',')} %)`}>
                  <input
                    inputMode="decimal"
                    value={w.thresholdPercent ?? ''}
                    onChange={(e) => {
                      const v = e.target.value.replace(',', '.');
                      setWatch(w.symbol, { thresholdPercent: v === '' ? undefined : Number(v) || w.thresholdPercent });
                    }}
                  />
                </Field>
                <Field label="TradingView-Symbol" hint="Nur für TradingView-Widgets, z. B. NASDAQ:AAPL">
                  <input value={w.tvSymbol ?? ''} onChange={(e) => setWatch(w.symbol, { tvSymbol: e.target.value || undefined })} />
                </Field>
                <div className="row" style={{ gap: 'var(--s2)' }}>
                  <button className="btn" disabled={i === 0} onClick={() => updateConfig((c) => ({ ...c, watchlist: move(c.watchlist, i, -1) }))}>
                    Nach oben
                  </button>
                  <button className="btn" disabled={i === wl.length - 1} onClick={() => updateConfig((c) => ({ ...c, watchlist: move(c.watchlist, i, 1) }))}>
                    Nach unten
                  </button>
                  <span className="row-main" />
                  <button
                    className="btn plain destructive"
                    onClick={() => {
                      const removed = w;
                      updateConfig((c) => ({ ...c, watchlist: c.watchlist.filter((x) => x.symbol !== w.symbol) }));
                      snack(`${w.symbol} entfernt`, { action: { label: 'Rückgängig', onClick: () => updateConfig((c) => ({ ...c, watchlist: [...c.watchlist.slice(0, i), removed, ...c.watchlist.slice(i)] })) } });
                    }}
                  >
                    Entfernen
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </Section>
    </>
  );
}

// ---------- Kalender ----------

function KalenderPage(_p: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
  const [icsUrl, setIcsUrl] = useState('');
  const [icsName, setIcsName] = useState('');
  const [gcals, setGcals] = useState<GoogleCalendarInfo[] | null>(null);
  const [incl, setIncl] = useState(s.config.calendars.include.join(', '));
  const [busy, setBusy] = useState(false);

  return (
    <>
      <Section>
        <NumField label="Zeitraum in Tagen" value={s.config.general.daysAhead} min={1} max={90} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, daysAhead: n } }))} />
      </Section>

      <Section
        title="iPhone-Kalender über Scriptable"
        foot={`In Scriptable „export-termine“ ausführen, dann unter Termine „Einfügen“. Zuletzt: ${s.local.scriptableImportedAt ? new Date(s.local.scriptableImportedAt).toLocaleString('de-DE') : 'noch nie'}.`}
      >
        <Field label="Nur diese Kalender (leer = alle)">
          <input
            value={incl}
            placeholder="Privat, Verein"
            onChange={(e) => setIncl(e.target.value)}
            onBlur={() => updateConfig((c) => ({ ...c, calendars: { include: incl.split(',').map((x) => x.trim()).filter(Boolean) } }))}
          />
        </Field>
        {s.local.scriptableEvents.length > 0 && (
          <button className="row" onClick={() => updateLocal((l) => ({ ...l, scriptableEvents: [], scriptableImportedAt: undefined }))}>
            <span className="row-main row-title" style={{ color: 'var(--neg)' }}>
              Übernommene Termine entfernen ({s.local.scriptableEvents.length})
            </span>
          </button>
        )}
      </Section>

      <Section title="Google Kalender" foot="Benötigt eine eigene Client-ID (Anleitung in TODO_FUER_MICH.md). Die Anmeldung gilt etwa eine Stunde, geladene Termine bleiben gespeichert.">
        <Field label="Client-ID">
          <input value={s.secrets.googleClientId} onChange={(e) => updateSecrets({ googleClientId: e.target.value.trim() })} placeholder="….apps.googleusercontent.com" autoComplete="off" spellCheck={false} />
        </Field>
        <div className="row" style={{ gap: 'var(--s2)' }}>
          <button
            className="btn primary"
            disabled={!s.secrets.googleClientId || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const n = await refreshGoogle(true);
                snack(`${n} Termine geladen`);
                setGcals(await listCalendars());
              } catch (e) {
                snack((e as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {hasValidToken() ? 'Aktualisieren' : 'Verbinden'}
          </button>
          {(hasValidToken() || s.local.googleEvents.length > 0) && (
            <button
              className="btn plain destructive"
              onClick={() => {
                disconnectGoogle();
                updateLocal((l) => ({ ...l, googleEvents: [], googleImportedAt: undefined }));
                setGcals(null);
                snack('Google getrennt');
              }}
            >
              Trennen
            </button>
          )}
        </div>
        {gcals?.map((c) => {
          const id = c.primary ? 'primary' : c.id;
          return (
            <SwitchRow
              key={c.id}
              label={c.summary}
              checked={s.local.googleCalendarIds.includes(id) || s.local.googleCalendarIds.includes(c.id)}
              onChange={(v) => updateLocal((l) => ({ ...l, googleCalendarIds: v ? [...new Set([...l.googleCalendarIds, id])] : l.googleCalendarIds.filter((x) => x !== id && x !== c.id) }))}
            />
          );
        })}
      </Section>

      <Section title="ICS-Link" foot="Google- und iCloud-Links blockieren den Abruf aus dem Browser (CORS). In dem Fall die .ics-Datei unter Termine importieren.">
        <Field label="Adresse">
          <input value={icsUrl} onChange={(e) => setIcsUrl(e.target.value)} placeholder="webcal://…" inputMode="url" autoComplete="off" />
        </Field>
        <Field label="Name">
          <input value={icsName} onChange={(e) => setIcsName(e.target.value)} placeholder="Verein" />
        </Field>
        <div className="row">
          <button
            className="btn"
            disabled={!icsUrl.trim()}
            onClick={async () => {
              try {
                const n = await addIcsLink(icsUrl, icsName || 'Kalender-Link');
                snack(`${n} Termine geladen`);
                setIcsUrl('');
                setIcsName('');
              } catch (e) {
                snack((e as Error).message);
              }
            }}
          >
            Hinzufügen
          </button>
        </div>
      </Section>

      {s.local.icsSources.length > 0 && (
        <Section title="Kalender-Dateien und -Links">
          {s.local.icsSources.map((src) => (
            <div key={src.id} className="row">
              <div className="row-main">
                <div className="row-title">{src.name}</div>
                <div className={`row-sub${src.error ? ' urgent' : ''}`}>{src.error ?? `${src.kind === 'link' ? 'Link' : 'Datei'} · ${new Date(src.importedAt).toLocaleDateString('de-DE')}`}</div>
              </div>
              <button className="icon-btn muted" aria-label={`${src.name} entfernen`} onClick={() => updateLocal((l) => ({ ...l, icsSources: l.icsSources.filter((x) => x.id !== src.id) }))}>
                <Trash2 size={18} strokeWidth={1.75} />
              </button>
            </div>
          ))}
        </Section>
      )}
    </>
  );
}

// ---------- Schlüsselwörter ----------

function StichwoerterPage(_p: { openData: () => void }) {
  const s = useAppState();
  const [v, setV] = useState('');
  const kws = s.config.keywords;
  return (
    <>
      <Section foot="Kommt eines dieser Wörter in Titel, Ort oder Notiz eines Termins vor, erscheint er unter Aufgaben.">
        {kws.length ? (
          <div className="chips">
            {kws.map((k) => (
              <span key={k} className="chip">
                {k}
                <button aria-label={`${k} entfernen`} onClick={() => updateConfig((c) => ({ ...c, keywords: c.keywords.filter((x) => x !== k) }))}>
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </span>
            ))}
          </div>
        ) : (
          <Empty title="Keine Schlüsselwörter" />
        )}
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const t = v.trim();
            if (t && !kws.includes(t)) updateConfig((c) => ({ ...c, keywords: [...c.keywords, t] }));
            setV('');
          }}
        >
          <input style={{ flex: 1 }} value={v} onChange={(e) => setV(e.target.value)} placeholder="Neues Schlüsselwort" aria-label="Neues Schlüsselwort" />
          <button type="submit" className="btn" disabled={!v.trim()}>
            Hinzufügen
          </button>
        </form>
      </Section>
      <Section foot="Gilt, wenn im Termin kein Datum wie „bis 12.05.“ steht.">
        <NumField label="Frist: Stunden vor Terminbeginn" value={s.config.general.keywordLeadHours} min={0} max={720} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, keywordLeadHours: n } }))} />
      </Section>
      <div style={{ padding: 'var(--s2) var(--s1) 0' }}>
        <button className="btn plain" onClick={() => updateConfig((c) => ({ ...c, keywords: [...DEFAULT_KEYWORDS] }))}>
          Standardliste wiederherstellen
        </button>
      </div>
    </>
  );
}

// ---------- Regeln ----------

function RegelnPage(_p: { openData: () => void }) {
  const s = useAppState();
  const setRule = (id: string, patch: Partial<Rule>) => updateConfig((c) => ({ ...c, rules: c.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  return (
    <>
      {s.config.rules.length === 0 && (
        <Section foot="Eine Regel erzeugt eine Aufgabe mit Frist für jeden passenden Termin, z. B. „Termine mit Fußball: 2 Tage vorher anmelden“.">
          <Empty title="Keine Regeln" />
        </Section>
      )}
      {s.config.rules.map((r) => (
        <Section key={r.id} title={r.name || 'Regel'}>
          <SwitchRow label="Aktiv" checked={r.enabled} onChange={(v) => setRule(r.id, { enabled: v })} />
          <Field label="Name">
            <input value={r.name} onChange={(e) => setRule(r.id, { name: e.target.value })} />
          </Field>
          <Field label="Wenn der Termin eines dieser Wörter enthält" hint="Mit Komma trennen">
            <input
              defaultValue={r.contains.join(', ')}
              onBlur={(e) => {
                const list = e.target.value.split(',').map((x) => x.trim()).filter(Boolean);
                if (list.length) setRule(r.id, { contains: list });
              }}
            />
          </Field>
          <div className="row">
            <span className="row-main row-title">Suchen in</span>
            <select value={r.matchIn} onChange={(e) => setRule(r.id, { matchIn: e.target.value as Rule['matchIn'] })} aria-label="Suchen in">
              <option value="titel">Titel</option>
              <option value="titel+notizen">Titel, Ort, Notizen</option>
            </select>
          </div>
          <Field label="Aufgabe">
            <input value={r.action} onChange={(e) => setRule(r.id, { action: e.target.value })} />
          </Field>
          <NumField label="Tage vorher" value={r.daysBefore} min={0} max={365} onChange={(n) => setRule(r.id, { daysBefore: n })} />
          <NumField label="Zusätzlich Stunden vorher" value={r.hoursBefore} min={0} max={552} onChange={(n) => setRule(r.id, { hoursBefore: n })} />
          <Field label="Feste Uhrzeit am Fristtag (optional)">
            <input type="time" value={r.atTime ?? ''} onChange={(e) => setRule(r.id, { atTime: e.target.value || undefined })} />
          </Field>
          <button className="row" onClick={() => updateConfig((c) => ({ ...c, rules: c.rules.filter((x) => x.id !== r.id) }))}>
            <span className="row-main row-title" style={{ color: 'var(--neg)' }}>
              Regel löschen
            </span>
          </button>
        </Section>
      ))}
      <div style={{ marginTop: 'var(--s4)' }}>
        <button
          className="btn block"
          onClick={() =>
            updateConfig((c) => ({
              ...c,
              rules: [...c.rules, { id: `regel-${Date.now().toString(36)}`, name: 'Neue Regel', contains: ['Begriff'], matchIn: 'titel', action: 'Zu- oder absagen', daysBefore: 1, hoursBefore: 0, enabled: true }],
            }))
          }
        >
          <Plus size={18} strokeWidth={1.75} aria-hidden />
          Regel hinzufügen
        </button>
      </div>
    </>
  );
}

// ---------- Erinnerungen ----------

function ErinnerungenPage(_p: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
  const offs = s.config.reminders.offsetsMinutes;
  return (
    <>
      <Section title="Vor jeder Frist" foot="Diese Zeiten nutzt Scriptable („aufgaben“) für lokale Mitteilungen.">
        {OFFSET_CHOICES.map((o) => (
          <SwitchRow
            key={o}
            label={formatOffset(o)}
            checked={offs.includes(o)}
            onChange={(v) => updateConfig((c) => ({ ...c, reminders: { ...c.reminders, offsetsMinutes: v ? [...c.reminders.offsetsMinutes, o] : c.reminders.offsetsMinutes.filter((x) => x !== o) } }))}
          />
        ))}
      </Section>
      <Section foot="Uhrzeit der Kurzbefehle-Automation, die „aufgaben“ täglich ausführt.">
        <Field label="Tägliche Prüfung">
          <input type="time" value={s.config.reminders.dailyTime} onChange={(e) => e.target.value && updateConfig((c) => ({ ...c, reminders: { ...c.reminders, dailyTime: e.target.value } }))} />
        </Field>
      </Section>
      <Section
        title="Web-App"
        foot={
          'Eine Web-App kann ohne eigenen Push-Server keine Mitteilungen zu einem späteren Zeitpunkt senden. Diese Option zeigt nur beim Öffnen einen Hinweis.' +
          (notificationsSupported() && !isStandalone() ? ' Auf dem iPhone nur in der zum Home-Bildschirm hinzugefügten App.' : '')
        }
      >
        <SwitchRow
          label="Hinweis beim Öffnen"
          checked={s.local.notifyOnOpen}
          onChange={async (v) => {
            if (v) {
              const p = await requestNotifyPermission();
              if (p !== 'granted') {
                snack(p === 'unsupported' ? 'Mitteilungen werden hier nicht unterstützt' : 'Mitteilungen nicht erlaubt');
                return;
              }
            }
            updateLocal((l) => ({ ...l, notifyOnOpen: v }));
          }}
        />
      </Section>
    </>
  );
}

// ---------- Datenquellen ----------

function DatenPage(_p: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
  const st = s.config.stocks;
  const setSt = (patch: Partial<CockpitConfig['stocks']>) => updateConfig((c) => ({ ...c, stocks: { ...c.stocks, ...patch } }));
  const sameChart = st.chartProvider === st.provider;
  const test = async (which: 'kurs' | 'chart') => {
    const p = which === 'kurs' ? currentProvider() : chartProvider();
    if (!p) return snack('Kein API-Key eingetragen');
    try {
      if (which === 'kurs') await p.quote(s.config.watchlist[0]?.symbol ?? 'AAPL');
      else await p.candles(s.config.watchlist[0]?.symbol ?? 'AAPL', '1M');
      setState(which === 'kurs' ? { marketCache: null } : { detailCache: null });
      snack('Verbindung funktioniert');
    } catch (e) {
      snack((e as Error).message);
    }
  };

  return (
    <>
      <Section title="Kurse und Nachrichten" foot={PROVIDERS.find((p) => p.v === st.provider)?.note}>
        <div className="row">
          <span className="row-main row-title">Datenquelle</span>
          <select value={st.provider} onChange={(e) => setSt({ provider: e.target.value as ProviderName })} aria-label="Datenquelle Kurse">
            {PROVIDERS.map((p) => (
              <option key={p.v} value={p.v}>
                {p.l}
              </option>
            ))}
          </select>
        </div>
        <Field label="API-Key" hint="Wird nur auf diesem Gerät gespeichert.">
          <input type="password" value={s.secrets.apiKey} onChange={(e) => updateSecrets({ apiKey: e.target.value.trim() })} autoComplete="off" spellCheck={false} placeholder="Nicht eingetragen" />
        </Field>
        <div className="row">
          <button className="btn" disabled={!s.secrets.apiKey} onClick={() => test('kurs')}>
            Verbindung testen
          </button>
        </div>
      </Section>

      <Section title="Kursverlauf (Chart)" foot={sameChart ? 'Nutzt denselben Key wie oben.' : PROVIDERS.find((p) => p.v === st.chartProvider)?.note}>
        <div className="row">
          <span className="row-main row-title">Datenquelle</span>
          <select value={st.chartProvider} onChange={(e) => setSt({ chartProvider: e.target.value as ProviderName })} aria-label="Datenquelle Chart">
            {PROVIDERS.map((p) => (
              <option key={p.v} value={p.v}>
                {p.l}
              </option>
            ))}
          </select>
        </div>
        {!sameChart && (
          <Field label="API-Key">
            <input type="password" value={s.secrets.chartKey} onChange={(e) => updateSecrets({ chartKey: e.target.value.trim() })} autoComplete="off" spellCheck={false} placeholder="Nicht eingetragen" />
          </Field>
        )}
        <div className="row">
          <button className="btn" disabled={!(sameChart ? s.secrets.apiKey : s.secrets.chartKey)} onClick={() => test('chart')}>
            Verbindung testen
          </button>
        </div>
      </Section>

      <Section title="Anzeige">
        <NumField label="Aktualisieren alle … Minuten" value={s.config.general.refreshMinutes} min={5} max={1440} onChange={(n) => updateConfig((c) => ({ ...c, general: { ...c.general, refreshMinutes: n } }))} hint="Gilt auch für Widgets. iOS entscheidet selbst, wann Widgets tatsächlich neu laden." />
        <NumField label="Schlagzeilen pro wichtiger Aktie" value={st.newsPerStock} min={1} max={5} onChange={(n) => setSt({ newsPerStock: n })} />
        <NumField label="Nachrichten der letzten … Tage" value={st.newsDays} min={1} max={30} onChange={(n) => setSt({ newsDays: n })} />
        <NumField label="Standard-Schwelle für Bewegung in %" value={st.defaultThresholdPercent} min={0.1} max={100} step={0.1} onChange={(n) => setSt({ defaultThresholdPercent: n })} />
        <NumField label="Wechselkurs: 1 US-Dollar in Euro" value={s.local.usdToEur} min={0.1} max={10} step={0.0001} onChange={(n) => updateLocal((l) => ({ ...l, usdToEur: n }))} hint="Für den Depotwert. Gelegentlich anpassen." />
      </Section>

      <Section foot="Lädt Widgets von tradingview.com. TradingView erhält dabei die Watchlist-Kürzel.">
        <SwitchRow label="TradingView-Widgets" checked={s.local.showTradingView} onChange={(v) => updateLocal((l) => ({ ...l, showTradingView: v }))} />
      </Section>
    </>
  );
}

// ---------- Scriptable ----------

function ScriptablePage(_p: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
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
      <Section title="Konfiguration übertragen" foot="Enthält Watchlist, Regeln, Schlüsselwörter und Erinnerungszeiten, keine Depotdaten und keine Keys. Danach in Scriptable „setup“ ausführen und „Aus Zwischenablage übernehmen“ wählen.">
        <SwitchRow label="Eigene offene Aufgaben mitnehmen" sub="Damit Scriptable auch dafür erinnert" checked={withTasks} onChange={setWithTasks} />
        <div className="row">
          <button
            className="btn primary block"
            onClick={async () => {
              const t = build();
              if (await copyText(t)) snack('In die Zwischenablage kopiert');
              else setText(t);
            }}
          >
            Für Scriptable kopieren
          </button>
        </div>
        {text && (
          <label className="field">
            <span className="field-label">Kopieren war nicht möglich. Text markieren und kopieren:</span>
            <textarea readOnly value={text} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </Section>
      <Section title="Skripte" foot="Datei öffnen, Teilen, „In Dateien sichern“, Ordner iCloud Drive › Scriptable. Die Endung .txt in .js ändern.">
        {SCRIPTS.map(([n, d]) => (
          <a key={n} className="row" href={`./scriptable/${n}.txt`} target="_blank" rel="noopener">
            <FileCode size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
            <div className="row-main">
              <div className="row-title">{n}</div>
              <div className="row-sub">{d}</div>
            </div>
            <ChevronRight size={18} className="row-chevron" aria-hidden />
          </a>
        ))}
      </Section>
    </>
  );
}

// ---------- Sicherung ----------

function SicherungPage(_p: { openData: () => void }) {
  const s = useAppState();
  const snack = useSnackbar();
  const [paste, setPaste] = useState('');
  const applyConfig = (t: string) => {
    try {
      const r = parseConfigText(t);
      updateConfig(() => r.config);
      snack(r.warnings.length ? `Übernommen, ${r.warnings.length} Werte korrigiert` : 'Konfiguration übernommen');
      setPaste('');
    } catch (e) {
      snack((e as Error).message);
    }
  };
  return (
    <>
      <Section title="Exportieren" foot="Die Konfiguration enthält keine persönlichen Daten. Die vollständige Sicherung enthält zusätzlich Aufgaben, Depot und Termine, aber keine Keys.">
        <button className="row" onClick={() => downloadFile('cockpit-konfiguration.json', configToText(s.config))}>
          <span className="row-main row-title">Konfiguration herunterladen</span>
        </button>
        <button
          className="row"
          onClick={() => {
            const { secrets: _s, marketCache: _m, portfolioCache: _p, detailCache: _d, ...rest } = getState();
            downloadFile(`cockpit-sicherung-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ format: 'cockpit-sicherung', version: 1, ...rest, lernen: lernState() }, null, 2));
          }}
        >
          <span className="row-main row-title">Vollständige Sicherung herunterladen</span>
        </button>
      </Section>
      <Section title="Importieren">
        <Field label="Datei (Konfiguration oder Sicherung)">
          <input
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
                  if (!confirm('Sicherung laden? Die Daten auf diesem Gerät werden ersetzt.')) return;
                  updateConfig(() => j.config);
                  updateLocal((l) => ({ ...l, ...j.local }));
                  if (j.lernen) ersetzeLernState(j.lernen);
                  snack('Sicherung geladen');
                  return;
                }
              } catch {
                /* Meldung kommt aus applyConfig */
              }
              applyConfig(t);
            }}
          />
        </Field>
        <Field label="Oder Konfiguration einfügen">
          <textarea value={paste} onChange={(e) => setPaste(e.target.value)} />
        </Field>
        <div className="row">
          <button className="btn" disabled={!paste.trim()} onClick={() => applyConfig(paste)}>
            Übernehmen
          </button>
        </div>
      </Section>
      <Section>
        <button
          className="row"
          onClick={() => {
            if (confirm('Alle Daten dieser App auf diesem Gerät löschen (Einstellungen, Aufgaben, Depot, Keys)?')) {
              disconnectGoogle();
              resetAll();
              snack('Alle Daten gelöscht');
            }
          }}
        >
          <span className="row-main row-title" style={{ color: 'var(--neg)' }}>
            Alle Daten löschen
          </span>
        </button>
      </Section>
    </>
  );
}

function InfoPage(_p: { openData: () => void }) {
  return (
    <Section foot="Version 2.0">
      {[
        'Termine, Aufgaben, Watchlist, Depot und Keys liegen nur in diesem Browser auf diesem Gerät.',
        'An die Kurs-Datenquelle gehen nur Kürzel bzw. ISIN. TradingView-Widgets (optional) laden Daten direkt von TradingView.',
        'Kein Login bei Broker oder TradingView, keine Zugangsdaten.',
        'iOS erlaubt keine Fenster über anderen Apps. Dafür gibt es die Scriptable-Widgets.',
        'Safari löscht Daten von Webseiten nach 7 Tagen ohne Nutzung. Für Apps auf dem Home-Bildschirm gilt das nicht. Trotzdem gelegentlich eine Sicherung anlegen.',
        'Kurse können verzögert sein. Keine Anlageberatung.',
      ].map((t) => (
        <div key={t} className="row">
          <span className="row-main row-sub" style={{ marginTop: 0, color: 'var(--text)' }}>
            {t}
          </span>
        </div>
      ))}
    </Section>
  );
}

// ---------- Übersicht ----------

const TITLES: Record<Sub, string> = {
  watchlist: 'Watchlist',
  kalender: 'Kalender',
  stichwoerter: 'Schlüsselwörter',
  regeln: 'Regeln',
  erinnerungen: 'Erinnerungen',
  daten: 'Datenquellen',
  scriptable: 'Scriptable',
  sicherung: 'Sichern und wiederherstellen',
  info: 'Datenschutz und Hinweise',
};

export function EinstellungenPage() {
  const s = useAppState();
  const [sub, setSub] = useState<Sub | null>(() => {
    // Sprung aus einer anderen Seite (z. B. „Aktie hinzufügen“)
    try {
      const v = sessionStorage.getItem('cockpit.settings.sub') as Sub | null;
      sessionStorage.removeItem('cockpit.settings.sub');
      return v && v in TITLES ? v : null;
    } catch {
      return null;
    }
  });
  const go = (x: Sub | null) => {
    setSub(x);
    window.scrollTo(0, 0);
  };

  if (sub) {
    const Page = { watchlist: WatchlistPage, kalender: KalenderPage, stichwoerter: StichwoerterPage, regeln: RegelnPage, erinnerungen: ErinnerungenPage, daten: DatenPage, scriptable: ScriptablePage, sicherung: SicherungPage, info: InfoPage }[sub];
    return (
      <SubPage title={TITLES[sub]} back={() => go(null)}>
        <Page openData={() => go('daten')} />
      </SubPage>
    );
  }

  const ic = { size: 20, strokeWidth: 1.5 };
  const sources = [s.local.scriptableEvents.length && 'Scriptable', s.local.googleEvents.length && 'Google', s.local.icsSources.length && 'ICS'].filter(Boolean).join(', ');
  return (
    <>
      <PageHeader title="Einstellungen" />
      <Section title="Darstellung">
        <div className="row">
          <div className="segmented" style={{ flex: 1 }} role="group" aria-label="Farbschema">
            {(['auto', 'hell', 'dunkel'] as Theme[]).map((t) => (
              <button key={t} aria-pressed={s.config.general.theme === t} onClick={() => updateConfig((c) => ({ ...c, general: { ...c.general, theme: t } }))}>
                {t === 'auto' ? 'System' : t === 'hell' ? 'Hell' : 'Dunkel'}
              </button>
            ))}
          </div>
        </div>
      </Section>
      <Section title="Inhalte">
        <NavRow icon={<TrendingUp {...ic} />} label="Watchlist" value={s.config.watchlist.length || undefined} onClick={() => go('watchlist')} />
        <NavRow icon={<CalendarDays {...ic} />} label="Kalender" value={sources || undefined} onClick={() => go('kalender')} />
        <NavRow icon={<Tags {...ic} />} label="Schlüsselwörter" value={s.config.keywords.length} onClick={() => go('stichwoerter')} />
        <NavRow icon={<ListFilter {...ic} />} label="Regeln" value={s.config.rules.length || undefined} onClick={() => go('regeln')} />
        <NavRow icon={<Bell {...ic} />} label="Erinnerungen" onClick={() => go('erinnerungen')} />
      </Section>
      <Section title="Verbindungen">
        <NavRow icon={<KeyRound {...ic} />} label="Datenquellen" value={s.secrets.apiKey ? PROVIDERS.find((p) => p.v === s.config.stocks.provider)?.l : 'Kein Key'} onClick={() => go('daten')} />
        <NavRow icon={<Smartphone {...ic} />} label="Scriptable" onClick={() => go('scriptable')} />
      </Section>
      <Section title="Daten">
        <NavRow icon={<Database {...ic} />} label="Sichern und wiederherstellen" onClick={() => go('sicherung')} />
        <NavRow icon={<Shield {...ic} />} label="Datenschutz und Hinweise" onClick={() => go('info')} />
      </Section>
      <p className="section-foot" style={{ marginTop: 'var(--s4)' }}>
        Änderungen werden sofort gespeichert.
      </p>
    </>
  );
}

/** Einstellungen direkt auf einer Unterseite öffnen. */
export function openSettingsAt(sub: Sub) {
  try {
    sessionStorage.setItem('cockpit.settings.sub', sub);
  } catch {
    /* ohne Speicher öffnet die Übersicht */
  }
}
