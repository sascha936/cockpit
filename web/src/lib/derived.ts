import { useEffect, useMemo, useState } from 'react';
import { buildActionItems, mergeEvents, parseIcs, upcomingEvents, type ActionItem, type CalEvent } from '../../../shared/src/index';
import { useAppState, type AppState } from './store';

/** Aktuelle Zeit, minütlich und beim Zurückkehren in die App aktualisiert. */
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

export function hasCalendarSource(s: AppState): boolean {
  return s.local.scriptableEvents.length > 0 || s.local.googleEvents.length > 0 || s.local.icsSources.some((x) => !!x.text);
}

export function collectEvents(s: AppState, now: Date): CalEvent[] {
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
  return upcomingEvents(mergeEvents(s.local.scriptableEvents, s.local.googleEvents, ics), now, days);
}

export function useEvents(now: Date): CalEvent[] {
  const s = useAppState();
  return useMemo(() => collectEvents(s, now), [s.local, s.config, now]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useActionItems(now: Date): { items: ActionItem[]; events: CalEvent[] } {
  const s = useAppState();
  const events = useEvents(now);
  const items = useMemo(
    () => buildActionItems(events, s.config, { now, doneIds: s.local.doneIds, manualTasks: s.local.manualTasks }),
    [events, s.config, s.local.doneIds, s.local.manualTasks, now],
  );
  return { items, events };
}
