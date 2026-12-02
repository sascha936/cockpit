/**
 * Lektionsablauf: eine Aufgabe nach der anderen, Prüfen → Rückmeldung → Weiter.
 * Falsch beantwortete Aufgaben kommen am Ende der Lektion noch einmal (einmalig).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mic, Pause, Play, Square, Turtle, Volume2, X } from 'lucide-react';
import {
  ausspracheHilfe,
  deText,
  mischen,
  pruefen,
  sprechVergleich,
  zaehltAlsRichtig,
  type Aufgabe,
  type DialogZeile,
} from '../../../shared/src/lernen';
import { Bild } from './icons';
import { abspielen, aufnahmeVerfuegbar, aufnehmen, erkennen, erkennungVerfuegbar, type Aufnahme, type ErkennungHandle } from './speech';
import { useLern, useSchrift } from './store';

export interface Rueckmeldung {
  richtig: boolean;
  /** Lösung auf Serbisch (lateinisch) */
  sr?: string;
  /** Lösung auf Deutsch */
  de?: string;
  hinweis?: string;
  /** Bewertung pro Eintrag (Wiederholungslogik); leer = keine Bewertung */
  items: { id: string; richtig: boolean }[];
}

export interface SessionErgebnis {
  bewertet: number;
  richtig: number;
  quote: number;
  dauerMs: number;
  items: { id: string; richtig: boolean }[];
}

// ---------- kleine Bausteine ----------

function PlayButtons({ text, audio, gross }: { text: string; audio?: string; gross?: boolean }) {
  const [laeuft, setLaeuft] = useState<'n' | 'l' | null>(null);
  const play = async (langsam: boolean) => {
    setLaeuft(langsam ? 'l' : 'n');
    await abspielen(text, audio, langsam);
    setLaeuft(null);
  };
  return (
    <div className="play-row">
      <button type="button" className={`play-btn${gross ? ' gross' : ''}`} onClick={() => play(false)} aria-label="Anhören">
        {laeuft === 'n' ? <Pause size={gross ? 28 : 20} strokeWidth={1.75} /> : <Volume2 size={gross ? 28 : 20} strokeWidth={1.75} />}
      </button>
      <button type="button" className="play-btn klein" onClick={() => play(true)} aria-label="Langsam anhören">
        <Turtle size={18} strokeWidth={1.75} />
      </button>
    </div>
  );
}

function useAutoplay(text: string, audio?: string, aktiv = true) {
  const s = useLern();
  useEffect(() => {
    if (aktiv && s.einstellungen.audioAuto) abspielen(text, audio);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Frage({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <div className="ex-frage">
      <p className="ex-label">{label}</p>
      {children}
    </div>
  );
}

// ---------- Übungen ----------

function Karte({ a }: { a: Extract<Aufgabe, { art: 'karte' }> }) {
  const sr = useSchrift();
  const e = a.eintrag;
  useAutoplay(e.sr, e.audio);
  return (
    <>
      <Frage label="Neu">
        <div className="karte-kopf">
          {e.bild && (
            <span className="karte-bild">
              <Bild name={e.bild} size={36} />
            </span>
          )}
          <div className="row-main">
            <div className="big-sr">{sr(e.sr, e.cyr)}</div>
            <div className="aussprache">[{e.aussprache}]</div>
          </div>
          <PlayButtons text={e.sr} audio={e.audio} />
        </div>
        <div className="karte-de">{e.de.split('|').join(' · ')}</div>
      </Frage>
      <div className="group karte-bsp">
        <div className="row">
          <div className="row-main">
            <div className="row-title">{sr(e.bsp.sr, e.bsp.cyr)}</div>
            <div className="row-sub">{e.bsp.de}</div>
          </div>
          <button type="button" className="icon-btn" onClick={() => abspielen(e.bsp.sr)} aria-label="Beispiel anhören">
            <Volume2 size={20} strokeWidth={1.75} />
          </button>
        </div>
        {e.hinweis && (
          <div className="row">
            <div className="row-sub" style={{ marginTop: 0 }}>
              {e.hinweis}
            </div>
          </div>
        )}
      </div>
      {e.needs_review && <p className="section-foot">Dieser Eintrag ist noch nicht von Muttersprachlern geprüft.</p>}
    </>
  );
}

function Auswahl({ a, wert, setWert, gesperrt }: { a: Extract<Aufgabe, { art: 'auswahl' }>; wert: string | null; setWert: (v: string) => void; gesperrt: boolean }) {
  const sr = useSchrift();
  const e = a.eintrag;
  useAutoplay(e.sr, e.audio, a.richtung === 'sr-de');
  const mitBild = a.richtung === 'de-sr' && a.optionen.filter((o) => o.bild).length >= 3;
  return (
    <>
      {a.richtung === 'sr-de' ? (
        <Frage label="Was bedeutet das?">
          <div className="frage-zeile">
            <span className="big-sr">{sr(e.sr, e.cyr)}</span>
            <PlayButtons text={e.sr} audio={e.audio} />
          </div>
        </Frage>
      ) : (
        <Frage label="Wähle die richtige Übersetzung">
          <div className="big-de">{deText(e)}</div>
        </Frage>
      )}
      <div className={mitBild ? 'opt-grid' : 'opt-list'} role="radiogroup">
        {a.optionen.map((o) => {
          const text = a.richtung === 'de-sr' ? sr(o.text) : o.text;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={wert === o.text}
              disabled={gesperrt}
              className={`opt${wert === o.text ? ' gewaehlt' : ''}${mitBild ? ' mit-bild' : ''}`}
              onClick={() => {
                setWert(o.text);
                if (a.richtung === 'de-sr') abspielen(o.text);
              }}
            >
              {mitBild && <Bild name={o.bild} size={40} />}
              <span>{text}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Hoeren({ a, wert, setWert, gesperrt }: { a: Extract<Aufgabe, { art: 'hoeren' }>; wert: string | null; setWert: (v: string) => void; gesperrt: boolean }) {
  const sr = useSchrift();
  useAutoplay(a.sr, a.eintrag.audio);
  return (
    <>
      <Frage label="Was hörst du?">
        <PlayButtons text={a.sr} audio={a.eintrag.typ === 'wort' ? a.eintrag.audio : undefined} gross />
      </Frage>
      <div className="opt-list" role="radiogroup">
        {a.optionen.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={wert === o} disabled={gesperrt} className={`opt${wert === o ? ' gewaehlt' : ''}`} onClick={() => setWert(o)}>
            {sr(o)}
          </button>
        ))}
      </div>
    </>
  );
}

function Diktat({ a, wert, setWert, gesperrt }: { a: Extract<Aufgabe, { art: 'diktat' }>; wert: string | null; setWert: (v: string) => void; gesperrt: boolean }) {
  useAutoplay(a.sr, a.eintrag.audio);
  return (
    <>
      <Frage label="Schreib, was du hörst">
        <PlayButtons text={a.sr} audio={a.eintrag.audio} gross />
      </Frage>
      <div className="group">
        <label className="field">
          <span className="field-label">Serbisch (Akzente optional)</span>
          <input value={wert ?? ''} onChange={(e) => setWert(e.target.value)} disabled={gesperrt} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Antwort" />
        </label>
      </div>
    </>
  );
}

function Bausteine({ a, wert, setWert, gesperrt }: { a: Extract<Aufgabe, { art: 'bausteine' }>; wert: string[] | null; setWert: (v: string[]) => void; gesperrt: boolean }) {
  const sr = useSchrift();
  const gewaehlt = wert ?? [];
  // Index-basiert, damit doppelte Wörter funktionieren
  const [idx, setIdx] = useState<number[]>([]);
  useEffect(() => setIdx([]), [a.key]);
  const setze = (n: number[]) => {
    setIdx(n);
    setWert(n.map((i) => a.bausteine[i]));
  };
  const zeig = (t: string) => (a.richtung === 'de-sr' ? sr(t) : t);
  useAutoplay(a.quelleSr, undefined, a.richtung === 'sr-de');
  return (
    <>
      <Frage label={a.richtung === 'sr-de' ? 'Übersetze ins Deutsche' : 'Übersetze ins Serbische'}>
        <div className="frage-zeile">
          <span className="big-satz">{a.richtung === 'sr-de' ? sr(a.quelle) : a.quelle}</span>
          {a.richtung === 'sr-de' && <PlayButtons text={a.quelleSr} />}
        </div>
      </Frage>
      <div className="tile-antwort" aria-label="Deine Antwort">
        {idx.map((i, pos) => (
          <button key={`${i}-${pos}`} type="button" className="tile" disabled={gesperrt} onClick={() => setze(idx.filter((_, p) => p !== pos))}>
            {zeig(a.bausteine[i])}
          </button>
        ))}
        {!gewaehlt.length && <span className="tile-platzhalter">Wörter antippen</span>}
      </div>
      <div className="tile-pool">
        {a.bausteine.map((t, i) => (
          <button key={i} type="button" className={`tile${idx.includes(i) ? ' benutzt' : ''}`} disabled={gesperrt || idx.includes(i)} onClick={() => setze([...idx, i])}>
            {zeig(t)}
          </button>
        ))}
      </div>
    </>
  );
}

function Luecke({ a, wert, setWert, gesperrt }: { a: Extract<Aufgabe, { art: 'luecke' }>; wert: string | null; setWert: (v: string) => void; gesperrt: boolean }) {
  const sr = useSchrift();
  return (
    <>
      <Frage label="Ergänze den Satz">
        <div className="big-satz">
          {sr(a.vor)}
          <span className={`luecke${wert ? ' voll' : ''}`}>{wert ? sr(wert) : ' '}</span>
          {sr(a.nach)}
        </div>
        <p className="row-sub">{a.de}</p>
      </Frage>
      <div className="tile-pool">
        {a.optionen.map((o) => (
          <button key={o} type="button" className={`tile${wert === o ? ' gewaehlt' : ''}`} disabled={gesperrt} onClick={() => setWert(o)}>
            {sr(o)}
          </button>
        ))}
      </div>
    </>
  );
}

function Paare({ a, onFertig }: { a: Extract<Aufgabe, { art: 'paare' }>; onFertig: (r: Rueckmeldung) => void }) {
  const sr = useSchrift();
  const links = useMemo(() => mischen(a.paare, Math.random), [a.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const rechts = useMemo(() => mischen(a.paare, Math.random), [a.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const [l, setL] = useState<string | null>(null);
  const [r, setR] = useState<string | null>(null);
  const [fertig, setFertig] = useState<Set<string>>(new Set());
  const [fehler, setFehler] = useState<Set<string>>(new Set());
  const [blink, setBlink] = useState<string | null>(null);

  useEffect(() => {
    if (!l || !r) return;
    if (l === r) {
      const f = new Set(fertig).add(l);
      setFertig(f);
      if (f.size === a.paare.length) onFertig({ richtig: fehler.size === 0, items: a.paare.map((p) => ({ id: p.id, richtig: !fehler.has(p.id) })) });
    } else {
      setFehler((x) => new Set(x).add(l));
      setBlink(`${l}|${r}`);
      window.setTimeout(() => setBlink(null), 450);
    }
    setL(null);
    setR(null);
  }, [l, r]); // eslint-disable-line react-hooks/exhaustive-deps

  const cls = (seite: 'l' | 'r', id: string) =>
    `opt paar${fertig.has(id) ? ' erledigt' : ''}${(seite === 'l' ? l : r) === id ? ' gewaehlt' : ''}${blink && blink.split('|')[seite === 'l' ? 0 : 1] === id ? ' falsch' : ''}`;
  return (
    <>
      <Frage label="Finde die Paare" />
      <div className="paare">
        <div className="paare-spalte">
          {links.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={fertig.has(p.id)}
              className={cls('l', p.id)}
              onClick={() => {
                setL(p.id);
                abspielen(p.sr);
              }}
            >
              {sr(p.sr)}
            </button>
          ))}
        </div>
        <div className="paare-spalte">
          {rechts.map((p) => (
            <button key={p.id} type="button" disabled={fertig.has(p.id)} className={cls('r', p.id)} onClick={() => setR(p.id)}>
              {p.de}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function Sprechen({ a, onFertig, onNichtSprechen }: { a: Extract<Aufgabe, { art: 'sprechen' }>; onFertig: (r: Rueckmeldung) => void; onNichtSprechen: () => void }) {
  const s = useLern();
  const sr = useSchrift();
  const e = a.eintrag;
  const [aufgedeckt, setAufgedeckt] = useState(a.modus === 'nachsprechen');
  const [hoert, setHoert] = useState(false);
  const [erkannt, setErkannt] = useState<{ woerter: { wort: string; ok: boolean }[]; anteil: number; text: string } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [aufn, setAufn] = useState<Aufnahme | null>(null);
  const [eigene, setEigene] = useState<string | null>(null);
  const handle = useRef<ErkennungHandle | null>(null);
  useAutoplay(a.sr, a.modus === 'nachsprechen' ? undefined : e.audio, a.modus === 'nachsprechen');
  useEffect(() => () => handle.current?.stop(), []);

  const starteErkennung = () => {
    setFehler(null);
    setHoert(true);
    handle.current = erkennen(
      s.einstellungen.erkennung,
      (alt) => {
        const best = alt.map((t) => ({ ...sprechVergleich(t, a.sr), text: t })).sort((x, y) => y.anteil - x.anteil)[0];
        setErkannt(best);
        setAufgedeckt(true);
        abspielen(a.sr);
      },
      (m) => setFehler(m),
      () => setHoert(false),
    );
    if (!handle.current) setHoert(false);
  };

  const toggleAufnahme = async () => {
    if (aufn) {
      const url = await aufn.stop();
      setAufn(null);
      if (url) {
        setEigene(url);
        if (!aufgedeckt) {
          setAufgedeckt(true);
          abspielen(a.sr);
        }
      }
      return;
    }
    try {
      setFehler(null);
      setAufn(await aufnehmen());
    } catch {
      setFehler('Mikrofon nicht erlaubt. In den iPhone-Einstellungen freigeben.');
    }
  };

  const fertig = (ok: boolean) => onFertig({ richtig: ok, sr: a.sr, items: [{ id: e.id, richtig: ok }], ...(erkannt && !ok ? { hinweis: `Erkannt: „${erkannt.text}“` } : {}) });

  return (
    <>
      <Frage label={a.modus === 'uebersetzen' ? 'Sag es auf Serbisch' : 'Hör zu und sprich nach'}>
        {a.modus === 'uebersetzen' ? <div className="big-de">{a.de}</div> : null}
        {aufgedeckt && (
          <div className="frage-zeile" style={{ marginTop: 'var(--s3)' }}>
            <div className="row-main">
              <div className="big-satz">
                {erkannt
                  ? erkannt.woerter.map((w, i) => (
                      <span key={i} className={w.ok ? 'wort-ok' : 'wort-fehlt'}>
                        {sr(w.wort)}{' '}
                      </span>
                    ))
                  : sr(a.sr)}
              </div>
              <div className="aussprache">[{ausspracheHilfe(a.sr)}]</div>
              {a.modus === 'nachsprechen' && <div className="row-sub">{a.de}</div>}
            </div>
            <PlayButtons text={a.sr} />
          </div>
        )}
      </Frage>

      <div className="sprech-aktionen">
        {erkennungVerfuegbar() && (
          <button type="button" className={`sprech-btn${hoert ? ' aktiv' : ''}`} onClick={() => (hoert ? handle.current?.stop() : starteErkennung())}>
            <Mic size={28} strokeWidth={1.75} />
            <span>{hoert ? 'Hört zu …' : 'Sprechen'}</span>
          </button>
        )}
        {aufnahmeVerfuegbar() && (
          <button type="button" className={`sprech-btn sekundaer${aufn ? ' aktiv' : ''}`} onClick={toggleAufnahme}>
            {aufn ? <Square size={24} strokeWidth={1.75} /> : <Mic size={24} strokeWidth={1.5} />}
            <span>{aufn ? 'Aufnahme beenden' : eigene ? 'Neu aufnehmen' : 'Aufnehmen'}</span>
          </button>
        )}
        {eigene && (
          <button type="button" className="sprech-btn sekundaer" onClick={() => new Audio(eigene).play()}>
            <Play size={24} strokeWidth={1.5} />
            <span>Eigene Aufnahme</span>
          </button>
        )}
      </div>
      {fehler && <p className="section-foot" style={{ color: 'var(--neg)' }}>{fehler}</p>}
      {erkannt && (
        <p className="section-foot">
          {Math.round(erkannt.anteil * 100)} % der Wörter erkannt. Die Erkennung bewertet Wörter, nicht die Betonung.
        </p>
      )}

      <div className="sprech-bewertung">
        {!aufgedeckt ? (
          <button
            type="button"
            className="btn block"
            onClick={() => {
              setAufgedeckt(true);
              abspielen(a.sr, e.audio);
            }}
          >
            Lösung zeigen
          </button>
        ) : (
          <div className="zwei">
            <button type="button" className="btn block" onClick={() => fertig(false)}>
              Noch nicht
            </button>
            <button type="button" className="btn primary block" onClick={() => fertig(true)}>
              Konnte ich
            </button>
          </div>
        )}
        <button type="button" className="btn plain block" onClick={onNichtSprechen}>
          Gerade nicht sprechen
        </button>
      </div>
    </>
  );
}

function DialogUebung({ a, onFertig }: { a: Extract<Aufgabe, { art: 'dialog' }>; onFertig: (r: Rueckmeldung) => void }) {
  const sr = useSchrift();
  const s = useLern();
  const zeilen = a.dialog.zeilen;
  const [pos, setPos] = useState(0);
  const [wahl, setWahl] = useState<Record<number, string>>({});
  const [falsch, setFalsch] = useState(0);
  const ende = useRef<HTMLDivElement>(null);
  const optionen = useMemo(
    () => zeilen.map((z) => (z.wer === 'ich' ? mischen([z.sr, ...(z.falsch ?? [])], Math.random) : [])),
    [a.key], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    const z = zeilen[pos];
    if (z?.wer === 'a') {
      if (s.einstellungen.audioAuto) abspielen(z.sr);
    }
    ende.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [pos]); // eslint-disable-line react-hooks/exhaustive-deps

  const weiter = () => {
    if (pos + 1 >= zeilen.length) {
      const ich = zeilen.filter((z) => z.wer === 'ich').length;
      onFertig({ richtig: falsch === 0, hinweis: falsch ? `${ich - falsch} von ${ich} Antworten passend` : undefined, items: [] });
    } else setPos(pos + 1);
  };

  const zeile = (z: DialogZeile, i: number) => {
    if (z.wer === 'a')
      return (
        <div key={i} className="bubble gegenueber">
          <div className="bubble-sr">{sr(z.sr)}</div>
          <div className="bubble-de">{z.de}</div>
          <button type="button" className="icon-btn" onClick={() => abspielen(z.sr)} aria-label="Anhören" style={{ width: 32, height: 32 }}>
            <Volume2 size={16} strokeWidth={1.75} />
          </button>
        </div>
      );
    const gewaehlt = wahl[i];
    if (!gewaehlt && i === pos)
      return (
        <div key={i} className="opt-list">
          {optionen[i].map((o) => (
            <button
              key={o}
              type="button"
              className="opt"
              onClick={() => {
                setWahl({ ...wahl, [i]: o });
                if (o !== z.sr) setFalsch((f) => f + 1);
                abspielen(z.sr);
              }}
            >
              {sr(o)}
            </button>
          ))}
        </div>
      );
    return (
      <div key={i} className={`bubble ich${gewaehlt && gewaehlt !== z.sr ? ' korrigiert' : ''}`}>
        {gewaehlt && gewaehlt !== z.sr && <div className="bubble-falsch">{sr(gewaehlt)}</div>}
        <div className="bubble-sr">{sr(z.sr)}</div>
        <div className="bubble-de">{z.de}</div>
      </div>
    );
  };

  const wartet = zeilen[pos]?.wer === 'ich' && !wahl[pos];
  return (
    <>
      <Frage label={`Gespräch: ${a.dialog.titel}`} />
      <div className="dialog">
        {zeilen.slice(0, pos + 1).map(zeile)}
        <div ref={ende} />
      </div>
      {!wartet && (
        <button type="button" className="btn primary block" onClick={weiter} style={{ marginTop: 'var(--s4)' }}>
          {pos + 1 >= zeilen.length ? 'Gespräch beenden' : 'Weiter'}
        </button>
      )}
    </>
  );
}

// ---------- Auswertung einfacher Aufgaben ----------

type Wert = string | string[] | null;

function auswerten(a: Aufgabe, w: Wert): Rueckmeldung {
  switch (a.art) {
    case 'auswahl': {
      const ok = w === a.loesung;
      return { richtig: ok, sr: a.eintrag.sr, de: deText(a.eintrag), items: [{ id: a.eintrag.id, richtig: ok }] };
    }
    case 'hoeren': {
      const ok = w === a.loesung;
      return { richtig: ok, sr: a.loesung, de: a.eintrag.typ === 'wort' ? deText(a.eintrag) : a.eintrag.bsp.de, items: [{ id: a.eintrag.id, richtig: ok }] };
    }
    case 'diktat': {
      const r = pruefen(String(w ?? ''), a.loesung);
      const ok = zaehltAlsRichtig(r.ergebnis);
      return {
        richtig: ok,
        sr: a.loesung,
        de: deText(a.eintrag),
        hinweis: r.ergebnis === 'akzent' ? 'Richtig, achte auf die Sonderzeichen.' : r.ergebnis === 'tippfehler' ? 'Richtig, mit kleinem Tippfehler.' : undefined,
        items: [{ id: a.eintrag.id, richtig: ok }],
      };
    }
    case 'bausteine': {
      const antwort = (Array.isArray(w) ? w : []).join(' ');
      const varianten = a.loesung === deText(a.eintrag) ? a.eintrag.de : a.loesung;
      const r = pruefen(antwort, varianten);
      const ok = zaehltAlsRichtig(r.ergebnis);
      return a.richtung === 'de-sr'
        ? { richtig: ok, sr: a.loesung, de: a.quelle, items: [{ id: a.eintrag.id, richtig: ok }] }
        : { richtig: ok, sr: a.quelleSr, de: a.loesung, items: [{ id: a.eintrag.id, richtig: ok }] };
    }
    case 'luecke': {
      const ok = w === a.loesung;
      return { richtig: ok, sr: a.satzSr, de: a.de, items: [{ id: a.eintrag.id, richtig: ok }] };
    }
    default:
      return { richtig: true, items: [] };
  }
}

function antwortVollstaendig(a: Aufgabe, w: Wert): boolean {
  if (a.art === 'bausteine') return Array.isArray(w) && w.length > 0;
  return typeof w === 'string' && w.trim().length > 0;
}

// ---------- Ablauf ----------

export function Session({
  titel,
  aufgaben,
  onEnde,
  onAbbruch,
}: {
  titel: string;
  aufgaben: Aufgabe[];
  onEnde: (e: SessionErgebnis) => void;
  onAbbruch: () => void;
}) {
  const sr = useSchrift();
  const [queue, setQueue] = useState<Aufgabe[]>(aufgaben);
  const [pos, setPos] = useState(0);
  const [wert, setWert] = useState<Wert>(null);
  const [rm, setRm] = useState<Rueckmeldung | null>(null);
  const [ohneSprechen, setOhneSprechen] = useState(false);
  const [frageAbbruch, setFrageAbbruch] = useState(false);
  const erste = useRef(new Map<string, Rueckmeldung>());
  const wiederholt = useRef(new Set<string>());
  const start = useRef(Date.now());
  const original = useRef(new Map<string, string>()); // Wiederholungs-Key → Original-Key

  const a = queue[pos];


  // Aufgaben ohne Sprechen überspringen, wenn „Gerade nicht sprechen“
  useEffect(() => {
    if (a && ohneSprechen && a.art === 'sprechen') weiter(true);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!a) return null;

  const zeigeRueckmeldung = (r: Rueckmeldung) => {
    const k = original.current.get(a.key) ?? a.key;
    if (!erste.current.has(k) && a.art !== 'karte') erste.current.set(k, r);
    setRm(r);
  };

  function weiter(ueberspringen = false) {
    let q = queue;
    if (!ueberspringen && rm && !rm.richtig && a.art !== 'dialog' && !wiederholt.current.has(a.key) && !original.current.has(a.key)) {
      wiederholt.current.add(a.key);
      const kopie = { ...a, key: `${a.key}-w` } as Aufgabe;
      original.current.set(kopie.key, a.key);
      q = [...queue, kopie];
      setQueue(q);
    }
    if (a.art === 'karte' && !erste.current.has(a.key)) erste.current.set(a.key, { richtig: true, items: [] });
    if (pos + 1 >= q.length) {
      const bewertet = [...erste.current.entries()].filter(([k]) => !k.startsWith('k-'));
      const items = bewertet.flatMap(([, r]) => r.items);
      const ok = bewertet.filter(([, r]) => r.richtig).length;
      onEnde({ bewertet: bewertet.length, richtig: ok, quote: bewertet.length ? ok / bewertet.length : 1, dauerMs: Date.now() - start.current, items });
      return;
    }
    setWert(null);
    setRm(null);
    setPos(pos + 1);
  }

  const einfach = ['auswahl', 'hoeren', 'diktat', 'bausteine', 'luecke'].includes(a.art);
  const gesperrt = !!rm;
  const fortschritt = Math.min(1, (pos + (rm || a.art === 'karte' ? 1 : 0)) / Math.max(1, queue.length));

  return (
    <div className="lesson" role="dialog" aria-modal="true" aria-label={titel}>
      <div className="lesson-top">
        <button type="button" className="icon-btn muted" aria-label="Beenden" onClick={() => setFrageAbbruch(true)}>
          <X size={24} strokeWidth={1.75} />
        </button>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fortschritt * 100)}>
          <span style={{ width: `${fortschritt * 100}%` }} />
        </div>
      </div>

      <div className="lesson-body" key={a.key}>
        {a.art === 'karte' && <Karte a={a} />}
        {a.art === 'auswahl' && <Auswahl a={a} wert={wert as string | null} setWert={setWert} gesperrt={gesperrt} />}
        {a.art === 'hoeren' && <Hoeren a={a} wert={wert as string | null} setWert={setWert} gesperrt={gesperrt} />}
        {a.art === 'diktat' && <Diktat a={a} wert={wert as string | null} setWert={setWert} gesperrt={gesperrt} />}
        {a.art === 'bausteine' && <Bausteine a={a} wert={wert as string[] | null} setWert={setWert} gesperrt={gesperrt} />}
        {a.art === 'luecke' && <Luecke a={a} wert={wert as string | null} setWert={setWert} gesperrt={gesperrt} />}
        {a.art === 'paare' && !rm && <Paare a={a} onFertig={zeigeRueckmeldung} />}
        {a.art === 'sprechen' && !rm && <Sprechen a={a} onFertig={zeigeRueckmeldung} onNichtSprechen={() => setOhneSprechen(true)} />}
        {a.art === 'dialog' && !rm && <DialogUebung a={a} onFertig={zeigeRueckmeldung} />}
        {rm && (a.art === 'paare' || a.art === 'sprechen' || a.art === 'dialog') && (
          <Frage label={a.art === 'paare' ? 'Paare' : a.art === 'dialog' ? 'Gespräch' : 'Sprechen'}>
            {rm.sr && <div className="big-satz">{sr(rm.sr)}</div>}
          </Frage>
        )}
      </div>

      {(rm || a.art === 'karte' || einfach) && (
      <div className={`lesson-foot${rm ? (rm.richtig ? ' ok' : ' nok') : ''}`}>
        {rm && (
          <div className="feedback" role="status">
            <div className="feedback-titel">
              {rm.richtig ? <Check size={20} strokeWidth={2.25} aria-hidden /> : null}
              {rm.richtig ? (a.art === 'paare' || a.art === 'dialog' ? 'Erledigt' : 'Richtig') : a.art === 'paare' ? 'Mit Fehlern' : a.art === 'dialog' ? 'Erledigt' : 'Richtige Lösung'}
            </div>
            {!rm.richtig && rm.sr && a.art !== 'sprechen' && <div className="feedback-sr">{sr(rm.sr)}</div>}
            {!rm.richtig && rm.de && <div className="feedback-de">{rm.de}</div>}
            {rm.hinweis && <div className="feedback-de">{rm.hinweis}</div>}
          </div>
        )}
        {a.art === 'karte' ? (
          <button type="button" className="btn primary block" onClick={() => weiter()}>
            Weiter
          </button>
        ) : rm ? (
          <button type="button" className="btn primary block" onClick={() => weiter()}>
            Weiter
          </button>
        ) : einfach ? (
          <button type="button" className="btn primary block" disabled={!antwortVollstaendig(a, wert)} onClick={() => zeigeRueckmeldung(auswerten(a, wert))}>
            Prüfen
          </button>
        ) : null}
      </div>
      )}

      {frageAbbruch && (
        <>
          <div className="scrim" onClick={() => setFrageAbbruch(false)} />
          <div className="confirm" role="alertdialog" aria-label="Lektion beenden">
            <p className="row-title strong">Lektion beenden?</p>
            <p className="row-sub">Der Fortschritt dieser Lektion wird nicht gespeichert.</p>
            <div className="zwei" style={{ marginTop: 'var(--s4)' }}>
              <button type="button" className="btn block" onClick={() => setFrageAbbruch(false)}>
                Weiterlernen
              </button>
              <button type="button" className="btn block destructive" onClick={onAbbruch}>
                Beenden
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
