import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ausspracheHilfe, bewerten, cyrillicToLatin, istFaellig, istSchwach, latinToCyrillic, lektionAufgaben, lernstatus, neuerStand,
  normalisieren, poolBis, pruefen, seededRng, serie, sprechVergleich, testAufgaben, wiederholAufgaben, wiederholungsListe, woche,
  kyrillischAufgaben, bausteine, type Einheit, type KyrillischModul,
} from '../shared/src/lernen';

const DIR = join(__dirname, '..', 'content', 'serbisch');
const einheiten: Einheit[] = readdirSync(join(DIR, 'einheiten'))
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(readFileSync(join(DIR, 'einheiten', f), 'utf8')));

describe('Umschrift', () => {
  it('lateinisch → kyrillisch mit Digraphen und Großschreibung', () => {
    expect(latinToCyrillic('Ljubav i njiva')).toBe('Љубав и њива');
    expect(latinToCyrillic('Džep, LJUBAV, čaj, ćao, đak, žena, šta')).toBe('Џеп, ЉУБАВ, чај, ћао, ђак, жена, шта');
    expect(latinToCyrillic('Dobro veče!')).toBe('Добро вече!');
    expect(latinToCyrillic('injekcija')).toBe('инјекција');
  });
  it('zurück nach lateinisch', () => {
    expect(cyrillicToLatin('Љубав, џеп, њива')).toBe('Ljubav, džep, njiva');
  });
  it('Aussprachehilfe', () => {
    expect(ausspracheHilfe('čaj')).toBe('tschaj');
    expect(ausspracheHilfe('kuća')).toBe('kutja');
    expect(ausspracheHilfe('žena')).toBe('zhena');
    expect(ausspracheHilfe('cena')).toBe('zena');
    expect(ausspracheHilfe('Džep, ljubav!')).toBe('dschep ljubaw');
    expect(ausspracheHilfe('hvala')).toBe('chwala');
  });
});

describe('Wiederholung (Leitner)', () => {
  const now = new Date('2026-12-02T12:00:00+01:00').getTime();
  it('richtig: Stufe hoch, späterer Termin', () => {
    const s1 = bewerten(undefined, true, now);
    expect(s1.stufe).toBe(1);
    expect(new Date(s1.faellig).getDate()).toBe(3);
    const s2 = bewerten(s1, true, now);
    expect(s2.stufe).toBe(2);
    expect(new Date(s2.faellig).getDate()).toBe(4);
  });
  it('falsch: zwei Stufen runter, in 10 Minuten fällig', () => {
    const s = bewerten({ stufe: 5, faellig: 0, richtig: 5, falsch: 0, zuletzt: 0 }, false, now);
    expect(s.stufe).toBe(3);
    expect(s.faellig - now).toBe(600000);
    expect(s.falsch).toBe(1);
  });
  it('Status und Listen', () => {
    expect(lernstatus(undefined)).toBe('neu');
    expect(lernstatus({ stufe: 5, faellig: 0, richtig: 6, falsch: 0, zuletzt: 0 })).toBe('sicher');
    expect(lernstatus({ stufe: 1, faellig: 0, richtig: 1, falsch: 2, zuletzt: 0 })).toBe('schwach');
    expect(istSchwach(neuerStand(now))).toBe(false);
    const staende = {
      a: { stufe: 3, faellig: now - 1000, richtig: 3, falsch: 0, zuletzt: 0 },
      b: { stufe: 6, faellig: now + 1e9, richtig: 6, falsch: 0, zuletzt: 0 },
      c: { stufe: 0, faellig: now + 1000, richtig: 0, falsch: 2, zuletzt: 0 },
    };
    expect(istFaellig(staende.a, now)).toBe(true);
    expect(wiederholungsListe(staende, now)).toEqual(['a', 'c']);
    expect(wiederholungsListe(staende, now, true)).toEqual(['c']);
  });
});

describe('Antworten prüfen', () => {
  it('Groß/klein, Satzzeichen, Varianten', () => {
    expect(pruefen('Dobar dan', 'dobar dan').ergebnis).toBe('richtig');
    expect(pruefen('wie gehts', 'wie geht es dir?|wie geht\'s?').ergebnis).toBe('richtig');
    expect(pruefen('Wie geht es dir', 'wie geht es dir?|wie geht\'s?').loesung).toBe('wie geht es dir?');
  });
  it('fehlende Akzente und Tippfehler zählen, aber mit Hinweis', () => {
    expect(pruefen('laku noc', 'laku noć').ergebnis).toBe('akzent');
    expect(pruefen('dovidenja', 'doviđenja').ergebnis).toBe('akzent');
    expect(pruefen('dovijenja', 'doviđenja').ergebnis).toBe('tippfehler');
    expect(pruefen('hvala', 'molim').ergebnis).toBe('falsch');
    expect(pruefen('ćao', 'ћао').ergebnis).toBe('richtig');
  });
  it('Sprechvergleich wortweise', () => {
    const r = sprechVergleich('dobro sam hvala a ti', 'Dobro sam, hvala. A ti?');
    expect(r.anteil).toBe(1);
    const r2 = sprechVergleich('dobro hvala', 'Dobro sam, hvala.');
    expect(r2.woerter.map((w) => w.ok)).toEqual([true, false, true]);
    expect(normalisieren('„Šta“ znači?')).toBe('šta znači');
  });
  it('Bausteine', () => {
    expect(bausteine('Dobar dan, kako ste?')).toEqual(['Dobar', 'dan', 'kako', 'ste']);
  });
});

describe('Serie und Woche', () => {
  const now = new Date('2026-12-02T20:00:00+01:00').getTime();
  it('Serie zählt bis heute oder gestern', () => {
    expect(serie({ '2026-12-02': 10, '2026-12-01': 10, '2026-11-30': 5, '2026-11-28': 1 }, now)).toBe(3);
    expect(serie({ '2026-12-01': 10, '2026-11-30': 5 }, now)).toBe(2);
    expect(serie({ '2026-11-30': 5 }, now)).toBe(0);
  });
  it('Woche', () => {
    const w = woche({ '2026-12-02': 20 }, now);
    expect(w).toHaveLength(7);
    expect(w[6]).toEqual({ tag: '2026-12-02', label: 'Mi', punkte: 20 });
  });
});

describe('Inhalte', () => {
  it('es gibt Einheiten in fester Reihenfolge', () => {
    expect(einheiten.length).toBeGreaterThan(0);
    einheiten.forEach((u, i) => expect(u.nr).toBe(i + 1));
  });
  it.each(einheiten.map((u) => [u.titel, u] as const))('%s: Struktur, Umfang, Schrift', (_t, u) => {
    expect(u.eintraege.length).toBeGreaterThanOrEqual(20);
    expect(u.eintraege.length).toBeLessThanOrEqual(40);
    expect(u.lektionen.length).toBeGreaterThanOrEqual(5);
    expect(u.lektionen.length).toBeLessThanOrEqual(8);
    const ids = new Set(u.eintraege.map((e) => e.id));
    expect(ids.size).toBe(u.eintraege.length);
    for (const l of u.lektionen) for (const id of l.eintraege) expect(ids.has(id)).toBe(true);
    for (const e of u.eintraege) {
      expect(e.cyr, e.id).toBe(latinToCyrillic(e.sr));
      expect(e.bsp.cyr, e.id).toBe(latinToCyrillic(e.bsp.sr));
      expect(e.aussprache.length, e.id).toBeGreaterThan(0);
      expect(e.audio).toBeTruthy();
      // ekavisch: typische ijekavische Formen dürfen nicht vorkommen
      expect(`${e.sr} ${e.bsp.sr}`, e.id).not.toMatch(/\b(mlijeko|lijep\w*|dje\w*|vrijeme|ovdje|gdje|bijel\w*|rijeka|hljeb)\b/i);
      expect(e.bsp.sr.trim(), e.id).not.toBe('');
    }
    for (const d of u.dialoge) for (const z of d.zeilen) if (z.wer === 'ich') expect(z.falsch?.length, d.id).toBeGreaterThanOrEqual(2);
  });
  it('Kyrillisch-Modul vollständig (30 Buchstaben)', () => {
    const k: KyrillischModul = JSON.parse(readFileSync(join(DIR, 'kyrillisch.json'), 'utf8'));
    expect(k.buchstaben).toHaveLength(30);
    for (const b of k.buchstaben) {
      expect(latinToCyrillic(b.lat).toUpperCase()).toBe(b.cyr);
      expect(latinToCyrillic(b.wort.sr)).toBe(b.wort.cyr);
    }
  });
});

describe('Aufgaben', () => {
  const u = einheiten[0];
  const pool = poolBis(einheiten, u.nr);
  it('Lektion: Karte vor Auswahl, Sprechen enthalten, alle Einträge vorkommend', () => {
    const l = u.lektionen[0];
    const a = lektionAufgaben(u, l, pool, [], seededRng(1));
    expect(a[0].art).toBe('karte');
    expect(a[1].art).toBe('auswahl');
    expect(a.filter((x) => x.art === 'sprechen').length).toBeGreaterThanOrEqual(l.eintraege.length);
    for (const id of l.eintraege) expect(a.some((x) => x.items.includes(id))).toBe(true);
    for (const x of a) if (x.art === 'auswahl') {
      expect(x.optionen).toHaveLength(4);
      expect(x.optionen.map((o) => o.text)).toContain(x.loesung);
      expect(new Set(x.optionen.map((o) => o.text)).size).toBe(4);
    }
    for (const x of a) if (x.art === 'bausteine') for (const w of bausteine(x.loesung)) expect(x.bausteine).toContain(w);
  });
  it('ohne Sprechen keine Sprechübungen; letzte Lektion mit Dialog', () => {
    const l = u.lektionen[u.lektionen.length - 1];
    const a = lektionAufgaben(u, l, pool, [], seededRng(2), { sprechen: false, hoeren: false });
    expect(a.some((x) => x.art === 'sprechen' || x.art === 'hoeren')).toBe(false);
    expect(a[a.length - 1].art).toBe('dialog');
  });
  it('Paare sind eindeutig', () => {
    for (let n = 0; n < 30; n++)
      for (const l of u.lektionen)
        for (const x of lektionAufgaben(u, l, pool, [], seededRng(n)))
          if (x.art === 'paare') {
            expect(new Set(x.paare.map((p) => p.de.toLowerCase())).size).toBe(x.paare.length);
            expect(x.paare.length).toBeGreaterThanOrEqual(3);
          }
  });
  it('Lückentext nur, wenn Wort im Satz vorkommt', () => {
    for (let s = 0; s < 20; s++)
      for (const x of lektionAufgaben(u, u.lektionen[s % u.lektionen.length], pool, [], seededRng(s)))
        if (x.art === 'luecke') {
          expect(x.vor + x.loesung + x.nach).toBe(x.satzSr);
          const gross = x.loesung[0] !== x.loesung[0].toLowerCase();
          for (const o of x.optionen) expect(o[0] !== o[0].toLowerCase(), o).toBe(gross);
        }
  });
  it('Einheitentest und Wiederholung', () => {
    const t = testAufgaben(u, pool, seededRng(3));
    expect(t.length).toBe(17);
    expect(t.some((x) => x.art === 'karte')).toBe(false);
    const w = wiederholAufgaben(u.eintraege.slice(0, 5), pool, seededRng(4), 'sprechen');
    expect(w.every((x) => x.art === 'sprechen')).toBe(true);
  });
  it('Kyrillisch', () => {
    const k: KyrillischModul = JSON.parse(readFileSync(join(DIR, 'kyrillisch.json'), 'utf8'));
    const g = k.buchstaben.filter((b) => k.gruppen[0].buchstaben.includes(b.cyr));
    const a = kyrillischAufgaben(g, k.buchstaben, seededRng(5));
    expect(a.filter((x) => x.art === 'kyr-karte')).toHaveLength(7);
    for (const x of a) if (x.art === 'kyr-auswahl') expect(x.optionen).toContain(x.loesung);
  });
});

describe('Zusatzinhalte', () => {
  const lade = (n: string) => JSON.parse(readFileSync(join(DIR, n), 'utf8'));
  it('alle Bilder existieren im Icon-Set', async () => {
    const { BILDER } = await import('../web/src/lernen/icons');
    for (const u of einheiten) for (const e of u.eintraege) if (e.bild) expect(BILDER[e.bild], `${e.id}: ${e.bild}`).toBeTruthy();
  });
  it('Phrasenpakete, Partnerfragen, Checks vollständig und kyrillisch ergänzt', () => {
    const g = lade('gespraech.json');
    expect(g.pakete.length).toBeGreaterThanOrEqual(4);
    for (const p of g.pakete) for (const x of p.phrasen) {
      expect(x.cyr).toBe(latinToCyrillic(x.sr));
      expect(x.aussprache).toBeTruthy();
    }
    const pf = lade('partner.json');
    expect(pf.fragen.length).toBeGreaterThanOrEqual(20);
    for (const f of pf.fragen) {
      expect(f.frage.cyr).toBe(latinToCyrillic(f.frage.sr));
      expect(f.antworten.length).toBeGreaterThanOrEqual(2);
    }
    const c = lade('checks.json');
    expect(c.checks.map((x: { id: string }) => x.id)).toEqual(['m1', 'm3', 'm6']);
    for (const x of c.checks) for (const a of x.aufgaben) expect(a.cyr).toBe(latinToCyrillic(a.sr));
  });
  it('A1: 12 Einheiten in der gewünschten Reihenfolge, danach A2 und B1', () => {
    const a1 = einheiten.filter((u) => (u.stufe ?? 'A1') === 'A1');
    expect(einheiten.filter((u) => u.stufe === 'A2').length).toBe(12);
    expect(einheiten.filter((u) => u.stufe === 'B1').length).toBe(12);
    const stufen = einheiten.map((u) => u.stufe ?? 'A1');
    expect([...stufen].sort()).toEqual(stufen); // A1 vor A2 vor B1
    expect(a1.map((u) => u.titel)).toEqual([
      'Begrüßung und Vorstellen', 'Zahlen', 'Familie', 'Essen und Trinken', 'Einkaufen', 'Weg und Verkehr',
      'Zeit und Termine', 'Gefühle und Smalltalk', 'Arbeit', 'Telefonieren', 'Meinungen äußern', 'Vergangenheit und Zukunft',
    ]);
  });
  it('alle Lektionen aller Einheiten lassen sich erzeugen', () => {
    for (const u of einheiten) {
      const pool = poolBis(einheiten, u.nr);
      for (const l of u.lektionen) {
        const a = lektionAufgaben(u, l, pool, [], seededRng(u.nr * 100 + l.eintraege.length));
        expect(a.length).toBeGreaterThan(l.eintraege.length * 3);
        for (const x of a) if (x.art === 'auswahl') expect(new Set(x.optionen.map((o) => o.text)).size).toBe(4);
      }
      expect(testAufgaben(u, pool, seededRng(u.nr)).length).toBeGreaterThanOrEqual(16);
    }
  });
});
