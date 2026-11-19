import { useRef, useState } from 'react';
import {
  eventKey,
  formatDayLabel,
  formatDeadline,
  formatRelative,
  formatTime,
  urgentItems,
  type CalEvent,
} from '../../../shared/src/index';
import type { Tab } from '../App';
import { PasteButton } from '../components/PasteBox';
import { Empty, useToast } from '../components/ui';
import { importIcsText, importScriptableText, refreshGoogle, refreshIcsLinks } from '../lib/calendarActions';
import { readFileText } from '../lib/clipboard';
import { useActionItems, useNow } from '../lib/derived';
import { useAppState } from '../lib/store';

function groupByDay(events: CalEvent[], now: Date): [string, CalEvent[]][] {
  const map = new Map<string, CalEvent[]>();
  for (const e of events) {
    const d = new Date(e.start);
    const label = Date.parse(e.start) < now.getTime() && !e.allDay ? 'Läuft gerade' : formatDayLabel(d, now, true);
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(e);
  }
  return [...map.entries()];
}

export function TerminePage({ go }: { go: (t: Tab) => void }) {
  const s = useAppState();
  const now = useNow();
  const toast = useToast();
  const { items, demo, events } = useActionItems(now);
  const urgent = urgentItems(items, now);
  const flagged = new Map(items.filter((i) => !i.done && i.eventKey).map((i) => [i.eventKey!, i]));
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const sources = [
    s.local.scriptableEvents.length ? `Scriptable (${new Date(s.local.scriptableImportedAt!).toLocaleDateString('de-DE')})` : null,
    s.local.googleEvents.length ? 'Google' : null,
    s.local.icsSources.length ? `${s.local.icsSources.length} ICS` : null,
  ].filter(Boolean);

  const reload = async () => {
    setBusy(true);
    const msgs: string[] = [];
    if (s.secrets.googleClientId) {
      try {
        msgs.push(`Google: ${await refreshGoogle(true)} Termine`);
      } catch (e) {
        msgs.push((e as Error).message);
      }
    }
    if (s.local.icsSources.some((x) => x.kind === 'link')) {
      const r = await refreshIcsLinks();
      msgs.push(`Links: ${r.ok} ok${r.failed ? `, ${r.failed} fehlgeschlagen` : ''}`);
    }
    setBusy(false);
    toast(msgs.join(' · ') || 'Nichts zu aktualisieren – Termine kommen aus Scriptable oder einer Datei.');
  };

  return (
    <>
      <div className="spread">
        <h1>Termine</h1>
        <span className="sub">{demo ? 'Demo-Daten' : sources.join(' · ')}</span>
      </div>

      {urgent.length > 0 && (
        <button className="card red" style={{ width: '100%', textAlign: 'left', display: 'block', color: 'inherit' }} onClick={() => go('aufgaben')}>
          <div className="red-text" style={{ fontWeight: 800, fontSize: 20 }}>⚠️ {urgent.length} Termin(e) brauchen eine Aktion</div>
          {urgent.slice(0, 3).map((i) => (
            <div key={i.id} className="small">
              <b>{i.title}</b> – {formatDeadline(new Date(i.deadline!), now)} ({formatRelative(new Date(i.deadline!), now)})
            </div>
          ))}
          <div className="sub small" style={{ marginTop: 4 }}>Tippen für alle Aufgaben ›</div>
        </button>
      )}

      {demo && (
        <div className="card warn">
          <b>Das sind Beispieltermine.</b>
          <p className="small">So holst du deine echten Termine: in Scriptable „export-termine“ starten und hier einfügen, eine .ics-Datei importieren oder Google verbinden (Einstellungen → Kalender).</p>
        </div>
      )}

      <div className="row" style={{ margin: '12px 0' }}>
        <PasteButton
          label="Aus Scriptable einfügen"
          onText={(t) => {
            try {
              toast(`✅ ${importScriptableText(t)} Termine übernommen`);
            } catch (e) {
              toast((e as Error).message);
            }
          }}
        />
        <button onClick={() => fileRef.current?.click()}>📄 .ics-Datei</button>
        {(s.secrets.googleClientId || s.local.icsSources.some((x) => x.kind === 'link')) && (
          <button onClick={reload} disabled={busy}>
            {busy ? 'Lädt …' : '↻ Aktualisieren'}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".ics,text/calendar"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            try {
              const n = importIcsText(await readFileText(f), f.name.replace(/\.ics$/i, ''));
              toast(`✅ ${f.name}: ${n} Termine in den nächsten ${s.config.general.daysAhead} Tagen`);
            } catch (err) {
              toast((err as Error).message);
            }
          }}
        />
      </div>

      {events.length === 0 && <Empty>Keine Termine in den nächsten {s.config.general.daysAhead} Tagen 🎉</Empty>}

      {groupByDay(events, now).map(([day, list]) => (
        <section key={day}>
          <div className="day">{day}</div>
          {list.map((e) => {
            const f = flagged.get(eventKey(e));
            return (
              <article key={eventKey(e)} className={`card event${f ? ' flag' : ''}`}>
                <div className="time">{e.allDay ? 'ganzt.' : formatTime(new Date(e.start))}</div>
                <div className="grow">
                  <div className="title">{e.title}</div>
                  {(e.location || e.calendar) && (
                    <div className="sub">
                      {e.location}
                      {e.location && e.calendar ? ' · ' : ''}
                      {e.calendar}
                    </div>
                  )}
                  {f && (
                    <div className="red-text small" style={{ fontWeight: 700 }}>
                      ⚠️ {f.title} bis {formatDeadline(new Date(f.deadline!), now)}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ))}
    </>
  );
}
