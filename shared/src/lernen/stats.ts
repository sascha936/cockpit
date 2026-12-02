/** Tagesziel, Serie und Wochenübersicht */

export function tagKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Serie: aufeinanderfolgende Tage mit Aktivität bis heute (oder gestern, wenn heute noch nichts war). */
export function serie(aktiveTage: Record<string, number>, now: number): number {
  const d = new Date(now);
  let n = 0;
  if (!aktiveTage[tagKey(d.getTime())]) d.setDate(d.getDate() - 1);
  while (aktiveTage[tagKey(d.getTime())]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Punkte der letzten 7 Tage (älteste zuerst) */
export function woche(punkteProTag: Record<string, number>, now: number): { tag: string; label: string; punkte: number }[] {
  const out = [];
  const namen = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const k = tagKey(d.getTime());
    out.push({ tag: k, label: namen[d.getDay()], punkte: punkteProTag[k] ?? 0 });
  }
  return out;
}
