import { useEffect, useMemo, useState } from 'react';
import {
  buildActionItems,
  demoEvents,
  mergeEvents,
  parseIcs,
  upcomingEvents,
  type ActionItem,
  type CalEvent,
} from '../../../shared/src/index';
import { useAppState, type AppState } from './store';

/** Aktuelle Zeit, minütlich aktualisiert. */
export function useNow(intervalMs = 60000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    const vis = () => document.visibilityState === 'visible' && setNow(new Date());
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [intervalMs]);
  return now;
}

export function hasRealEvents(s: AppState): boolean {
  return s.local.scriptableEvents.length > 0 || s.local.googleEvents.length > 0 || s.local.icsSources.some((x) => !!x.text);
}

export function collectEvents(s: AppState, now: Date): { events: CalEvent[]; demo: boolean } {
  const days = s.config.general.daysAhead;
  const from = new Date(now.getTime() - 86400000);
  const to = new Date(now.getTime() + days * 86400000);
  const ics = s.local.icsSources.flatMap((src) => {
    if (!src.text) return [];
    try {
      return parseIcs(src.text, from, to, src.name).events;
    } catch {
      return [];
    }
  });
  const real = mergeEvents(s.local.scriptableEvents, s.local.googleEvents, ics);
  const demo = !hasRealEvents(s) && s.local.showDemoEvents;
  const all = demo ? demoEvents(now) : real;
  return { events: upcomingEvents(all, now, days), demo };
}

export function useEvents(now: Date) {
  const s = useAppState();
  return useMemo(() => collectEvents(s, now), [s.local, s.config, now]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useActionItems(now: Date): { items: ActionItem[]; demo: boolean; events: CalEvent[] } {
  const s = useAppState();
  const { events, demo } = useEvents(now);
  const items = useMemo(
    () => buildActionItems(events, s.config, { now, doneIds: s.local.doneIds, manualTasks: s.local.manualTasks }),
    [events, s.config, s.local.doneIds, s.local.manualTasks, now],
  );
  return { items, demo, events };
}
