import { useEffect, useState } from 'react';
import { PageHeader, Section, SwitchRow, useSnackbar } from '../components/ui';
import { AUSSPRACHE_LEGENDE } from '../../../shared/src/lernen';
import { updateConfig, useAppState } from '../lib/store';
import { abspielen, aufnahmeVerfuegbar, erkennungVerfuegbar, stimmen, ttsVerfuegbar, wennStimmenGeladen } from './speech';
import { leererStand, setLern, useLern, type LernEinstellungen } from './store';
import { Zurueck } from './Zurueck';

export function LernEinstellungenView({ zurueck }: { zurueck: () => void }) {
  const s = useLern();
  const app = useAppState();
  const snack = useSnackbar();
  const e = s.einstellungen;
  const set = (p: Partial<LernEinstellungen>) => setLern((x) => ({ ...x, einstellungen: { ...x.einstellungen, ...p } }));
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [loeschen, setLoeschen] = useState(false);
  useEffect(() => wennStimmenGeladen(() => setVoices(stimmen())), []);
  const erinnerung = app.config.lernen?.erinnerung ?? '';

  return (
    <>
      <Zurueck onClick={zurueck} />
      <PageHeader title="Lern-Einstellungen" />

      <Section title="Schrift" foot="Eingaben werden in beiden Schriften akzeptiert.">
        <div className="row">
          <div className="segmented" style={{ flex: 1 }} role="group" aria-label="Schrift">
            <button aria-pressed={e.schrift === 'latein'} onClick={() => set({ schrift: 'latein' })}>
              Latinica
            </button>
            <button aria-pressed={e.schrift === 'kyrillisch'} onClick={() => set({ schrift: 'kyrillisch' })}>
              Ћирилица
            </button>
          </div>
        </div>
      </Section>

      <Section title="Tagesziel" foot="Eine Lektion bringt 10 Punkte, eine Wiederholung 5.">
        <div className="row">
          <div className="segmented" style={{ flex: 1 }} role="group" aria-label="Tagesziel">
            {[10, 20, 30, 50].map((z) => (
              <button key={z} aria-pressed={e.tagesziel === z} onClick={() => set({ tagesziel: z })}>
                {z}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <Section title="Übungen">
        <SwitchRow label="Sprechübungen" sub="Für das Sprechziel empfohlen" checked={e.sprechen} onChange={(v) => set({ sprechen: v })} />
        <SwitchRow label="Hörübungen" checked={e.hoeren} onChange={(v) => set({ hoeren: v })} />
        <SwitchRow label="Automatisch vorlesen" checked={e.audioAuto} onChange={(v) => set({ audioAuto: v })} />
      </Section>

      <Section
        title="Sprachausgabe"
        foot={
          !ttsVerfuegbar()
            ? 'Dieses Gerät bietet keine Sprachausgabe an.'
            : voices.length
              ? 'Gibt es keine serbische Stimme, klingt eine kroatische oder bosnische Stimme sehr ähnlich.'
              : 'Keine serbische, kroatische oder bosnische Stimme gefunden. iPhone: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Kroatisch laden. Bis dahin helfen Lautschrift und eigene Aufnahme.'
        }
      >
        {voices.length > 0 && (
          <div className="row">
            <span className="row-main row-title">Stimme</span>
            <select value={e.stimme ?? voices[0].voiceURI} onChange={(ev) => set({ stimme: ev.target.value })} aria-label="Stimme" style={{ maxWidth: '60%' }}>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="row">
          <div className="segmented" style={{ flex: 1 }} role="group" aria-label="Tempo">
            {[
              [0.75, 'Langsam'],
              [0.9, 'Normal'],
              [1.05, 'Zügig'],
            ].map(([t, l]) => (
              <button key={String(t)} aria-pressed={Math.abs(e.tempo - Number(t)) < 0.01} onClick={() => set({ tempo: Number(t) })}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button className="btn" onClick={() => abspielen('Dobar dan, kako ste? Drago mi je.')}>
            Probe anhören
          </button>
        </div>
      </Section>

      <Section
        title="Spracherkennung"
        foot={
          erkennungVerfuegbar()
            ? 'Vergleicht gesprochene Wörter mit der Lösung. Braucht Internet. Betonung wird nicht bewertet.'
            : `Hier nicht verfügbar (in Apps auf dem Home-Bildschirm sperrt iOS die Spracherkennung). ${aufnahmeVerfuegbar() ? 'Stattdessen: aufnehmen, anhören, mit der Vorlage vergleichen.' : ''} Für automatische Auswertung die Seite in Safari öffnen.`
        }
      >
        <div className="row">
          <span className="row-main row-title">Erkennungssprache</span>
          <select value={e.erkennung} onChange={(ev) => set({ erkennung: ev.target.value as LernEinstellungen['erkennung'] })} aria-label="Erkennungssprache">
            <option value="sr-RS">Serbisch</option>
            <option value="hr-HR">Kroatisch</option>
            <option value="bs-BA">Bosnisch</option>
          </select>
        </div>
      </Section>

      <Section title="Erinnerung" foot="Die tägliche Lern-Erinnerung sendet Scriptable (Skript „aufgaben“). Danach unter Einstellungen › Scriptable die Konfiguration übertragen.">
        <label className="field">
          <span className="field-label">Uhrzeit (leer = keine)</span>
          <input
            type="time"
            value={erinnerung}
            onChange={(ev) => updateConfig((c) => ({ ...c, lernen: { erinnerung: ev.target.value || null } }))}
            aria-label="Uhrzeit der Lern-Erinnerung"
          />
        </label>
      </Section>

      <Section title="Aussprachehilfe">
        {AUSSPRACHE_LEGENDE.map(([k, t]) => (
          <div key={k} className="row">
            <span className="row-title strong" style={{ width: 56 }}>
              {k}
            </span>
            <span className="row-main row-sub" style={{ marginTop: 0 }}>
              {t}
            </span>
          </div>
        ))}
        <div className="row">
          <span className="row-sub" style={{ marginTop: 0 }}>
            Betonung: in mehrsilbigen Wörtern nie auf der letzten Silbe, meist auf der ersten.
          </span>
        </div>
      </Section>

      <Section>
        {!loeschen ? (
          <button className="row" onClick={() => setLoeschen(true)}>
            <span className="row-main row-title" style={{ color: 'var(--neg)' }}>
              Lernfortschritt zurücksetzen
            </span>
          </button>
        ) : (
          <div className="row" style={{ gap: 'var(--s2)' }}>
            <span className="row-main row-sub" style={{ marginTop: 0 }}>
              Alle Lernstände, Punkte und Notizen löschen?
            </span>
            <button className="btn" onClick={() => setLoeschen(false)}>
              Abbrechen
            </button>
            <button
              className="btn destructive"
              onClick={() => {
                setLern((x) => ({ ...leererStand(), einstellungen: x.einstellungen }));
                setLoeschen(false);
                snack('Lernfortschritt zurückgesetzt');
              }}
            >
              Löschen
            </button>
          </div>
        )}
      </Section>
    </>
  );
}
