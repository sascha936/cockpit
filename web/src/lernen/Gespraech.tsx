import { useMemo, useState } from 'react';
import { ChevronRight, Shuffle, Volume2 } from 'lucide-react';
import { mischen, type PhrasenPaket } from '../../../shared/src/lernen';
import { Empty, PageHeader, Section, SwitchRow } from '../components/ui';
import { PAKETE, PARTNER } from './content';
import { abspielen } from './speech';
import { useSchrift } from './store';
import { Zurueck } from './Zurueck';

function Paket({ p, zurueck }: { p: PhrasenPaket; zurueck: () => void }) {
  const sr = useSchrift();
  const [deZuerst, setDeZuerst] = useState(false);
  const [offen, setOffen] = useState<Set<number>>(new Set());
  return (
    <>
      <Zurueck onClick={zurueck} label="Gespräch vorbereiten" />
      <PageHeader title={p.titel} meta={p.situation} />
      <Section foot="Deutsch zuerst: erst selbst überlegen und laut sagen, dann aufdecken und anhören.">
        <SwitchRow label="Deutsch zuerst" checked={deZuerst} onChange={(v) => { setDeZuerst(v); setOffen(new Set()); }} />
      </Section>
      <Section title={`${p.phrasen.length} Sätze`}>
        {p.phrasen.map((x, i) => {
          const sichtbar = !deZuerst || offen.has(i);
          return (
            <button
              key={i}
              className="row"
              onClick={() => {
                if (!sichtbar) setOffen(new Set(offen).add(i));
                abspielen(x.sr);
              }}
            >
              <div className="row-main">
                {deZuerst && <div className="row-title">{x.de}</div>}
                {sichtbar ? (
                  <>
                    <div className={deZuerst ? 'row-sub' : 'row-title'} style={deZuerst ? { color: 'var(--text)', fontWeight: 600 } : undefined}>
                      {sr(x.sr, x.cyr)}
                      {x.needs_review && <span className="badge-review">prüfen</span>}
                    </div>
                    <div className="row-sub">
                      {!deZuerst && `${x.de} · `}[{x.aussprache}]
                    </div>
                  </>
                ) : (
                  <div className="row-sub">Antippen zum Aufdecken</div>
                )}
              </div>
              <Volume2 size={18} strokeWidth={1.5} className="row-chevron" aria-hidden />
            </button>
          );
        })}
      </Section>
    </>
  );
}

export function GespraechVorbereiten({ zurueck }: { zurueck: () => void }) {
  const [id, setId] = useState<string | null>(null);
  const p = PAKETE.find((x) => x.id === id);
  if (p) return <Paket p={p} zurueck={() => setId(null)} />;
  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Gespräch vorbereiten" meta="Phrasenpakete für typische Situationen. Vor einem Treffen einmal laut durchgehen." />
      <Section>
        {PAKETE.length === 0 && <Empty title="Keine Pakete" text="Die Pakete liegen in content/serbisch/gespraech.json." />}
        {PAKETE.map((x) => (
          <button key={x.id} className="row" onClick={() => setId(x.id)}>
            <div className="row-main">
              <div className="row-title">{x.titel}</div>
              <div className="row-sub">{x.phrasen.length} Sätze</div>
            </div>
            <ChevronRight size={18} className="row-chevron" aria-hidden />
          </button>
        ))}
      </Section>
    </>
  );
}

export function MitPartner({ zurueck }: { zurueck: () => void }) {
  const sr = useSchrift();
  const themen = useMemo(() => [...new Set(PARTNER.map((f) => f.thema))], []);
  const [thema, setThema] = useState<string | null>(null);
  const liste = useMemo(() => mischen(PARTNER.filter((f) => !thema || f.thema === thema), Math.random), [thema]);
  const [pos, setPos] = useState(0);
  const [antwortenZeigen, setAntwortenZeigen] = useState(false);
  const f = liste[pos % Math.max(1, liste.length)];

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Mit Partner üben" meta="Frage vorlesen, Antwort zuhören, nachfragen. Die Antwortvarianten helfen beim Verstehen." />
      {themen.length > 1 && (
        <div className="toolbar" role="group" aria-label="Thema">
          <button className={`btn${thema === null ? ' primary' : ''}`} onClick={() => { setThema(null); setPos(0); }}>
            Alle
          </button>
          {themen.map((t) => (
            <button key={t} className={`btn${thema === t ? ' primary' : ''}`} onClick={() => { setThema(t); setPos(0); setAntwortenZeigen(false); }}>
              {t}
            </button>
          ))}
        </div>
      )}
      {!f ? (
        <Section>
          <Empty title="Keine Fragen" text="Die Fragen liegen in content/serbisch/partner.json." />
        </Section>
      ) : (
        <>
          <Section title={f.thema}>
            <button className="row" onClick={() => abspielen(f.frage.sr)}>
              <div className="row-main">
                <div className="big-satz">
                  {sr(f.frage.sr, f.frage.cyr)}
                  {f.needs_review && <span className="badge-review">prüfen</span>}
                </div>
                <div className="row-sub">{f.frage.de}</div>
              </div>
              <Volume2 size={20} strokeWidth={1.5} className="row-chevron" aria-hidden />
            </button>
          </Section>
          <Section
            title="Mögliche Antworten"
            action={
              <button className="section-link" onClick={() => setAntwortenZeigen(!antwortenZeigen)}>
                {antwortenZeigen ? 'Ausblenden' : 'Anzeigen'}
              </button>
            }
          >
            {antwortenZeigen ? (
              f.antworten.map((a, i) => (
                <button key={i} className="row" onClick={() => abspielen(a.sr)}>
                  <div className="row-main">
                    <div className="row-title">{sr(a.sr, a.cyr)}</div>
                    <div className="row-sub">{a.de}</div>
                  </div>
                  <Volume2 size={18} strokeWidth={1.5} className="row-chevron" aria-hidden />
                </button>
              ))
            ) : (
              <div className="row">
                <span className="row-sub" style={{ marginTop: 0 }}>
                  Erst zuhören, dann vergleichen.
                </span>
              </div>
            )}
          </Section>
          <div style={{ marginTop: 'var(--s4)' }}>
            <button
              className="btn primary block"
              onClick={() => {
                setPos(pos + 1);
                setAntwortenZeigen(false);
              }}
            >
              <Shuffle size={18} strokeWidth={1.75} aria-hidden />
              Nächste Frage
            </button>
          </div>
        </>
      )}
    </>
  );
}
