/**
 * Minimaler Nachbau der Scriptable-Laufzeit, um die Skripte in Node zu testen.
 * Bildet nur die Teile der API nach, die die Skripte nutzen.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', 'scriptable');

export interface MockEvent {
  identifier: string;
  title: string;
  startDate: Date;
  endDate: Date;
  isAllDay?: boolean;
  location?: string;
  notes?: string;
  calendar: string;
}

export interface MockOptions {
  config?: Record<string, unknown>;
  args?: Record<string, unknown>;
  events?: MockEvent[];
  calendars?: string[];
  calendarDenied?: boolean;
  /** Antworten auf Alerts in Reihenfolge (Index der Aktion), -1 = Abbrechen */
  alertAnswers?: number[];
  alertText?: string[];
  pasteboard?: string;
  http?: (url: string) => { status: number; json: unknown } | Promise<{ status: number; json: unknown }>;
  files?: Map<string, string>;
  keychain?: Map<string, string>;
  pending?: MockNotification[];
}

export interface MockNotification {
  identifier: string;
  threadIdentifier?: string;
  title?: string;
  body?: string;
  triggerDate?: Date;
  scriptName?: string;
  daily?: string;
}

class Node {
  kind: string;
  children: Node[] = [];
  text?: string;
  [k: string]: unknown;
  constructor(kind: string, text?: string) {
    this.kind = kind;
    this.text = text;
  }
  addText(t: string) {
    const n = new Node('text', t);
    Object.assign(n, { centerAlignText() {}, leftAlignText() {}, rightAlignText() {} });
    this.children.push(n);
    return n;
  }
  addStack() {
    const n = new Node('stack');
    this.children.push(n);
    return n;
  }
  addSpacer(len?: number) {
    this.children.push(new Node('spacer', String(len ?? '')));
  }
  addImage(img?: { sf?: string }) {
    const n = new Node('image', img?.sf);
    this.children.push(n);
    return n;
  }
  addDate() {
    const n = new Node('date');
    this.children.push(n);
    return n;
  }
  setPadding() {}
  layoutHorizontally() {}
  layoutVertically() {}
  centerAlignContent() {}
  topAlignContent() {}
  bottomAlignContent() {}
  allTexts(): string[] {
    const out: string[] = [];
    const walk = (n: Node) => {
      if (n.kind === 'text' && n.text !== undefined) out.push(n.text);
      if (n.kind === 'image' && n.text) out.push(`[${n.text}]`);
      n.children.forEach(walk);
    };
    walk(this);
    return out;
  }
}

export interface RunResult {
  widget: (Node & { presented?: string }) | null;
  tables: { rows: { cells: { title?: string; subtitle?: string; onTap?: () => void }[]; onSelect?: () => void; isHeader?: boolean }[] }[];
  notifications: MockNotification[];
  removed: string[];
  alerts: { title: string; message: string; actions: string[] }[];
  pasteboard: string | undefined;
  shortcutOutput: unknown;
  opened: string[];
  files: Map<string, string>;
  keychain: Map<string, string>;
  quicklook: unknown[];
  httpCalls: string[];
}

export async function runScript(name: string, opts: MockOptions = {}): Promise<RunResult> {
  const files = opts.files ?? new Map<string, string>();
  const keychain = opts.keychain ?? new Map<string, string>();
  const pending: MockNotification[] = opts.pending ? [...opts.pending] : [];
  const res: RunResult = {
    widget: null,
    tables: [],
    notifications: pending,
    removed: [],
    alerts: [],
    pasteboard: opts.pasteboard,
    shortcutOutput: undefined,
    opened: [],
    files,
    keychain,
    quicklook: [],
    httpCalls: [],
  };
  const answers = [...(opts.alertAnswers ?? [])];
  const texts = [...(opts.alertText ?? [])];
  const dirs = new Set<string>(['/docs']);

  const fmApi = {
    documentsDirectory: () => '/docs',
    joinPath: (a: string, b: string) => `${a.replace(/\/$/, '')}/${b}`,
    fileExists: (p: string) => files.has(p) || dirs.has(p),
    createDirectory: (p: string) => dirs.add(p),
    readString: (p: string) => files.get(p) ?? null,
    writeString: (p: string, s: string) => files.set(p, s),
    isFileStoredIniCloud: () => false,
    isFileDownloaded: () => true,
    downloadFileFromiCloud: async () => {},
  };

  class Color {
    hex: string;
    constructor(hex: string) {
      this.hex = hex;
    }
    static dynamic(a: Color) {
      return a;
    }
  }
  const font = (name: string) => (size: number) => ({ name, size });

  class ListWidget extends Node {
    presented?: string;
    constructor() {
      super('widget');
    }
    async presentSmall() {
      this.presented = 'small';
      res.widget = this;
    }
    async presentMedium() {
      this.presented = 'medium';
      res.widget = this;
    }
    async presentLarge() {
      this.presented = 'large';
      res.widget = this;
    }
  }

  class Notification implements MockNotification {
    identifier = '';
    threadIdentifier?: string;
    title?: string;
    body?: string;
    triggerDate?: Date;
    scriptName?: string;
    sound?: string;
    setTriggerDate(d: Date) {
      this.triggerDate = d;
    }
    daily?: string;
    setDailyTrigger(h: number, m: number) {
      this.daily = `${h}:${String(m).padStart(2, '0')}`;
    }
    async schedule() {
      const i = pending.findIndex((p) => p.identifier === this.identifier);
      if (i >= 0) pending.splice(i, 1);
      pending.push(this);
    }
    static async allPending() {
      return [...pending];
    }
    static removePending(ids: string[]) {
      res.removed.push(...ids);
      for (const id of ids) {
        const i = pending.findIndex((p) => p.identifier === id);
        if (i >= 0) pending.splice(i, 1);
      }
    }
  }

  class Alert {
    title = '';
    message = '';
    actions: string[] = [];
    fields: string[] = [];
    addAction(a: string) {
      this.actions.push(a);
    }
    addDestructiveAction(a: string) {
      this.actions.push(a);
    }
    addCancelAction() {}
    addTextField(_p: string, v = '') {
      this.fields.push(v);
    }
    addSecureTextField(_p: string, v = '') {
      this.fields.push(v);
    }
    textFieldValue(i: number) {
      return texts.length ? texts.shift()! : this.fields[i];
    }
    async presentAlert() {
      res.alerts.push({ title: this.title, message: this.message, actions: this.actions });
      return answers.length ? answers.shift()! : -1;
    }
    async present() {
      return this.presentAlert();
    }
  }

  class UITableCell {
    title?: string;
    subtitle?: string;
    onTap?: () => void;
    rightAligned() {}
    leftAligned() {}
    centerAligned() {}
  }
  class UITableRow {
    cells: UITableCell[] = [];
    onSelect?: () => void;
    isHeader?: boolean;
    addText(title?: string, subtitle?: string) {
      const c = new UITableCell();
      c.title = title;
      c.subtitle = subtitle;
      this.cells.push(c);
      return c;
    }
    addButton(title: string) {
      const c = new UITableCell();
      c.title = title;
      this.cells.push(c);
      return c;
    }
    addImageAtURL() {
      return this.addText();
    }
    addImage(img: { sf?: string }) {
      const c = new UITableCell();
      c.title = `[${img?.sf ?? 'bild'}]`;
      this.cells.push(c);
      return c;
    }
  }
  class UITable {
    rows: UITableRow[] = [];
    addRow(r: UITableRow) {
      this.rows.push(r);
    }
    removeAllRows() {
      this.rows = [];
    }
    reload() {}
    async present() {
      res.tables.push(this);
    }
  }

  class Request {
    url: string;
    response: { statusCode: number } | null = null;
    timeoutInterval = 60;
    constructor(url: string) {
      this.url = url;
    }
    async loadJSON() {
      res.httpCalls.push(this.url);
      if (!opts.http) throw new Error('offline');
      const r = await opts.http(this.url);
      this.response = { statusCode: r.status };
      return r.json;
    }
  }

  const cals = (opts.calendars ?? ['Privat', 'Verein']).map((t) => ({ title: t, identifier: t }));
  const g = globalThis as Record<string, unknown>;
  const globals: Record<string, unknown> = {
    FileManager: { iCloud: () => fmApi, local: () => fmApi },
    Keychain: {
      contains: (k: string) => keychain.has(k),
      get: (k: string) => keychain.get(k),
      set: (k: string, v: string) => keychain.set(k, v),
      remove: (k: string) => keychain.delete(k),
    },
    Request,
    Calendar: {
      forEvents: async () => {
        if (opts.calendarDenied) throw new Error('Kein Zugriff');
        return cals;
      },
    },
    CalendarEvent: {
      between: async (s: Date, e: Date, cs: { title: string }[]) =>
        (opts.events ?? [])
          .filter((x) => x.endDate > s && x.startDate < e && cs.some((c) => c.title === x.calendar))
          .map((x) => ({ ...x, calendar: { title: x.calendar } })),
    },
    Color,
    Font: {
      boldSystemFont: font('bold'),
      systemFont: font('regular'),
      semiboldSystemFont: font('semibold'),
      mediumSystemFont: font('medium'),
    },
    ListWidget,
    Notification,
    Alert,
    UITable,
    UITableRow,
    Pasteboard: {
      copy: (s: string) => (res.pasteboard = s),
      paste: () => res.pasteboard,
    },
    Safari: { open: (u: string) => res.opened.push(u) },
    QuickLook: { present: async (x: unknown) => res.quicklook.push(x) },
    Script: {
      setWidget: (w: ListWidget) => (res.widget = w),
      complete: () => {},
      setShortcutOutput: (x: unknown) => (res.shortcutOutput = x),
      name: () => name,
    },
    Device: { isUsingDarkAppearance: () => false },
    SFSymbol: { named: (n: string) => ({ applyFont() {}, image: { sf: n } }) },
    Size: class {
      constructor(
        public w: number,
        public h: number,
      ) {}
    },
    config: { runsInApp: true, runsInWidget: false, widgetFamily: undefined, ...(opts.config ?? {}) },
    args: { widgetParameter: null, queryParameters: {}, shortcutParameter: null, ...(opts.args ?? {}) },
  };
  // Globale Objekte bleiben bis zum nächsten Lauf gesetzt, damit Callbacks (onSelect) danach noch funktionieren.
  for (const k of Object.keys(globals)) g[k] = globals[k];
  const importModule = (mod: string) => {
    const code = readFileSync(join(ROOT, `${mod}.js`), 'utf8');
    const module = { exports: {} as Record<string, unknown> };
    new Function('module', 'exports', code)(module, module.exports);
    return module.exports;
  };
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const code = readFileSync(join(ROOT, `${name}.js`), 'utf8');
  await new AsyncFunction('importModule', code)(importModule);
  return res;
}
