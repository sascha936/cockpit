import { useEffect, useRef, useState } from 'react';
import { Check, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { formatDeadline, formatRelative, urgencyOf, type ActionItem } from '../../../shared/src/index';
import { Empty, PageHeader, Section, useSnackbar } from '../components/ui';
import { useActionItems, useNow } from '../lib/derived';
import { newId, updateLocal } from '../lib/store';

function setDone(item: ActionItem, done: boolean) {
  if (item.kind === 'manuell') {
    const id = item.id.replace(/^manuell\|/, '');
    updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.map((t) => (t.id === id ? { ...t, done } : t)) }));
  } else {
    updateLocal((l) => ({
      ...l,
      doneIds: done ? [...l.doneIds.filter((x) => x !== item.id), item.id].slice(-500) : l.doneIds.filter((x) => x !== item.id),
    }));
  }
}

function localInputToIso(v: string): string | undefined {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

const COMPLETE_DELAY = 800; // Abhaken sichtbar machen, dann in „Erledigt“ verschieben

function TaskRow({ it, now, completing, entering, onToggle }: { it: ActionItem; now: Date; completing: boolean; entering: boolean; onToggle: () => void }) {
  const u = urgencyOf(it.deadline, now);
  const urgent = !it.done && (u === 'ueberfaellig' || u === 'heute' || u === 'bald');
  const checked = it.done || completing;
  const sub = it.deadline ? `${formatDeadline(new Date(it.deadline), now)} · ${formatRelative(new Date(it.deadline), now)}` : 'Ohne Frist';
  return (
    <div className={`row task${it.done ? ' done' : ''}${completing ? ' completing' : ''}${entering ? ' entering' : ''}`}>
      <button className={`check${checked ? ' on' : ''}${urgent ? ' urgent' : ''}`} onClick={onToggle} aria-pressed={checked} aria-label={`${it.title} ${checked ? 'als offen markieren' : 'erledigen'}`}>
        <Check size={16} strokeWidth={2.5} />
      </button>
      <div className="row-main">
        <div className="row-title">{it.title}</div>
        <div className={`row-sub${urgent && !completing ? ' urgent' : ''}`}>{sub}</div>
        <div className="row-sub" style={{ fontSize: 'var(--fs-footnote)' }}>
          {it.eventTitle && it.kind === 'regel' ? it.eventTitle : it.reason}
        </div>
      </div>
      {it.kind === 'manuell' && (
        <button
          className="icon-btn muted"
          aria-label="Aufgabe löschen"
          onClick={() => {
            const id = it.id.replace(/^manuell\|/, '');
            updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.filter((t) => t.id !== id) }));
          }}
        >
          <Trash2 size={18} strokeWidth={1.75} />
        </button>
      )}
    </div>
  );
}

export function AufgabenPage() {
  const now = useNow();
  const snack = useSnackbar();
  const { items } = useActionItems(now);
  const [completing, setCompleting] = useState<Set<string>>(new Set());
  const [entered, setEntered] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState('');
  const timers = useRef<Map<string, number>>(new Map());
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);

  const complete = (it: ActionItem) => {
    if (completing.has(it.id)) {
      // erneutes Tippen während der Animation: abbrechen
      window.clearTimeout(timers.current.get(it.id));
      setCompleting((s) => new Set([...s].filter((x) => x !== it.id)));
      return;
    }
    setCompleting((s) => new Set(s).add(it.id));
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    timers.current.set(
      it.id,
      window.setTimeout(() => {
        setDone(it, true);
        setEntered(it.id);
        setCompleting((s) => new Set([...s].filter((x) => x !== it.id)));
        snack('Erledigt', { action: { label: 'Rückgängig', onClick: () => setDone(it, false) } });
      }, reduce ? 0 : COMPLETE_DELAY),
    );
  };

  const add = () => {
    if (!title.trim()) return;
    updateLocal((l) => ({
      ...l,
      manualTasks: [...l.manualTasks, { id: newId(), title: title.trim(), deadline: localInputToIso(deadline), done: false, createdAt: new Date().toISOString() }],
    }));
    setTitle('');
    setDeadline('');
    setAdding(false);
  };

  return (
    <>
      <PageHeader
        title="Aufgaben"
        actions={
          <button className="icon-btn" onClick={() => setAdding(true)} aria-label="Neue Aufgabe">
            <Plus size={24} strokeWidth={1.75} />
          </button>
        }
      />

      {adding && (
        <Section title="Neue Aufgabe">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              add();
            }}
          >
            <label className="field">
              <span className="field-label">Titel</span>
              <input id="t-title" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Was ist zu tun?" />
            </label>
            <label className="field">
              <span className="field-label">Frist (optional)</span>
              <input id="t-dl" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </label>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--s2)' }}>
              <button type="button" className="btn plain" onClick={() => setAdding(false)}>
                Abbrechen
              </button>
              <button type="submit" className="btn primary" disabled={!title.trim()}>
                Hinzufügen
              </button>
            </div>
          </form>
        </Section>
      )}

      <Section title={open.length ? `Offen · ${open.length}` : 'Offen'}>
        {open.length === 0 ? (
          <Empty title="Keine offenen Aufgaben" text="Termine mit Schlüsselwörtern oder passenden Regeln erscheinen hier automatisch." />
        ) : (
          open.map((it) => <TaskRow key={it.id} it={it} now={now} completing={completing.has(it.id)} entering={false} onToggle={() => complete(it)} />)
        )}
      </Section>

      {done.length > 0 && (
        <section className="section">
          <div className="section-head">
            <button className="section-link disclosure" aria-expanded={showDone} onClick={() => setShowDone(!showDone)} style={{ color: 'var(--text-2)', fontWeight: 600 }}>
              <ChevronRight size={16} strokeWidth={2} aria-hidden />
              Erledigt · {done.length}
            </button>
            {showDone && done.some((d) => d.kind === 'manuell') && (
              <button className="section-link" onClick={() => updateLocal((l) => ({ ...l, manualTasks: l.manualTasks.filter((t) => !t.done) }))}>
                Eigene löschen
              </button>
            )}
          </div>
          {showDone && (
            <div className="group">
              {done.map((it) => (
                <TaskRow key={it.id} it={it} now={now} completing={false} entering={entered === it.id} onToggle={() => setDone(it, false)} />
              ))}
            </div>
          )}
        </section>
      )}

      <p className="section-foot" style={{ marginTop: 'var(--s6)' }}>
        Erinnerungen vor Fristen sendet Scriptable mit dem Skript „aufgaben“. Die Web-App kann ohne eigenen Server keine geplanten Mitteilungen senden.
      </p>
    </>
  );
}
