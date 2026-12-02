import { useMemo, useState } from 'react';
import { Check, ChevronRight, Volume2, X } from 'lucide-react';
import { kyrillischAufgaben, seededRng, type Buchstabe, type KyrAufgabe, type KyrillischModul } from '../../../shared/src/lernen';
import { PageHeader, Section } from '../components/ui';
import { abspielen } from './speech';
import { punkteGutschreiben, setLern, useLern } from './store';
import { Zurueck } from './Zurueck';

const PUNKTE_KYR = 5;

function Lauf({ gruppe, alle, onEnde, onAbbruch }: { gruppe: Buchstabe[]; alle: Buchstabe[]; onEnde: (quote: number) => void; onAbbruch: () => void }) {
  const aufgaben = useMemo(() => kyrillischAufgaben(gruppe, alle, seededRng(Date.now() & 0xffffffff)), [gruppe, alle]);
  const [pos, setPos] = useState(0);
  const [wahl, setWahl] = useState<string | null>(null);
  const [geprueft, setGeprueft] = useState(false);
  const [richtig, setRichtig] = useState(0);
  const a: KyrAufgabe = aufgaben[pos];
  const bewertet = aufgaben.filter((x) => x.art === 'kyr-auswahl').length;
  const ok = a.art === 'kyr-auswahl' && wahl === a.loesung;
  const weiter = () => {
    if (pos + 1 >= aufgaben.length) return onEnde(bewertet ? richtig / bewertet : 1);
    setPos(pos + 1);
    setWahl(null);
    setGeprueft(false);
  };
  return (
    <div className="lesson" role="dialog" aria-modal="true" aria-label="Kyrillisch">
      <div className="lesson-top">
        <button type="button" className="icon-btn muted" aria-label="Beenden" onClick={onAbbruch}>
          <X size={24} strokeWidth={1.75} />
        </button>
        <div className="progress">
          <span style={{ width: `${((pos + (geprueft || a.art === 'kyr-karte' ? 1 : 0)) / aufgaben.length) * 100}%` }} />
        </div>
      </div>
      <div className="lesson-body" key={a.key}>
        {a.art === 'kyr-karte' ? (
          <div className="ex-frage">
            <p className="ex-label">Neuer Buchstabe</p>
            <div className="frage-zeile">
              <span className="big-sr" style={{ fontSize: 56, lineHeight: '64px' }}>
                {a.b.cyr} {a.b.cyr.toLowerCase()}
              </span>
            </div>
            <div className="karte-de">= {a.b.lat}</div>
            <p className="row-sub">{a.b.aussprache}</p>
            <div className="group karte-bsp">
              <div className="row">
                <div className="row-main">
                  <div className="row-title">
                    {a.b.wort.cyr} <span className="row-sub">({a.b.wort.sr})</span>
                  </div>
                  <div className="row-sub">{a.b.wort.de}</div>
                </div>
                <button type="button" className="icon-btn" onClick={() => abspielen(a.b.wort.sr)} aria-label="Anhören">
                  <Volume2 size={20} strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="ex-frage">
              <p className="ex-label">{a.hinweis}</p>
              <div className="big-sr" style={a.lesen ? undefined : { fontSize: 56, lineHeight: '64px' }}>
                {a.frage}
              </div>
            </div>
            <div className="opt-grid">
              {a.optionen.map((o) => (
                <button key={o} type="button" disabled={geprueft} className={`opt${wahl === o ? ' gewaehlt' : ''}`} style={{ textAlign: 'center' }} onClick={() => setWahl(o)}>
                  {o}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <div className={`lesson-foot${geprueft ? (ok ? ' ok' : ' nok') : ''}`}>
        {geprueft && a.art === 'kyr-auswahl' && (
          <div className="feedback">
            <div className="feedback-titel">{ok ? 'Richtig' : 'Richtige Lösung'}</div>
            {!ok && <div className="feedback-sr">{a.loesung}</div>}
          </div>
        )}
        {a.art === 'kyr-karte' || geprueft ? (
          <button type="button" className="btn primary block" onClick={weiter}>
            Weiter
          </button>
        ) : (
          <button
            type="button"
            className="btn primary block"
            disabled={!wahl}
            onClick={() => {
              setGeprueft(true);
              if (ok) setRichtig((r) => r + 1);
              if (a.lesen) abspielen(a.loesung);
            }}
          >
            Prüfen
          </button>
        )}
      </div>
    </div>
  );
}

export function KyrillischModulView({ modul, zurueck }: { modul: KyrillischModul; zurueck: () => void }) {
  const s = useLern();
  const [lauf, setLauf] = useState<number | null>(null);
  const [tabelle, setTabelle] = useState(false);
  const gruppeVon = (i: number) => modul.buchstaben.filter((b) => modul.gruppen[i].buchstaben.includes(b.cyr));

  if (lauf !== null)
    return (
      <Lauf
        gruppe={gruppeVon(lauf)}
        alle={modul.buchstaben}
        onAbbruch={() => setLauf(null)}
        onEnde={() => {
          setLern((x) => ({ ...x, kyrillisch: { ...x.kyrillisch, [String(lauf)]: Date.now() } }));
          punkteGutschreiben(PUNKTE_KYR);
          setLauf(null);
        }}
      />
    );

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Kyrillisch" meta="Serbisch wird in zwei Schriften geschrieben. Lateinisch ist im Alltag häufiger, Kyrillisch ist die Amtsschrift und auf vielen Schildern." />
      <Section title="Gruppen">
        {modul.gruppen.map((g, i) => {
          const fertig = !!s.kyrillisch[String(i)];
          return (
            <button key={g.titel} className="row" onClick={() => setLauf(i)}>
              <span className={`lektion-status${fertig ? ' fertig' : ''}`}>{fertig && <Check size={16} strokeWidth={2.5} />}</span>
              <div className="row-main">
                <div className="row-title">{g.titel}</div>
                <div className="row-sub">{g.buchstaben.join(' ')}</div>
              </div>
              <ChevronRight size={18} className="row-chevron" aria-hidden />
            </button>
          );
        })}
      </Section>
      <Section
        title="Alphabet"
        action={
          <button className="section-link" onClick={() => setTabelle(!tabelle)}>
            {tabelle ? 'Ausblenden' : 'Anzeigen'}
          </button>
        }
      >
        {tabelle ? (
          modul.buchstaben.map((b) => (
            <button key={b.cyr} className="row" onClick={() => abspielen(b.wort.sr)}>
              <span className="big-sr" style={{ fontSize: 22, width: 56 }}>
                {b.cyr} {b.cyr.toLowerCase()}
              </span>
              <div className="row-main">
                <div className="row-title">{b.lat}</div>
                <div className="row-sub">{b.aussprache}</div>
              </div>
              <span className="row-value">{b.wort.cyr}</span>
            </button>
          ))
        ) : (
          <div className="row">
            <span className="row-sub" style={{ marginTop: 0 }}>
              Alle 30 Buchstaben mit Aussprache. In den Lern-Einstellungen lässt sich die Anzeige auf Kyrillisch umstellen.
            </span>
          </div>
        )}
      </Section>
    </>
  );
}
