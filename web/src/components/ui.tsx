import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DISCLAIMER } from '../../../shared/src/index';

// ---------- Snackbar: eine Zeile, unten, immer nur eine gleichzeitig ----------

interface SnackOptions {
  action?: { label: string; onClick: () => void };
  duration?: number;
}
type Show = (message: string, opts?: SnackOptions) => void;
const SnackCtx = createContext<Show>(() => {});

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [snack, setSnack] = useState<{ id: number; message: string; opts: SnackOptions } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback<Show>((message, opts = {}) => {
    window.clearTimeout(timer.current);
    setLeaving(false);
    setSnack({ id: Date.now(), message, opts });
  }, []);
  useEffect(() => {
    if (!snack) return;
    timer.current = window.setTimeout(() => {
      setLeaving(true);
      timer.current = window.setTimeout(() => setSnack(null), 150);
    }, snack.opts.duration ?? (snack.opts.action ? 4000 : 2500));
    return () => window.clearTimeout(timer.current);
  }, [snack]);
  return (
    <SnackCtx.Provider value={show}>
      {children}
      <div aria-live="polite" role="status">
        {snack && (
          <div key={snack.id} className={`snackbar${leaving ? ' leaving' : ''}`}>
            <span className="msg">{snack.message}</span>
            {snack.opts.action && (
              <button
                onClick={() => {
                  snack.opts.action!.onClick();
                  setSnack(null);
                }}
              >
                {snack.opts.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </SnackCtx.Provider>
  );
}

export const useSnackbar = () => useContext(SnackCtx);

// ---------- Bausteine ----------

export function PageHeader({ title, actions, meta }: { title: string; actions?: ReactNode; meta?: ReactNode }) {
  return (
    <>
      <header className="page-header">
        <h1 className="page-title">{title}</h1>
        {actions && <div className="page-actions">{actions}</div>}
      </header>
      {meta && <p className="page-meta">{meta}</p>}
    </>
  );
}

export function Section({ title, action, foot, children }: { title?: ReactNode; action?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      {(title || action) && (
        <div className="section-head">
          {title ? <h2 className="section-title">{title}</h2> : <span />}
          {action}
        </div>
      )}
      <div className="group">{children}</div>
      {foot && <p className="section-foot">{foot}</p>}
    </section>
  );
}

export function Empty({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {text && <p className="empty-text">{text}</p>}
      {children && <div className="empty-actions">{children}</div>}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="switch">
      <input type="checkbox" role="switch" checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

export function SwitchRow({ label, sub, checked, onChange }: { label: string; sub?: ReactNode; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="row">
      <div className="row-main">
        <div className="row-title">{label}</div>
        {sub && <div className="row-sub">{sub}</div>}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

export function Disclaimer() {
  return <p className="disclaimer">{DISCLAIMER}</p>;
}

/** Kursveränderung als Klasse für die Farbe */
export function changeClass(v: number | undefined): string {
  if (v === undefined || !Number.isFinite(v) || Math.abs(v) < 0.005) return 'flat';
  return v > 0 ? 'pos' : 'neg';
}
