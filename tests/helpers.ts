/** Test-Konfiguration: Ausgangskonfiguration plus eine Fußball-Regel und eine kleine Watchlist. */
import { defaultConfig, validateConfig, type CockpitConfig, type Rule } from '../shared/src/config';

export const FUSSBALL: Rule = {
  id: 'fussball',
  name: 'Fußball-Anmeldung',
  contains: ['Fußball', 'Fussball'],
  matchIn: 'titel',
  action: 'Beim Fußball anmelden',
  daysBefore: 2,
  hoursBefore: 0,
  enabled: true,
};

export function testConfig(patch: Partial<CockpitConfig> = {}): CockpitConfig {
  const d = defaultConfig();
  return validateConfig({
    ...d,
    rules: [FUSSBALL],
    watchlist: [
      { symbol: 'AAPL', name: 'Apple', important: true, thresholdPercent: 2 },
      { symbol: 'MSFT', name: 'Microsoft', important: false },
      { symbol: 'NVDA', name: 'NVIDIA', important: true, thresholdPercent: 4 },
      { symbol: 'SAP', name: 'SAP', important: false },
    ],
    ...patch,
  }).config;
}
