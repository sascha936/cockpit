/**
 * Zentraler Zustand der Web-App. Alles liegt NUR im Gerät (localStorage).
 * - config: gemeinsame Konfiguration (auch für Scriptable)
 * - local: persönliche Daten (Termine, Aufgaben, Bestände) – nie exportiert an Scriptable
 * - secrets: API-Key, Google-Client-ID – nie exportiert
 */
import { useSyncExternalStore } from 'react';
import {
  defaultConfig,
  validateConfig,
  type CalEvent,
  type CockpitConfig,
  type DetailCache,
  type Holding,
  type ManualTask,
  type MarketCache,
} from '../../../shared/src/index';

export interface IcsSource {
  id: string;
  name: string;
  kind: 'datei' | 'link';
  url?: string;
  /** Rohtext der ICS-Datei (für Wiederholungen immer neu ausgewertet) */
  text?: string;
  importedAt: string;
  error?: string;
}

export interface LocalData {
  scriptableEvents: CalEvent[];
  scriptableImportedAt?: string;
  googleEvents: CalEvent[];
  googleImportedAt?: string;
  googleCalendarIds: string[];
  icsSources: IcsSource[];
  manualTasks: ManualTask[];
  doneIds: string[];
  holdings: Holding[];
  usdToEur: number;
  showTradingView: boolean;
  notifyOnOpen: boolean;
  lastNotifyDay?: string;
}

export interface Secrets {
  /** Key der Datenquelle für Kurse/Nachrichten */
  apiKey: string;
  /** Key der Datenquelle für Charts (nur nötig, wenn sie sich von der Kurs-Datenquelle unterscheidet) */
  chartKey: string;
  googleClientId: string;
}

export interface AppState {
  config: CockpitConfig;
  local: LocalData;
  secrets: Secrets;
  marketCache: MarketCache | null;
  portfolioCache: MarketCache | null;
  detailCache: DetailCache | null;
}

const KEYS = {
  config: 'cockpit.config.v1',
  local: 'cockpit.local.v1',
  secrets: 'cockpit.secrets.v1',
  market: 'cockpit.marketCache.v1',
  portfolio: 'cockpit.portfolioCache.v1',
  detail: 'cockpit.detailCache.v1',
} as const;

export function defaultLocal(): LocalData {
  return {
    scriptableEvents: [],
    googleEvents: [],
    googleCalendarIds: ['primary'],
    icsSources: [],
    manualTasks: [],
    doneIds: [],
    holdings: [],
    usdToEur: 0.92,
    showTradingView: false,
    notifyOnOpen: false,
  };
}

function read<T>(key: string): T | null {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch (e) {
    console.warn('Speichern fehlgeschlagen', e);
  }
}

function load(): AppState {
  const rawConfig = read<unknown>(KEYS.config);
  return {
    config: rawConfig ? validateConfig(rawConfig).config : defaultConfig(),
    local: { ...defaultLocal(), ...(read<Partial<LocalData>>(KEYS.local) ?? {}) },
    secrets: { apiKey: '', chartKey: '', googleClientId: '', ...(read<Partial<Secrets>>(KEYS.secrets) ?? {}) },
    marketCache: read<MarketCache>(KEYS.market),
    portfolioCache: read<MarketCache>(KEYS.portfolio),
    detailCache: read<DetailCache>(KEYS.detail),
  };
}

let state: AppState = typeof localStorage !== 'undefined' ? load() : {
  config: defaultConfig(), local: defaultLocal(), secrets: { apiKey: '', chartKey: '', googleClientId: '' }, marketCache: null, portfolioCache: null, detailCache: null,
};
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

export function setState(patch: Partial<AppState>) {
  const next = { ...state, ...patch };
  if (patch.config && patch.config !== state.config) write(KEYS.config, next.config);
  if (patch.local && patch.local !== state.local) write(KEYS.local, next.local);
  if (patch.secrets && patch.secrets !== state.secrets) write(KEYS.secrets, next.secrets);
  if ('marketCache' in patch) write(KEYS.market, next.marketCache);
  if ('portfolioCache' in patch) write(KEYS.portfolio, next.portfolioCache);
  if ('detailCache' in patch) write(KEYS.detail, next.detailCache);
  state = next;
  listeners.forEach((l) => l());
}

export function updateConfig(fn: (c: CockpitConfig) => CockpitConfig) {
  setState({ config: validateConfig(fn(structuredClone(state.config))).config });
}

export function updateLocal(fn: (l: LocalData) => LocalData) {
  setState({ local: fn({ ...state.local }) });
}

export function updateSecrets(patch: Partial<Secrets>) {
  setState({ secrets: { ...state.secrets, ...patch } });
}

export function resetAll() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  state = load();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
