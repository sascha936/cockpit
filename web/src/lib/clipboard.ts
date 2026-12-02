/** In die Zwischenablage kopieren – mit Rückfall für ältere Browser. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* Rückfall unten */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

/** Aus der Zwischenablage lesen (iOS fragt nach Erlaubnis). null = nicht möglich. */
export async function readClipboard(): Promise<string | null> {
  try {
    if (navigator.clipboard?.readText) return await navigator.clipboard.readText();
  } catch {
    /* nicht erlaubt */
  }
  return null;
}

export function downloadFile(name: string, text: string, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const buf = r.result as ArrayBuffer;
      // UTF-8 versuchen, bei Ersatzzeichen Windows-1252 (Excel-Exporte)
      let text = new TextDecoder('utf-8').decode(buf);
      if (text.includes('\uFFFD')) {
        try {
          text = new TextDecoder('windows-1252').decode(buf);
        } catch {
          /* bleibt UTF-8 */
        }
      }
      resolve(text);
    };
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}
