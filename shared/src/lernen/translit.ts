/**
 * Serbisch: lateinisch → kyrillisch (eindeutig bis auf seltene Ausnahmen) und
 * Aussprachehilfe für Deutschsprachige.
 */

const LAT_CYR: Record<string, string> = {
  a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к',
  l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж',
};
const DIGRAPH: Record<string, string> = { lj: 'љ', nj: 'њ', dž: 'џ' };

/** Wörter, in denen „nj“ oder „dž“ zwei getrennte Laute sind */
const AUSNAHMEN: Record<string, string> = {
  injekcija: 'инјекција',
  konjunkcija: 'конјункција',
  nadživeti: 'надживети',
  podžanr: 'поджанр',
  odžaliti: 'оджалити',
};

function matchCase(src: string, out: string): string {
  if (src === src.toLowerCase()) return out;
  if (src === src.toUpperCase() && src.length > 1) return out.toUpperCase();
  return out.charAt(0).toUpperCase() + out.slice(1);
}

function wordToCyr(w: string): string {
  const lower = w.toLowerCase();
  if (AUSNAHMEN[lower]) return matchCase(w, AUSNAHMEN[lower]);
  let out = '';
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2);
    const d = DIGRAPH[two.toLowerCase()];
    if (d) {
      out += two[0] === two[0].toLowerCase() ? d : d.toUpperCase();
      i++;
      continue;
    }
    const ch = w[i];
    const c = LAT_CYR[ch.toLowerCase()];
    out += c ? (ch === ch.toLowerCase() ? c : c.toUpperCase()) : ch;
  }
  return out;
}

/** Lateinischen serbischen Text in kyrillische Schrift umwandeln. Fremdwörter in Anführungszeichen bleiben. */
export function latinToCyrillic(text: string): string {
  return text.replace(/[A-Za-zČčĆćĐđŠšŽž]+/g, (w) => wordToCyr(w));
}

const CYR_LAT: Record<string, string> = Object.fromEntries([
  ...Object.entries(LAT_CYR).map(([l, c]) => [c, l]),
  ...Object.entries(DIGRAPH).map(([l, c]) => [c, l]),
]);

export function cyrillicToLatin(text: string): string {
  let out = '';
  for (const ch of text) {
    const l = CYR_LAT[ch.toLowerCase()];
    if (!l) out += ch;
    else out += ch === ch.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1);
  }
  return out;
}

/**
 * Aussprachehilfe in deutscher Schreibweise.
 * Legende: zh = stimmhaftes sch (wie in „Garage“), tj = weiches tsch, dj = weiches dsch,
 * s (vor Vokal) = stimmhaftes s wie in „Sonne“, ss = scharfes s wie in „Tasse“.
 */
const AUS: Record<string, string> = {
  č: 'tsch', ć: 'tj', đ: 'dj', š: 'sch', ž: 'zh', c: 'z', z: 's', s: 'ss', v: 'w', h: 'ch', j: 'j', y: 'i',
};
const AUS_DI: Record<string, string> = { dž: 'dsch', lj: 'lj', nj: 'nj' };

export function ausspracheHilfe(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-zčćđšž\s'-]/g, '')
    .replace(/[a-zčćđšž]+/g, (w) => {
      let out = '';
      for (let i = 0; i < w.length; i++) {
        const two = w.slice(i, i + 2);
        if (AUS_DI[two]) {
          out += AUS_DI[two];
          i++;
          continue;
        }
        const ch = w[i];
        // „s“ am Wortanfang vor Vokal bleibt einfach (sonst liest man es stimmhaft) → „ss“ markiert stimmlos
        out += AUS[ch] ?? ch;
      }
      return out;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export const AUSSPRACHE_LEGENDE: [string, string][] = [
  ['tsch', 'č – hartes tsch wie in „Matsch“'],
  ['tj', 'ć – weiches tsch, Zunge vorne'],
  ['dsch', 'dž – hartes dsch wie in „Dschungel“'],
  ['dj', 'đ – weiches dsch'],
  ['sch', 'š – wie in „Schule“'],
  ['zh', 'ž – stimmhaftes sch wie in „Garage“'],
  ['z', 'c – wie deutsches z in „Zeit“'],
  ['s', 'z – stimmhaftes s wie in „Sonne“'],
  ['ss', 's – stimmloses s wie in „Tasse“'],
  ['w', 'v – wie deutsches w'],
  ['ch', 'h – wie in „Bach“'],
  ['r', 'gerollt; kann allein eine Silbe bilden (prst, crkva)'],
];
