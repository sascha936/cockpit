/**
 * Sprachausgabe, Spracherkennung und Aufnahme – alles über Browser-Schnittstellen, ohne Server.
 * Grenzen (iPhone): Serbische Stimme oft nicht vorhanden → kroatische/bosnische Stimme als Ersatz.
 * Spracherkennung fehlt in Home-Bildschirm-Apps → Aufnahme + Selbsteinschätzung.
 */
import { lernState } from './store';

const SPRACHEN = ['sr', 'hr', 'bs', 'sh'];

export function stimmen(): SpeechSynthesisVoice[] {
  if (typeof speechSynthesis === 'undefined') return [];
  const all = speechSynthesis.getVoices();
  return SPRACHEN.flatMap((l) => all.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(l)));
}

export function waehleStimme(): SpeechSynthesisVoice | null {
  const vs = stimmen();
  const wunsch = lernState().einstellungen.stimme;
  return vs.find((v) => v.voiceURI === wunsch) ?? vs[0] ?? null;
}

export function ttsVerfuegbar(): boolean {
  return typeof speechSynthesis !== 'undefined';
}

/** Stimmenliste lädt in Safari verzögert */
export function wennStimmenGeladen(cb: () => void): () => void {
  if (typeof speechSynthesis === 'undefined') return () => {};
  cb();
  const h = () => cb();
  speechSynthesis.addEventListener?.('voiceschanged', h);
  return () => speechSynthesis.removeEventListener?.('voiceschanged', h);
}

/** Serbischen Text vorlesen. Kyrillisch wird vorher nicht umgewandelt; Stimmen lesen beides. */
export function sprechenTts(text: string, langsam = false): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') return resolve();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = waehleStimme();
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else u.lang = 'sr-RS';
    const tempo = lernState().einstellungen.tempo;
    u.rate = langsam ? Math.max(0.5, tempo - 0.35) : tempo;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    speechSynthesis.speak(u);
  });
}

/** Audio aus Datei (falls im Inhalt hinterlegt), sonst Sprachausgabe */
export function abspielen(text: string, audio?: string, langsam = false): Promise<void> {
  if (audio && audio !== 'tts') {
    return new Promise((resolve) => {
      const a = new Audio(audio);
      a.playbackRate = langsam ? 0.75 : 1;
      a.onended = () => resolve();
      a.onerror = () => sprechenTts(text, langsam).then(resolve);
      a.play().catch(() => sprechenTts(text, langsam).then(resolve));
    });
  }
  return sprechenTts(text, langsam);
}

// ---------- Spracherkennung ----------

type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

function RecognitionKlasse(): (new () => Recognition) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function erkennungVerfuegbar(): boolean {
  return typeof window !== 'undefined' && !!RecognitionKlasse();
}

export interface ErkennungHandle {
  stop(): void;
}

/** Spracherkennung starten. Liefert alle Alternativen (beste zuerst). */
export function erkennen(lang: string, onErgebnis: (texte: string[]) => void, onFehler: (msg: string) => void, onEnde: () => void): ErkennungHandle | null {
  const K = RecognitionKlasse();
  if (!K) return null;
  const r = new K();
  r.lang = lang;
  r.interimResults = false;
  r.maxAlternatives = 5;
  r.continuous = false;
  let fertig = false;
  r.onresult = (e) => {
    const alt = Array.from(e.results[0] ?? []).map((x) => x.transcript);
    fertig = true;
    onErgebnis(alt);
  };
  r.onerror = (e) => {
    fertig = true;
    const m: Record<string, string> = {
      'not-allowed': 'Mikrofon oder Spracherkennung nicht erlaubt.',
      'service-not-allowed': 'Spracherkennung ist hier nicht verfügbar. In Safari öffnen oder Aufnahme nutzen.',
      'no-speech': 'Nichts gehört. Erneut versuchen.',
      network: 'Spracherkennung braucht eine Internetverbindung.',
      'language-not-supported': 'Diese Sprache wird von der Spracherkennung nicht unterstützt. In den Lern-Einstellungen eine andere wählen.',
    };
    onFehler(m[e.error] ?? 'Spracherkennung fehlgeschlagen. Erneut versuchen.');
  };
  r.onend = () => {
    if (!fertig) onFehler('Nichts gehört. Erneut versuchen.');
    onEnde();
  };
  try {
    r.start();
  } catch {
    onFehler('Spracherkennung konnte nicht starten.');
    return null;
  }
  return { stop: () => r.stop() };
}

// ---------- Aufnahme ----------

export function aufnahmeVerfuegbar(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

export interface Aufnahme {
  stop(): Promise<string | null>;
}

/** Aufnahme starten; stop() liefert eine abspielbare URL. */
export async function aufnehmen(): Promise<Aufnahme> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const typ = ['audio/mp4', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported?.(t));
  const rec = new MediaRecorder(stream, typ ? { mimeType: typ } : undefined);
  const teile: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && teile.push(e.data);
  rec.start();
  return {
    stop: () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          resolve(teile.length ? URL.createObjectURL(new Blob(teile, { type: rec.mimeType })) : null);
        };
        if (rec.state !== 'inactive') rec.stop();
        else resolve(null);
      }),
  };
}
