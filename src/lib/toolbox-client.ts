// Browser side of the Toolbox: talks to the engine in a Web Worker and holds
// the small helpers every tool page shares.

export type Result = { ok: boolean; error?: string; [key: string]: any };

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (r: Result) => void>();

function engine(): Worker | null {
  if (worker) return worker;
  const src = document.querySelector<HTMLElement>('[data-toolbox-worker]')?.dataset.toolboxWorker;
  if (!src) return null;
  worker = new Worker(src);
  worker.onmessage = (e: MessageEvent<{ id: number; result: Result }>) => {
    pending.get(e.data.id)?.(e.data.result);
    pending.delete(e.data.id);
  };
  worker.onerror = () => {
    for (const [id, resolve] of pending) resolve({ ok: false, error: 'The Toolbox engine stopped. Reload the page to try again.' });
    pending.clear();
    worker = null;
  };
  return worker;
}

/**
 * Runs one engine operation. Never throws: failures come back as `ok: false`.
 *
 * Every result carries `dart`, the program that gives the same answer with
 * the library; it goes to the page's "Do the same in Dart" panel. Pass
 * `quiet` for a helper call (a random key for a form) that should not.
 */
export function call(op: string, args: Record<string, unknown> = {}, { quiet = false } = {}): Promise<Result> {
  const w = engine();
  if (!w) return Promise.resolve({ ok: false, error: 'The Toolbox engine is missing from this build.' });
  const id = ++seq;
  return new Promise<Result>((resolve) => {
    pending.set(id, resolve);
    w.postMessage({ id, op, args });
  }).then((r) => {
    if (!quiet && r.ok && typeof r.dart === 'string') showDart(r.dart);
    return r;
  });
}

const TOKEN = /(\/\/[^\n]*)|('(?:[^'\\\n]|\\.)*')|\b(import|final|const|var|void|for|in|if|else|return|true|false|null|try|catch|on|throw|await|async)\b|\b(0x[0-9a-fA-F]+|\d+)\b|\b([A-Z][A-Za-z0-9]*)\b/g;
const KIND = ['', 'tk-c', 'tk-s', 'tk-k', 'tk-n', 'tk-t'];

/** Dart source as text and coloured spans: comments, strings, keywords, numbers, types. */
function highlight(code: string): Node[] {
  const out: Node[] = [];
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index! > at) out.push(document.createTextNode(code.slice(at, m.index)));
    const span = document.createElement('span');
    span.className = KIND[m.slice(1).findIndex((g) => g !== undefined) + 1];
    span.textContent = m[0];
    out.push(span);
    at = m.index! + m[0].length;
  }
  out.push(document.createTextNode(code.slice(at)));
  return out;
}

/** Puts `code` in the "Do the same in Dart" panel, in place of the example. */
function showDart(code: string) {
  const live = document.querySelector<HTMLElement>('[data-tb-dart-live]');
  if (!live) return;
  live.querySelector('code')!.replaceChildren(...highlight(code));
  live.hidden = false;
  document.querySelector<HTMLElement>('[data-tb-dart-static]')?.setAttribute('hidden', '');
  const note = document.querySelector<HTMLElement>('[data-tb-dart-note]');
  if (note) note.textContent = 'The calls behind your last result. Copy it into a Dart file and run it.';
}

/**
 * Wraps a live tool update so only the newest call's result is used, and calls
 * are spaced by `ms` while the person types.
 */
export function live(run: () => Promise<void>, ms = 120) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (now = false) => {
    clearTimeout(timer);
    if (now) void run();
    else timer = setTimeout(() => void run(), ms);
  };
}

/** A counter that tells a running call whether a newer one has started. */
export function latest() {
  let n = 0;
  return () => {
    const mine = ++n;
    return () => mine === n;
  };
}

/**
 * Fills `field` with what `make` returns, such as a random key. A value typed
 * in the meantime stays. The first fill waits for the engine to load, so a form
 * waits for `ready()` before it reads the field.
 */
export function filler(field: HTMLInputElement | HTMLTextAreaElement, make: () => Promise<string>) {
  const start = latest();
  let last = Promise.resolve();
  const run = async () => {
    const isLatest = start();
    const before = field.value;
    const value = await make();
    if (value && isLatest() && field.value === before) field.value = value;
  };
  return { fill: () => (last = run()), ready: () => last };
}

export const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;
export const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll(sel)] as T[];

/** The value of the checked radio named `name` inside `root`. */
export const radio = (root: ParentNode, name: string) => (root.querySelector(`input[name="${name}"]:checked`) as HTMLInputElement | null)?.value ?? '';

export function showError(el: HTMLElement, message?: string | null) {
  el.textContent = message ?? '';
  el.hidden = !message;
}

const working = new WeakMap<HTMLButtonElement, { label: string; runs: number }>();

/** Disables a button and shows a spinner while `work` runs. Runs may overlap: the last one to end puts the label back. */
export async function busy<T>(button: HTMLButtonElement, work: () => Promise<T>): Promise<T> {
  const state = working.get(button) ?? { label: button.innerHTML, runs: 0 };
  working.set(button, state);
  state.runs++;
  button.disabled = true;
  button.innerHTML = `<span class="tb-spinner" aria-hidden="true"></span>${button.dataset.busy ?? 'Working…'}`;
  try {
    return await work();
  } finally {
    if (--state.runs === 0) {
      working.delete(button);
      button.disabled = false;
      button.innerHTML = state.label;
    }
  }
}

const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"></rect><path d="M5 15V5a1 1 0 0 1 1-1h10"></path></svg>';
const DONE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12l5 5L20 7"></path></svg>';

/** A copy button for `text()`. */
export function copyButton(label: string, text: () => string): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tb-copy';
  b.setAttribute('aria-label', `Copy ${label}`);
  b.innerHTML = COPY_ICON;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text());
      b.classList.add('is-done');
      b.innerHTML = DONE_ICON;
      setTimeout(() => {
        b.classList.remove('is-done');
        b.innerHTML = COPY_ICON;
      }, 1200);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  });
  return b;
}

/** Fills `list` with label/value rows, each with a copy button (copying `copy` when given, else the value). */
export function renderRows(list: HTMLElement, rows: { name: string; value: string | null; note?: string; copy?: string }[]) {
  list.replaceChildren(
    ...rows.map((r) => {
      const row = document.createElement('div');
      row.className = 'tb-out';
      const name = document.createElement('div');
      name.className = 'tb-out-name';
      name.textContent = r.name;
      const value = document.createElement('div');
      value.className = 'tb-out-value';
      if (r.value == null) {
        value.classList.add('is-muted');
        value.textContent = r.note ?? '';
        row.append(name, value);
      } else {
        value.textContent = r.value;
        row.append(name, value, copyButton(r.name, () => r.copy ?? r.value ?? ''));
      }
      return row;
    }),
  );
}

/** Long hex cut in the middle, with its size in bytes. */
export const short = (hex: string) => (hex.length <= 96 ? hex : `${hex.slice(0, 48)}…${hex.slice(-16)}  (${(hex.length / 2).toLocaleString('en-US')} bytes)`);

/** A row for `renderRows` that shows long hex cut short and copies all of it. */
export const shortHex = (name: string, hex: string) => ({ name, value: short(hex), copy: hex });

/** Wires every `[data-copy-from]` button on the page to copy that element's value or text. */
export function wireCopyButtons(root: ParentNode = document) {
  for (const holder of $$(root, '[data-copy-from]')) {
    const target = () => document.getElementById(holder.dataset.copyFrom!) as HTMLInputElement | HTMLElement | null;
    const btn = copyButton(holder.dataset.copyLabel ?? 'value', () => {
      const t = target();
      return t && 'value' in t ? (t as HTMLInputElement).value : (t?.textContent ?? '');
    });
    holder.replaceWith(btn);
  }
}
