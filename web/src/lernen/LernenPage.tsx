import { useState } from 'react';
import { BookOpen, Check, ChevronRight, ClipboardCheck, Lock, MessagesSquare, NotebookPen, RotateCcw, Settings2, Users } from 'lucide-react';
import {
  lektionAufgaben,
  poolBis,
  serie,
  tagKey,
  testAufgaben,
  wiederholAufgaben,
  wiederholungsListe,
  woche,
  faelligAus,
  seededRng,
  type Aufgabe,
  type Einheit,
  type Eintrag,
  type WiederholModus,
  STUFEN,
} from '../../../shared/src/lernen';
import { Empty, PageHeader, Section, useSnackbar } from '../components/ui';
import { EINHEITEN, KYRILLISCH, eintragNachId } from './content';
import { Session, type SessionErgebnis } from './Session';
import { ttsVerfuegbar } from './speech';
import { notizAlsEintrag, punkteGutschreiben, setLern, useLern, verbuchen, type LernState } from './store';
import { KyrillischModulView } from './Kyrillisch';
import { Wortschatz } from './Wortschatz';
import { Notizen } from './Notizen';
import { GespraechVorbereiten, MitPartner } from './Gespraech';
import { Checks } from './Checks';
import { LernEinstellungenView } from './LernEinstellungen';

export const PUNKTE = { lektion: 10, test: 20, testNicht: 5, wiederholung: 5, kyrillisch: 5, check: 10 } as const;
const TEST_GRENZE = 0.8;

type Ansicht = 'start' | 'wortschatz' | 'notizen' | 'gespraech' | 'partner' | 'checks' | 'einstellungen' | 'kyrillisch' | { einheit: string };

interface Lauf {
  titel: string;
  art: 'lektion' | 'test' | 'wiederholung';
  aufgaben: Aufgabe[];
  lektionId?: string;
  einheitId?: string;
}

interface Abschluss {
  titel: string;
  text?: string;
  punkte: number;
  e: SessionErgebnis;
}

// ---------- Freischaltung ----------

export function einheitFertig(s: LernState, u: Einheit): boolean {
  return u.lektionen.every((l) => s.lektionen[l.id]) || !!s.tests[u.id]?.bestanden;
}

export function einheitOffen(s: LernState, u: Einheit): boolean {
  const i = EINHEITEN.indexOf(u);
  return i <= 0 || einheitFertig(s, EINHEITEN[i - 1]);
}

function naechsteLektion(s: LernState): { u: Einheit; l: Einheit['lektionen'][number] } | null {
  for (const u of EINHEITEN) {
    if (!einheitOffen(s, u)) return null;
    const l = u.lektionen.find((x) => !s.lektionen[x.id]);
    if (l && !s.tests[u.id]?.bestanden) return { u, l };
  }
  return null;
}

/** Alle Einträge inkl. eigener Notizen */
export function eintragFuer(s: LernState, id: string): Eintrag | undefined {
  if (id.startsWith('notiz-')) {
    const n = s.notizen.find((x) => `notiz-${x.id}` === id);
    return n ? notizAlsEintrag(n) : undefined;
  }
  return eintragNachId(id);
}

// ---------- Ansicht ----------

export function LernenPage() {
  const s = useLern();
  const snack = useSnackbar();
  const [ansicht, setAnsicht] = useState<Ansicht>('start');
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [abschluss, setAbschluss] = useState<Abschluss | null>(null);
  const now = Date.now();
  const opt = { sprechen: s.einstellungen.sprechen, hoeren: s.einstellungen.hoeren && ttsVerfuegbar() };
  const rng = () => seededRng(Date.now() & 0xffffffff);

  const heute = s.punkte[tagKey(now)] ?? 0;
  const tageSerie = serie(s.aktiv, now);
  const wk = woche(s.punkte, now);
  const maxWoche = Math.max(s.einstellungen.tagesziel, ...wk.map((x) => x.punkte));
  // fällige/schwache Einträge plus eigene Notizen, die noch nie geübt wurden
  const faellig = [
    ...wiederholungsListe(s.staende, now),
    ...s.notizen.map((n) => `notiz-${n.id}`).filter((id) => !s.staende[id]),
  ].filter((id) => eintragFuer(s, id));
  const naechste = naechsteLektion(s);

  const gehe = (a: Ansicht) => {
    setAnsicht(a);
    window.scrollTo(0, 0);
  };

  const starteLektion = (u: Einheit, l: Einheit['lektionen'][number]) => {
    const pool = poolBis(EINHEITEN, u.nr);
    const bisher = u.lektionen.slice(0, u.lektionen.indexOf(l)).flatMap((x) => x.eintraege).map((id) => u.eintraege.find((e) => e.id === id)!);
    const wdh = faelligAus([...poolBis(EINHEITEN, u.nr - 1), ...bisher], s.staende, now);
    setLauf({ titel: l.titel, art: 'lektion', lektionId: l.id, einheitId: u.id, aufgaben: lektionAufgaben(u, l, pool, wdh, rng(), opt) });
  };
  const starteTest = (u: Einheit) => setLauf({ titel: `Test: ${u.titel}`, art: 'test', einheitId: u.id, aufgaben: testAufgaben(u, poolBis(EINHEITEN, u.nr), rng(), opt) });
  const starteWiederholung = (modus: WiederholModus, ids?: string[]) => {
    const es = (ids ?? faellig).map((id) => eintragFuer(s, id)).filter((x): x is Eintrag => !!x);
    if (!es.length) return snack('Gerade nichts zu wiederholen');
    const pool = [...poolBis(EINHEITEN, EINHEITEN.length), ...es];
    setLauf({ titel: 'Wiederholen', art: 'wiederholung', aufgaben: wiederholAufgaben(es, pool, rng(), modus, opt) });
  };

  const beendet = (e: SessionErgebnis) => {
    const l = lauf!;
    setLauf(null);
    verbuchen(e.items);
    let punkte: number = PUNKTE.wiederholung;
    let titel = 'Wiederholung abgeschlossen';
    let text: string | undefined;
    if (l.art === 'lektion') {
      punkte = PUNKTE.lektion;
      titel = 'Lektion abgeschlossen';
      setLern((x) => ({ ...x, lektionen: { ...x.lektionen, [l.lektionId!]: Date.now() } }));
    }
    if (l.art === 'test') {
      const ok = e.quote >= TEST_GRENZE;
      punkte = ok ? PUNKTE.test : PUNKTE.testNicht;
      titel = ok ? 'Test bestanden' : 'Test nicht bestanden';
      text = ok ? 'Die nächste Einheit ist freigeschaltet.' : `Zum Bestehen sind ${Math.round(TEST_GRENZE * 100)} % nötig. Die Lektionen der Einheit helfen dabei.`;
      setLern((x) => ({ ...x, tests: { ...x.tests, [l.einheitId!]: { bestanden: ok || !!x.tests[l.einheitId!]?.bestanden, quote: Math.max(e.quote, x.tests[l.einheitId!]?.quote ?? 0), datum: Date.now() } } }));
    }
    punkteGutschreiben(punkte);
    setAbschluss({ titel, text, punkte, e });
  };

  if (lauf) return <Session titel={lauf.titel} aufgaben={lauf.aufgaben} onEnde={beendet} onAbbruch={() => setLauf(null)} />;

  if (abschluss) {
    const ziel = s.einstellungen.tagesziel;
    const p = s.punkte[tagKey(Date.now())] ?? 0;
    return (
      <div className="ergebnis">
        <PageHeader title={abschluss.titel} />
        {abschluss.text && <p className="page-meta">{abschluss.text}</p>}
        <Section>
          <div className="row">
            <span className="row-main row-title">Punkte</span>
            <span className="row-value num">+{abschluss.punkte}</span>
          </div>
          {abschluss.e.bewertet > 0 && (
            <div className="row">
              <span className="row-main row-title">Richtig beim ersten Versuch</span>
              <span className="row-value num">
                {abschluss.e.richtig} von {abschluss.e.bewertet} ({Math.round(abschluss.e.quote * 100)} %)
              </span>
            </div>
          )}
          <div className="row">
            <span className="row-main row-title">Dauer</span>
            <span className="row-value num">{Math.max(1, Math.round(abschluss.e.dauerMs / 60000))} Min.</span>
          </div>
          <div className="row">
            <span className="row-main row-title">Tagesziel</span>
            <span className="row-value num">{p >= ziel ? 'erreicht' : `${p} von ${ziel}`}</span>
          </div>
        </Section>
        <div style={{ marginTop: 'var(--s6)' }}>
          <button className="btn primary block" onClick={() => setAbschluss(null)}>
            Weiter
          </button>
        </div>
      </div>
    );
  }

  const zurueck = () => gehe('start');
  if (ansicht === 'kyrillisch') return <KyrillischModulView modul={KYRILLISCH} zurueck={zurueck} />;
  if (ansicht === 'wortschatz') return <Wortschatz zurueck={zurueck} onUeben={(ids) => starteWiederholung('gemischt', ids)} />;
  if (ansicht === 'notizen') return <Notizen zurueck={zurueck} onUeben={(ids) => starteWiederholung('gemischt', ids)} />;
  if (ansicht === 'gespraech') return <GespraechVorbereiten zurueck={zurueck} />;
  if (ansicht === 'partner') return <MitPartner zurueck={zurueck} />;
  if (ansicht === 'checks') return <Checks zurueck={zurueck} />;
  if (ansicht === 'einstellungen') return <LernEinstellungenView zurueck={zurueck} />;
  if (typeof ansicht === 'object') {
    const u = EINHEITEN.find((x) => x.id === ansicht.einheit)!;
    return <EinheitView u={u} zurueck={zurueck} onLektion={starteLektion} onTest={starteTest} />;
  }

  const kyrFertig = Object.keys(s.kyrillisch).length;
  return (
    <>
      <PageHeader
        title="Serbisch"
        actions={
          <button className="icon-btn" onClick={() => gehe('einstellungen')} aria-label="Lern-Einstellungen">
            <Settings2 size={22} strokeWidth={1.75} />
          </button>
        }
      />

      <section className="section" style={{ marginTop: 'var(--s2)' }}>
        <div className="group">
          <div className="lern-stats">
            <div className="lern-stat">
              <div className="lern-stat-wert">
                {heute}
                <span className="lern-stat-label"> / {s.einstellungen.tagesziel}</span>
              </div>
              <div className="lern-stat-label">Punkte heute</div>
            </div>
            <div className="lern-stat">
              <div className="lern-stat-wert">{tageSerie}</div>
              <div className="lern-stat-label">{tageSerie === 1 ? 'Tag in Folge' : 'Tage in Folge'}</div>
            </div>
            <div className="lern-stat">
              <div className="lern-stat-wert">{Object.values(s.staende).filter((x) => x.richtig > 0).length}</div>
              <div className="lern-stat-label">Wörter gelernt</div>
            </div>
          </div>
          <div className="ziel-balken" aria-hidden>
            <span style={{ width: `${Math.min(100, (heute / s.einstellungen.tagesziel) * 100)}%` }} />
          </div>
          <div className="woche" aria-label="Punkte der letzten sieben Tage">
            {wk.map((d, i) => (
              <div key={d.tag} className={`woche-tag${i === 6 ? ' heute' : ''}`} title={`${d.punkte} Punkte`}>
                <div className="woche-balken">
                  <span style={{ height: `${(d.punkte / maxWoche) * 100}%` }} />
                </div>
                {d.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      {naechste && (
        <div style={{ marginTop: 'var(--s4)' }}>
          <button className="btn primary block" onClick={() => starteLektion(naechste.u, naechste.l)}>
            Weiterlernen: {naechste.l.titel}
          </button>
        </div>
      )}

      <Section title="Üben">
        <button className="row inset" onClick={() => (faellig.length ? starteWiederholung('gemischt') : snack('Gerade nichts zu wiederholen'))}>
          <RotateCcw size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Wiederholen</span>
          <span className="row-value">{faellig.length || ''}</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
        {faellig.length > 0 && s.einstellungen.sprechen && (
          <button className="row inset" onClick={() => starteWiederholung('sprechen')}>
            <MessagesSquare size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
            <span className="row-main row-title">Nur Sprechen wiederholen</span>
            <ChevronRight size={18} className="row-chevron" aria-hidden />
          </button>
        )}
        <button className="row inset" onClick={() => gehe('gespraech')}>
          <MessagesSquare size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Gespräch vorbereiten</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
        <button className="row inset" onClick={() => gehe('partner')}>
          <Users size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Mit Partner üben</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
      </Section>

      <Section title="Sammlung">
        <button className="row inset" onClick={() => gehe('wortschatz')}>
          <BookOpen size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Wortschatz</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
        <button className="row inset" onClick={() => gehe('notizen')}>
          <NotebookPen size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Eigene Notizen</span>
          <span className="row-value">{s.notizen.length || ''}</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
        <button className="row inset" onClick={() => gehe('checks')}>
          <ClipboardCheck size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <span className="row-main row-title">Fortschritts-Check</span>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
      </Section>

      <Section title="Schrift">
        <button className="row" onClick={() => gehe('kyrillisch')}>
          <span className="lektion-status" style={kyrFertig >= KYRILLISCH.gruppen.length ? { background: 'var(--pos)', borderColor: 'var(--pos)', color: '#fff' } : undefined}>
            {kyrFertig >= KYRILLISCH.gruppen.length && <Check size={16} strokeWidth={2.5} />}
          </span>
          <div className="row-main">
            <div className="row-title">Kyrillische Schrift</div>
            <div className="row-sub">
              {kyrFertig} von {KYRILLISCH.gruppen.length} Gruppen · empfohlen zu Beginn
            </div>
          </div>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
      </Section>

      {EINHEITEN.length === 0 && (
        <Section title="Lernpfad">
          <Empty title="Keine Inhalte gefunden" text="Die Lerninhalte liegen in content/serbisch." />
        </Section>
      )}
      {STUFEN.map((st) => {
        const liste = EINHEITEN.filter((u) => (u.stufe ?? 'A1') === st.id);
        if (!liste.length) return null;
        const fertigeAnzahl = liste.filter((u) => einheitFertig(s, u)).length;
        return (
          <Section key={st.id} title={st.titel} action={<span className="section-title" style={{ fontWeight: 400 }}>{fertigeAnzahl} von {liste.length}</span>}>
            {liste.map((u) => {
              const offen = einheitOffen(s, u);
              const fertig = einheitFertig(s, u);
              const done = u.lektionen.filter((l) => s.lektionen[l.id]).length;
              const aktiv = offen && !fertig;
              return (
                <button key={u.id} className={`row pfad-einheit${fertig ? ' fertig' : aktiv ? ' aktiv' : ''}${offen ? '' : ' gesperrt'}`} onClick={() => (offen ? gehe({ einheit: u.id }) : snack('Wird nach der vorherigen Einheit freigeschaltet'))} aria-disabled={!offen}>
                  <span className="einheit-nr">{fertig ? <Check size={16} strokeWidth={2.5} /> : offen ? u.nr : <Lock size={14} strokeWidth={2} />}</span>
                  <div className="row-main">
                    <div className="row-title">{u.titel}</div>
                    <div className="row-sub">
                      {done} von {u.lektionen.length} Lektionen{s.tests[u.id]?.bestanden ? ' · Test bestanden' : ''}
                    </div>
                    {offen && !fertig && (
                      <div className="mini-balken">
                        <span style={{ width: `${(done / u.lektionen.length) * 100}%` }} />
                      </div>
                    )}
                  </div>
                  <ChevronRight size={18} className="row-chevron" aria-hidden />
                </button>
              );
            })}
          </Section>
        );
      })}
    </>
  );
}

function EinheitView({ u, zurueck, onLektion, onTest }: { u: Einheit; zurueck: () => void; onLektion: (u: Einheit, l: Einheit['lektionen'][number]) => void; onTest: (u: Einheit) => void }) {
  const s = useLern();
  const naechsteIdx = u.lektionen.findIndex((l) => !s.lektionen[l.id]);
  const test = s.tests[u.id];
  const review = u.eintraege.filter((e) => e.needs_review).length;
  return (
    <>
      <button className="back" onClick={zurueck}>
        <ChevronRight size={22} style={{ transform: 'rotate(180deg)' }} aria-hidden />
        Serbisch
      </button>
      <PageHeader title={u.titel} meta={`${u.beschreibung} ${u.eintraege.length} Wörter und Sätze.`} />
      <Section title="Lektionen">
        {u.lektionen.map((l, i) => {
          const fertig = !!s.lektionen[l.id];
          const offen = fertig || i === naechsteIdx || !!test?.bestanden;
          return (
            <button key={l.id} className={`row${offen ? '' : ' gesperrt'}`} disabled={!offen} onClick={() => onLektion(u, l)}>
              <span className={`lektion-status${fertig ? ' fertig' : i === naechsteIdx ? ' naechste' : ''}`}>{fertig && <Check size={16} strokeWidth={2.5} />}</span>
              <div className="row-main">
                <div className="row-title">
                  {i + 1}. {l.titel}
                </div>
                <div className="row-sub">{l.eintraege.length} neue Wörter{fertig ? ' · wiederholen möglich' : ''}</div>
              </div>
              {offen ? <ChevronRight size={18} className="row-chevron" aria-hidden /> : <Lock size={16} className="row-chevron" aria-hidden />}
            </button>
          );
        })}
      </Section>
      <Section title="Einheitentest" foot={naechsteIdx === -1 || test?.bestanden ? undefined : 'Der Test kann vorgezogen werden. Mit 80 % gilt die Einheit als abgeschlossen.'}>
        <button className="row" onClick={() => onTest(u)}>
          <ClipboardCheck size={20} strokeWidth={1.5} className="row-icon" aria-hidden />
          <div className="row-main">
            <div className="row-title">{test?.bestanden ? 'Test wiederholen' : 'Test starten'}</div>
            <div className="row-sub">{test ? `Bestes Ergebnis ${Math.round(test.quote * 100)} %` : '17 Aufgaben aus der ganzen Einheit'}</div>
          </div>
          <ChevronRight size={18} className="row-chevron" aria-hidden />
        </button>
      </Section>
      {review > 0 && <p className="section-foot">{review} Einträge dieser Einheit sind als „zu prüfen“ markiert. Bitte mit Muttersprachlern abgleichen.</p>}
    </>
  );
}
