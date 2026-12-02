import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { ausspracheHilfe, sprechen, type Eintrag, type FortschrittsCheck } from '../../../shared/src/lernen';
import { Empty, PageHeader, Section } from '../components/ui';
import { CHECKS } from './content';
import { Session, type SessionErgebnis } from './Session';
import { erkennungVerfuegbar } from './speech';
import { punkteGutschreiben, setLern, useLern } from './store';
import { Zurueck } from './Zurueck';

const TAG = 86400000;

function alsEintrag(c: FortschrittsCheck, i: number): Eintrag {
  const a = c.aufgaben[i];
  return { id: `check-${c.id}-${i}`, sr: a.sr, cyr: a.cyr, de: a.de, aussprache: ausspracheHilfe(a.sr), bsp: { sr: a.sr, cyr: a.cyr, de: a.de }, audio: 'tts', typ: 'satz', ...(a.hinweis ? { hinweis: a.hinweis } : {}) };
}

export function Checks({ zurueck }: { zurueck: () => void }) {
  const s = useLern();
  const [lauf, setLauf] = useState<FortschrittsCheck | null>(null);
  const start = s.start;

  if (lauf)
    return (
      <Session
        titel={lauf.titel}
        aufgaben={lauf.aufgaben.map((_, i) => sprechen(alsEintrag(lauf, i), 'uebersetzen'))}
        onAbbruch={() => setLauf(null)}
        onEnde={(e: SessionErgebnis) => {
          setLern((x) => ({ ...x, checks: { ...x.checks, [lauf.id]: { datum: Date.now(), auto: erkennungVerfuegbar() ? e.quote : null, selbst: e.quote } } }));
          punkteGutschreiben(10);
          setLauf(null);
        }}
      />
    );

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Fortschritts-Check" meta="Kurze Sprechtests nach 1, 3 und 6 Monaten. Deutsch lesen, auf Serbisch antworten, dann mit der Lösung vergleichen. Am besten mit einem Gesprächspartner, der zuhört." />
      <Section>
        {CHECKS.length === 0 && <Empty title="Keine Checks" text="Die Checks liegen in content/serbisch/checks.json." />}
        {CHECKS.map((c) => {
          const erg = s.checks[c.id];
          const ab = start ? start + c.nachTagen * TAG : null;
          const empfohlen = ab ? new Date(ab).toLocaleDateString('de-DE') : null;
          return (
            <button key={c.id} className="row" onClick={() => setLauf(c)}>
              <div className="row-main">
                <div className="row-title">{c.titel}</div>
                <div className="row-sub">
                  {erg
                    ? `Zuletzt ${new Date(erg.datum).toLocaleDateString('de-DE')}: ${Math.round(erg.selbst * 100)} % gekonnt`
                    : empfohlen
                      ? `Empfohlen ab ${empfohlen} · ${c.aufgaben.length} Aufgaben`
                      : `${c.aufgaben.length} Aufgaben · Datum ergibt sich aus der ersten Lektion`}
                </div>
              </div>
              <ChevronRight size={18} className="row-chevron" aria-hidden />
            </button>
          );
        })}
      </Section>
    </>
  );
}
