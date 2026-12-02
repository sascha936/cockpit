/** Lerninhalte aus content/serbisch (werden beim Build gebündelt, offline verfügbar). */
import type { Einheit, Eintrag, FortschrittsCheck, KyrillischModul, PartnerFrage, PhrasenPaket } from '../../../shared/src/lernen';
import kyrillischJson from '../../../content/serbisch/kyrillisch.json';

const einheitenDateien = import.meta.glob('../../../content/serbisch/einheiten/*.json', { eager: true, import: 'default' }) as Record<string, Einheit>;
const extra = import.meta.glob('../../../content/serbisch/{gespraech,partner,checks}.json', { eager: true, import: 'default' }) as Record<string, unknown>;

export const EINHEITEN: Einheit[] = Object.values(einheitenDateien).sort((a, b) => a.nr - b.nr);
export const KYRILLISCH = kyrillischJson as KyrillischModul;

function extraDatei<T>(name: string, feld: string): T[] {
  const k = Object.keys(extra).find((x) => x.endsWith(`/${name}.json`));
  const d = k ? (extra[k] as Record<string, T[]>) : null;
  return d?.[feld] ?? [];
}

export const PAKETE = extraDatei<PhrasenPaket>('gespraech', 'pakete');
export const PARTNER = extraDatei<PartnerFrage>('partner', 'fragen');
export const CHECKS = extraDatei<FortschrittsCheck>('checks', 'checks');

export const ALLE_EINTRAEGE: Eintrag[] = EINHEITEN.flatMap((u) => u.eintraege);
const nachId = new Map(ALLE_EINTRAEGE.map((e) => [e.id, e]));
export function eintragNachId(id: string): Eintrag | undefined {
  return nachId.get(id);
}
export function einheitVon(id: string): Einheit | undefined {
  return EINHEITEN.find((u) => u.eintraege.some((e) => e.id === id));
}
