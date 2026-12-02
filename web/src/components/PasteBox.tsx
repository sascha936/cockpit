import { useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import { readClipboard } from '../lib/clipboard';

/**
 * Einfügen aus der Zwischenablage. Liest direkt (iOS fragt „Einsetzen?“),
 * sonst erscheint ein Textfeld zum manuellen Einfügen.
 */
export function PasteButton({ label, onText }: { label: string; onText: (t: string) => void }) {
  const [manual, setManual] = useState(false);
  const [text, setText] = useState('');
  return (
    <>
      <button
        className="btn"
        onClick={async () => {
          const t = await readClipboard();
          if (t && t.trim()) onText(t);
          else setManual(true);
        }}
      >
        <ClipboardPaste size={18} strokeWidth={1.75} aria-hidden />
        {label}
      </button>
      {manual && (
        <div className="group" style={{ width: '100%', marginTop: 'var(--s2)' }}>
          <label className="field">
            <span className="field-label">Export aus Scriptable hier einfügen</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="row" style={{ justifyContent: 'flex-end', gap: 'var(--s2)' }}>
            <button className="btn plain" onClick={() => setManual(false)}>
              Abbrechen
            </button>
            <button
              className="btn primary"
              disabled={!text.trim()}
              onClick={() => {
                onText(text);
                setText('');
                setManual(false);
              }}
            >
              Übernehmen
            </button>
          </div>
        </div>
      )}
    </>
  );
}
