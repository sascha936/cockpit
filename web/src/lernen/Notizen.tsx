import { useState } from 'react';
import { Trash2, Volume2 } from 'lucide-react';
import { ausspracheHilfe, lernstatus, LERNSTATUS_TEXT } from '../../../shared/src/lernen';
import { Empty, PageHeader, Section, useSnackbar } from '../components/ui';
import { abspielen } from './speech';
import { setLern, useLern, useSchrift } from './store';
import { Zurueck } from './Zurueck';

export function Notizen({ zurueck, onUeben }: { zurueck: () => void; onUeben: (ids: string[]) => void }) {
  const s = useLern();
  const sr = useSchrift();
  const snack = useSnackbar();
  const [srText, setSr] = useState('');
  const [de, setDe] = useState('');
  const [hinweis, setHinweis] = useState('');

  const hinzufuegen = () => {
    if (!srText.trim() || !de.trim()) return;
    const id = Date.now().toString(36);
    setLern((x) => ({ ...x, notizen: [{ id, sr: srText.trim(), de: de.trim(), ...(hinweis.trim() ? { hinweis: hinweis.trim() } : {}), erstellt: Date.now() }, ...x.notizen] }));
    setSr('');
    setDe('');
    setHinweis('');
    snack('Notiz gespeichert');
  };

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Eigene Notizen" meta="Wörter und Sätze aus echten Gesprächen. Sie kommen in dieselbe Wiederholung wie die Lektionen." />
      <Section title="Neu">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            hinzufuegen();
          }}
        >
          <label className="field">
            <span className="field-label">Serbisch (lateinisch)</span>
            <input value={srText} onChange={(e) => setSr(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="z. B. Baš mi je drago." />
            {srText.trim() && <span className="field-hint">Aussprache: [{ausspracheHilfe(srText)}]</span>}
          </label>
          <label className="field">
            <span className="field-label">Deutsch</span>
            <input value={de} onChange={(e) => setDe(e.target.value)} placeholder="z. B. Das freut mich sehr." />
          </label>
          <label className="field">
            <span className="field-label">Notiz (optional)</span>
            <input value={hinweis} onChange={(e) => setHinweis(e.target.value)} placeholder="Von wem, in welcher Situation" />
          </label>
          <div className="row">
            <button className="btn primary" type="submit" disabled={!srText.trim() || !de.trim()}>
              Speichern
            </button>
          </div>
        </form>
      </Section>

      {s.notizen.length > 0 && (
        <div style={{ marginTop: 'var(--s4)' }}>
          <button className="btn block" onClick={() => onUeben(s.notizen.map((n) => `notiz-${n.id}`))}>
            Alle Notizen üben
          </button>
        </div>
      )}

      <Section title={`Gespeichert · ${s.notizen.length}`}>
        {s.notizen.length === 0 ? (
          <Empty title="Noch keine Notizen" text="Nach einem Gespräch hier eintragen, was neu war." />
        ) : (
          s.notizen.map((n) => {
            const st = lernstatus(s.staende[`notiz-${n.id}`]);
            return (
              <div key={n.id} className="row">
                <button className="icon-btn" onClick={() => abspielen(n.sr)} aria-label="Anhören">
                  <Volume2 size={20} strokeWidth={1.5} />
                </button>
                <div className="row-main">
                  <div className="row-title">{sr(n.sr)}</div>
                  <div className="row-sub">
                    {n.de}
                    {n.hinweis ? ` · ${n.hinweis}` : ''}
                  </div>
                </div>
                <span className={`status-chip ${st}`}>{LERNSTATUS_TEXT[st]}</span>
                <button
                  className="icon-btn muted"
                  aria-label="Notiz löschen"
                  onClick={() => {
                    const alt = n;
                    setLern((x) => ({ ...x, notizen: x.notizen.filter((y) => y.id !== n.id) }));
                    snack('Notiz gelöscht', { action: { label: 'Rückgängig', onClick: () => setLern((x) => ({ ...x, notizen: [alt, ...x.notizen] })) } });
                  }}
                >
                  <Trash2 size={18} strokeWidth={1.75} />
                </button>
              </div>
            );
          })
        )}
      </Section>
    </>
  );
}
