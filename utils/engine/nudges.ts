/**
 * Shortcut nudges: hovering a Gmail control shows "<its name>  <key>" in place
 * of Gmail's tooltip, so shortcuts are learned while using the mouse.
 *
 * Controls are recognised by markup that doesn't change with Gmail's language
 * (toolbar `act` codes, compose `command` names, `gh` hooks, link targets). The
 * name shown is Gmail's own tooltip text, so it appears in the user's language.
 */
import { isEnabled, type ShortcutId, type ShortcutSettings } from '@/utils/shortcuts';
import { TOAST_ID } from './ui';

const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

/** GG's key when that shortcut is on, otherwise Gmail's own key (or nothing). */
type Keys = string | { gg: ShortcutId; key: string; gmail?: string };

/** Gmail toolbar buttons by their `act` code. */
const BY_ACT: Record<string, Keys> = {
  '7': 'E', // Archive
  '9': '!', // Report spam
  '10': { gg: 'DELETE_KEY', key: 'Del', gmail: '#' }, // Delete
  '1': 'Shift + I', // Mark as read
  '2': { gg: 'TOGGLE_UNREAD', key: 'U', gmail: 'Shift + U' }, // Mark as unread
  '290': 'B', // Snooze
  '95': 'Shift + T', // Add to Tasks
  '8': { gg: 'MOVE_INBOX', key: 'V' }, // Move to Inbox
  '19': { gg: 'ESCAPE_SMART', key: 'Esc', gmail: 'U' }, // Back to list
};

/** Other controls, matched by a selector on the element itself. */
const BY_SELECTOR: [selector: string, keys: Keys][] = [
  ['[gh="cm"]', 'C'], // Compose
  ['form[role="search"] input[name="q"]', '/'], // Search mail
  ['[data-compose-id] [command="Files"]', { gg: 'ATTACH_FILE', key: `${MOD} + Shift + A` }],
  ['[data-compose-id] [role="button"][data-tooltip-delay]:not([aria-haspopup])', `${MOD} + Enter`], // Send
  ['[data-compose-id] [role="button"][data-tooltip-delay][aria-haspopup="true"]', { gg: 'SCHEDULE_SEND', key: `${MOD} + Shift + L` }],
];

/** Left-hand navigation links (by target) → Gmail's "go to" shortcuts. */
const NAV: Record<string, string> = {
  '#inbox': 'G + I',
  '#starred': 'G + S',
  '#snoozed': 'G + B',
  '#sent': 'G + T',
  '#drafts': 'G + D',
  '#all': 'G + A',
};

const LINK_HINT = 'Select text, then paste a URL to link it';

let getSettings: () => ShortcutSettings = () => ({});
let tip: HTMLDivElement | null = null;
let style: HTMLStyleElement | null = null;
let current: HTMLElement | null = null;

const CSS = `
html.gg-nudging [role="tooltip"]:not(.gg-nudge){display:none!important}
.gg-nudge{position:fixed;z-index:2147483646;display:flex;align-items:center;gap:8px;pointer-events:none;
  padding:7px 10px;border-radius:8px;background:#161618;color:#f5f5f3;font:500 12.5px 'Google Sans',Roboto,Arial,sans-serif;
  box-shadow:0 4px 14px rgba(0,0,0,.22);opacity:0;transform:translateY(2px);transition:opacity .12s,transform .12s;white-space:nowrap}
.gg-nudge.on{opacity:1;transform:none}
.gg-nudge kbd{font:600 11.5px ui-monospace,SFMono-Regular,Consolas,monospace;padding:2px 6px;border-radius:5px;
  background:rgba(57,142,255,.18);color:#9cc5ff;border:1px solid rgba(57,142,255,.35)}
.gg-nudge .gg-plus{opacity:.55}`;

/** Gmail's own name for a control (its tooltip or aria-label), for display only. */
function nameOf(el: Element): string {
  const d = (el as HTMLElement).dataset ?? {};
  // Labels we've temporarily moved into data-gg-* count too (see stash()).
  const label =
    el.getAttribute('data-tooltip') || d.ggTooltip || el.getAttribute('aria-label') || el.getAttribute('title') || d.ggTitle || '';
  // Strip a trailing key hint Gmail adds, e.g. "Archive (e)" or "Send ‪(Ctrl-Enter)‬".
  return label.replace(/\s*[\u202a-\u202e]*\([^)]{1,24}\)[\u202a-\u202e]*\s*$/, '').trim();
}

function keysFor(k: Keys): string | null {
  if (typeof k === 'string') return k;
  return isEnabled(getSettings(), k.gg) ? k.key : (k.gmail ?? null);
}

function keysOf(el: Element): Keys | 'link' | null {
  const act = el.getAttribute('act');
  if (act && el.getAttribute('role') === 'button') return BY_ACT[act] ?? null;
  if (el.matches('[data-compose-id] [command="+link"]')) return 'link';
  if (el.tagName === 'A' && el.closest('[role="navigation"]')) {
    const hash = (el.getAttribute('href') ?? '').replace(/^[^#]*/, '');
    return NAV[hash] ?? null;
  }
  for (const [selector, keys] of BY_SELECTOR) if (el.matches(selector)) return keys;
  return null;
}

/** Find the hovered control we have a nudge for. */
function resolve(start: Element): { el: HTMLElement; name: string; keys: string | null; link?: boolean } | null {
  for (let el: Element | null = start; el && el !== document.body; el = el.parentElement) {
    if (el.id === TOAST_ID) return null;
    const entry = keysOf(el);
    if (!entry) continue;
    const name = nameOf(el);
    if (entry === 'link') {
      return isEnabled(getSettings(), 'PASTE_AS_LINK') ? { el: el as HTMLElement, name, keys: null, link: true } : null;
    }
    const keys = keysFor(entry);
    return keys && name ? { el: el as HTMLElement, name, keys } : null;
  }
  return null;
}

/** Hide Gmail's tooltip text while ours shows; restored on leave. */
function stash(el: HTMLElement) {
  for (const node of [el, ...Array.from(el.querySelectorAll<HTMLElement>('[data-tooltip], [title]'))]) {
    for (const a of ['data-tooltip', 'title'] as const) {
      const v = node.getAttribute(a);
      if (v) {
        node.dataset[`gg${a === 'title' ? 'Title' : 'Tooltip'}`] = v;
        node.removeAttribute(a);
      }
    }
  }
}

function unstash(el: HTMLElement | null) {
  if (!el) return;
  for (const node of [el, ...Array.from(el.querySelectorAll<HTMLElement>('[data-gg-tooltip], [data-gg-title]'))]) {
    if (node.dataset.ggTooltip) node.setAttribute('data-tooltip', node.dataset.ggTooltip);
    if (node.dataset.ggTitle) node.setAttribute('title', node.dataset.ggTitle);
    delete node.dataset.ggTooltip;
    delete node.dataset.ggTitle;
  }
}

function render(name: string, keys: string | null, link?: boolean) {
  const t = tip!;
  t.replaceChildren();
  if (link) {
    t.textContent = LINK_HINT;
    return;
  }
  const label = document.createElement('span');
  label.textContent = name;
  t.append(label);
  keys!.split(/\s*\+\s*/).forEach((k, i) => {
    if (i) {
      const plus = document.createElement('span');
      plus.className = 'gg-plus';
      plus.textContent = '+';
      t.append(plus);
    }
    const kbd = document.createElement('kbd');
    kbd.textContent = k;
    t.append(kbd);
  });
}

function place(anchor: HTMLElement) {
  const t = tip!;
  const a = anchor.getBoundingClientRect();
  const w = t.offsetWidth;
  const h = t.offsetHeight;
  const below = a.bottom + 8 + h < innerHeight;
  t.style.top = `${below ? a.bottom + 8 : a.top - h - 8}px`;
  t.style.left = `${Math.min(Math.max(8, a.left + a.width / 2 - w / 2), innerWidth - w - 8)}px`;
}

function hide() {
  tip?.classList.remove('on');
  document.documentElement.classList.remove('gg-nudging');
  unstash(current);
  current = null;
}

function onOver(e: PointerEvent) {
  const target = e.target instanceof Element ? e.target : null;
  const found = target ? resolve(target) : null;
  if (!found) {
    if (current && !(target && current.contains(target))) hide();
    return;
  }
  if (found.el === current) return;
  hide();
  current = found.el;
  stash(found.el);
  render(found.name, found.keys, found.link);
  tip!.classList.add('on');
  document.documentElement.classList.add('gg-nudging');
  place(found.el);
}

const onDown = () => hide();

export function setNudgesEnabled(enabled: boolean, settings: () => ShortcutSettings): void {
  getSettings = settings;
  if (enabled && !tip) {
    if (!document.body) return; // called again once the page has loaded
    style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    tip = document.createElement('div');
    tip.className = 'gg-nudge';
    tip.setAttribute('role', 'tooltip');
    document.body.append(tip);
    document.addEventListener('pointerover', onOver, true);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('blur', onDown);
  } else if (!enabled && tip) {
    document.removeEventListener('pointerover', onOver, true);
    document.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('blur', onDown);
    hide();
    tip.remove();
    style?.remove();
    tip = null;
    style = null;
  }
}
