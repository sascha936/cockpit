import { useState } from 'react';
import {
  formatDeadline,
  formatRelative,
  URGENCY_LABEL,
  urgencyOf,
  type ActionItem,
} from '../../../shared/src/index';
import type { Tab } from '../App';
import { Empty, useToast } from '../components/ui';
import { useActionItems, useNow } from '../lib/derived';
import { newId, updateLocal } from '../lib/store';

function toggle(item: ActionItem) {
  if (item.kind === 'manuell') {
    const id = item.id.replace(/^manuell\|/, '');
    updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));
  } else {
    updateLocal((l) => ({
      ...l,
      doneIds: l.doneIds.includes(item.id) ? l.doneIds.filter((x) => x !== item.id) : [...l.doneIds, item.id].slice(-500),
    }));
  }
}

/** datetime-local liefert lokale Zeit ohne Zone → in ISO umwandeln */
function localInputToIso(v: string): string | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

function ItemCard({ it, now }: { it: ActionItem; now: Date }) {
  const u = urgencyOf(it.deadline, now);
  const red = !it.done && (u === 'ueberfaellig' || u === 'heute' || u === 'bald');
  return (
    <article className={`card task${red ? ' red' : ''}${it.done ? ' done' : ''}`}>
      <input type="checkbox" checked={it.done} onChange={() => toggle(it)} aria-label={`${it.title} erledigt`} style={{ marginTop: 4 }} />
      <div className="grow">
        <div className="title">{it.title}</div>
        {it.deadline ? (
          <div className={red ? 'red-text' : 'sub'} style={{ fontWeight: 700 }}>
            {URGENCY_LABEL[u]}: {formatDeadline(new Date(it.deadline), now)} · {formatRelative(new Date(it.deadline), now)}
          </div>
        ) : (
          <div className="sub">ohne Frist</div>
        )}
        {it.eventTitle && it.kind !== 'schluesselwort' && <div className="sub small">📅 {it.eventTitle}</div>}
        <div className="sub small">{it.reason}</div>
      </div>
      {it.kind === 'manuell' && (
        <button
          className="small danger"
          aria-label="Aufgabe löschen"
          onClick={() => {
            const id = it.id.replace(/^manuell\|/, '');
            updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.filter((t) => t.id !== id) }));
          }}
        >
          🗑
        </button>
      )}
    </article>
  );
}

export function AufgabenPage({ go }: { go: (t: Tab) => void }) {
  const now = useNow();
  const toast = useToast();
  const { items, demo } = useActionItems(now);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  return (
    <>
      <h1>Noch zu erledigen</h1>
      {demo && <p className="sub">Beispiel-Aufgaben aus Demo-Terminen.</p>}

      {open.length === 0 && <Empty>Alles erledigt 🎉</Empty>}
      {open.map((it) => (
        <ItemCard key={it.id} it={it} now={now} />
      ))}

      <h2>Eigene Aufgabe</h2>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          updateLocal((l) => ({
            ...l,
            manualTasks: [...l.manualTasks, { id: newId(), title: title.trim(), deadline: localInputToIso(deadline), notes: notes.trim() || undefined, done: false, createdAt: new Date().toISOString() }],
          }));
          setTitle('');
          setDeadline('');
          setNotes('');
          toast('✅ Aufgabe hinzugefügt');
        }}
      >
        <label htmlFor="t-title">Was?</label>
        <input id="t-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Trikot waschen" />
        <label htmlFor="t-dl">Frist (optional)</label>
        <input id="t-dl" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        <label htmlFor="t-notes">Notiz (optional)</label>
        <input id="t-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="primary" type="submit" style={{ marginTop: 12, width: '100%' }} disabled={!title.trim()}>
          Hinzufügen
        </button>
      </form>

      {done.length > 0 && (
        <details className="section">
          <summary>Erledigt ({done.length})</summary>
          <div className="content">
            {done.map((it) => (
              <ItemCard key={it.id} it={it} now={now} />
            ))}
            <button
              className="small"
              onClick={() => updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.filter((t) => !t.done) }))}
            >
              Erledigte eigene Aufgaben löschen
            </button>
          </div>
        </details>
      )}

      <div className="card warn small">
        <b>Erinnerungen:</b> Diese Web-App kann dich auf dem iPhone nicht zuverlässig zu einer bestimmten Uhrzeit benachrichtigen (dafür
        bräuchte es einen Push-Server). Zuverlässige Erinnerungen kommen aus Scriptable („aufgaben“ + tägliche Kurzbefehl-Automation).{' '}
        <button className="small" onClick={() => go('einstellungen')}>Einrichten ›</button>
      </div>
    </>
  );
}
