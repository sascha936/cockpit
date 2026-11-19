import { useState } from 'react';
import { readClipboard } from '../lib/clipboard';

/**
 * Einfügen aus der Zwischenablage. Versucht zuerst direkt zu lesen (iOS fragt „Einsetzen?“),
 * sonst erscheint ein Textfeld zum manuellen Einfügen (lange tippen → Einsetzen).
 */
export function PasteButton({ label, onText }: { label: string; onText: (t: string) => void }) {
  const [manual, setManual] = useState(false);
  const [text, setText] = useState('');
  return (
    <div>
      <button
        className="primary"
        onClick={async () => {
          const t = await readClipboard();
          if (t && t.trim()) onText(t);
          else setManual(true);
        }}
      >
        📋 {label}
      </button>
      {manual && (
        <div className="card">
          <label htmlFor="paste">Hier einfügen (lange tippen → „Einsetzen“)</label>
          <textarea id="paste" value={text} onChange={(e) => setText(e.target.value)} placeholder='{"format":"cockpit-termine", ...}' />
          <div className="row" style={{ marginTop: 8 }}>
            <button className="primary" disabled={!text.trim()} onClick={() => { onText(text); setText(''); setManual(false); }}>
              Übernehmen
            </button>
            <button onClick={() => setManual(false)}>Abbrechen</button>
          </div>
        </div>
      )}
    </div>
  );
}
