import { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { lernstatus, LERNSTATUS_TEXT, normalisieren, ohneAkzente, type Lernstatus } from '../../../shared/src/lernen';
import { Empty, PageHeader, Section } from '../components/ui';
import { EINHEITEN } from './content';
import { abspielen } from './speech';
import { notizAlsEintrag, useLern, useSchrift } from './store';
import { Zurueck } from './Zurueck';

type Filter = 'alle' | Lernstatus | 'pruefen';
const FILTER: [Filter, string][] = [
  ['alle', 'Alle'],
  ['schwach', 'Schwach'],
  ['lernend', 'Im Aufbau'],
  ['sicher', 'Sicher'],
  ['neu', 'Neu'],
  ['pruefen', 'Zu prüfen'],
];

export function Wortschatz({ zurueck, onUeben }: { zurueck: () => void; onUeben: (ids: string[]) => void }) {
  const s = useLern();
  const sr = useSchrift();
  const [q, setQ] = useState('');
  const [f, setF] = useState<Filter>('alle');
  const gruppen = useMemo(() => {
    const such = ohneAkzente(normalisieren(q));
    const passt = (e: { sr: string; de: string; cyr: string }) =>
      !such || ohneAkzente(normalisieren(`${e.sr} ${e.de}`)).includes(such) || e.cyr.toLowerCase().includes(q.toLowerCase());
    const quellen = [
      ...EINHEITEN.map((u) => ({ titel: `${u.nr}. ${u.titel}`, eintraege: u.eintraege })),
      { titel: 'Eigene Notizen', eintraege: s.notizen.map(notizAlsEintrag) },
    ];
    return quellen
      .map((g) => ({
        titel: g.titel,
        eintraege: g.eintraege.filter((e) => {
          if (!passt(e)) return false;
          if (f === 'alle') return true;
          if (f === 'pruefen') return !!e.needs_review;
          return lernstatus(s.staende[e.id]) === f;
        }),
      }))
      .filter((g) => g.eintraege.length);
  }, [q, f, s.staende, s.notizen]);
  const schwach = Object.keys(s.staende).filter((id) => lernstatus(s.staende[id]) === 'schwach');
  const anzahl = gruppen.reduce((n, g) => n + g.eintraege.length, 0);

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Wortschatz" meta={`${anzahl} Einträge`} />
      <Section>
        <div className="row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suchen (Serbisch oder Deutsch)" aria-label="Wortschatz durchsuchen" />
        </div>
        <div className="row" style={{ overflowX: 'auto' }}>
          <div className="segmented" style={{ minWidth: 520, flex: 1 }} role="group" aria-label="Filter">
            {FILTER.map(([k, l]) => (
              <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </Section>
      {schwach.length > 0 && (
        <div style={{ marginTop: 'var(--s3)' }}>
          <button className="btn block" onClick={() => onUeben(schwach)}>
            {schwach.length} schwache Einträge üben
          </button>
        </div>
      )}
      {gruppen.length === 0 && (
        <Section>
          <Empty title="Keine Einträge" text={q ? 'Kein Treffer für diese Suche.' : 'Für diesen Filter gibt es noch nichts.'} />
        </Section>
      )}
      {gruppen.map((g) => (
        <Section key={g.titel} title={g.titel}>
          {g.eintraege.map((e) => {
            const st = lernstatus(s.staende[e.id]);
            return (
              <button key={e.id} className="row" onClick={() => abspielen(e.sr, e.audio)} aria-label={`${e.sr} anhören`}>
                <div className="row-main">
                  <div className="row-title">
                    {sr(e.sr, e.cyr)}
                    {e.needs_review && <span className="badge-review">prüfen</span>}
                  </div>
                  <div className="row-sub">
                    {e.de.split('|').join(', ')} · [{e.aussprache}]
                  </div>
                </div>
                <span className={`status-chip ${st}`}>{LERNSTATUS_TEXT[st]}</span>
                <Volume2 size={18} strokeWidth={1.5} className="row-chevron" aria-hidden />
              </button>
            );
          })}
        </Section>
      ))}
    </>
  );
}
