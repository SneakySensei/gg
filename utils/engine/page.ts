/**
 * Reading Gmail's page. Works in every Gmail display language and survives
 * restyles: elements are found by ARIA roles, element types and stable markup
 * (attributes such as `act`, `command`, `gh`, `name`, `href`, `data-*`), never by
 * visible text, aria-label or tooltip values (translated) or Gmail's generated
 * class names (change without notice). Where nothing stable exists, features
 * press Gmail's own keyboard shortcut instead.
 */

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function waitFor<T>(find: () => T | null | undefined | false, timeoutMs = 2000): Promise<T | null> {
  const end = Date.now() + timeoutMs;
  for (;;) {
    const v = find();
    if (v) return v;
    if (Date.now() > end) return null;
    await sleep(50);
  }
}

export function isShown(el: Element | null | undefined): el is HTMLElement {
  if (!el) return false;
  const r = (el as HTMLElement).getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el as HTMLElement).visibility !== 'hidden';
}

const shown = <T extends Element>(els: Iterable<T>) => Array.from(els).filter(isShown) as T[];

export function main(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[role="main"]');
}

// ---------------------------------------------------------------------------
// Where the user is

export function isEditable(el: EventTarget | null): boolean {
  const t = el as HTMLElement | null;
  if (!t || !t.tagName) return false;
  return t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
}

/** An email list is on screen. */
export function hasList(): boolean {
  return rows().length > 0;
}

/** An opened conversation is on screen (alone, or beside the list in split pane). */
export function hasThread(): boolean {
  return shown(main()?.querySelectorAll('[data-message-id]') ?? []).length > 0;
}

/** Split pane: list and conversation visible together. */
export function isSplitPane(): boolean {
  return hasList() && hasThread();
}

/** Gmail's own dialogs (not compose windows) are open. */
export function dialogOpen(): boolean {
  return shown(document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"]')).length > 0;
}

export function hasTextSelection(): boolean {
  return (window.getSelection()?.toString().trim().length ?? 0) > 0;
}

/** Views where Gmail's "v" already means "Move to". */
export function inInboxLikeView(): boolean {
  return /^#(inbox|imp|snoozed|spam|trash|category|label)\b/.test(location.hash || '#inbox');
}

// ---------------------------------------------------------------------------
// The email list

/** Email rows: rows of the list grid that have a selection checkbox. */
export const ROW_SELECTOR = 'table[role="grid"] tr[role="row"]';

export function isEmailRow(el: Element | null | undefined): el is HTMLTableRowElement {
  return !!el?.matches(ROW_SELECTOR) && !!el.querySelector('[role="checkbox"]');
}

export function rows(): HTMLTableRowElement[] {
  return shown(main()?.querySelectorAll<HTMLTableRowElement>(ROW_SELECTOR) ?? []).filter(isEmailRow);
}

export function checkboxOf(row: Element | null | undefined): HTMLElement | null {
  return row?.querySelector<HTMLElement>('[role="checkbox"]') ?? null;
}

export function isChecked(row: Element): boolean {
  return checkboxOf(row)?.getAttribute('aria-checked') === 'true';
}

export function selectedRows(): HTMLTableRowElement[] {
  return rows().filter(isChecked);
}

/** Unread rows show their sender (the element carrying `email`) in bold. */
export function isUnread(row: Element | null | undefined): boolean {
  const sender = row?.querySelector('[email]');
  return !!sender && Number(getComputedStyle(sender).fontWeight) >= 600;
}

/** Gmail's keyboard cursor row (moved by j / k): the grid's roving tabindex. */
export function cursorRow(): HTMLTableRowElement | null {
  return rows().find((r) => r.getAttribute('tabindex') === '0') ?? null;
}

// ---------------------------------------------------------------------------
// Finding controls by markup

/** First visible element matching `selector` inside `scope`. */
export function visible<T extends HTMLElement = HTMLElement>(selector: string, scope: ParentNode = document): T | null {
  return (Array.from(scope.querySelectorAll<T>(selector)).find(isShown) as T | undefined) ?? null;
}

/**
 * Gmail's toolbar buttons carry an `act` code that doesn't depend on language:
 * 1 mark read, 2 mark unread, 7 archive, 8 move to Inbox, 9 report spam,
 * 10 delete, 19 back to list, 95 add to Tasks, 290 snooze.
 */
export function toolbarButton(act: number): HTMLElement | null {
  return visible(`[role="button"][act="${act}"]`);
}

/** The open menu (Gmail renders menus as role="menu" popups). */
export function openMenu(): HTMLElement | null {
  const menus = Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]')).filter(isShown);
  return menus[menus.length - 1] ?? null;
}

/** A realistic click: Gmail's custom buttons listen for mousedown/mouseup. */
export function clickLikeUser(el: Element | null | undefined): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  el.dispatchEvent(new MouseEvent('mouseover', at));
  el.dispatchEvent(new MouseEvent('mousedown', at));
  el.dispatchEvent(new MouseEvent('mouseup', at));
  el.dispatchEvent(new MouseEvent('click', at));
  return true;
}

// ---------------------------------------------------------------------------
// Conversation and compose

export interface MessageInfo {
  from: string;
  to: string;
  date: string;
  subject: string;
  html: string;
  text: string;
}

/** Expanded messages in the open conversation, oldest first. */
export function openMessages(): MessageInfo[] {
  const subject = main()?.querySelector('h2[data-thread-perm-id]')?.textContent?.trim() ?? '';
  return shown(main()?.querySelectorAll<HTMLElement>('[data-message-id]') ?? []).flatMap((msg) => {
    // The body sits in Gmail's logged (jslog) wrapper: div[jslog][id] > div[id].
    const body = msg.querySelector<HTMLElement>('div[jslog][id] > div[id]');
    if (!isShown(body)) return [];
    const person = (el: Element) => {
      const name = el.getAttribute('name') || el.textContent?.trim() || '';
      const email = el.getAttribute('email') || '';
      return email && name && name !== email ? `${name} <${email}>` : email || name;
    };
    const people = Array.from(msg.querySelectorAll('[email]'));
    const [sender, ...recipients] = people;
    const dated = Array.from(msg.querySelectorAll<HTMLElement>('[title]')).find((el) => /\d{4}|\d:\d\d/.test(el.title));
    return [
      {
        from: sender ? person(sender) : '',
        to: recipients.map(person).filter(Boolean).join(', '),
        date: dated?.title ?? '',
        subject,
        html: body.innerHTML,
        text: body.innerText.trim(),
      },
    ];
  });
}

const COMPOSE = '[data-compose-id]';
const COMPOSE_BODY = '[contenteditable="true"][g_editable="true"]';

/** The message body editor of the visible compose / reply window. */
export function composeBody(): HTMLElement | null {
  const bodies = shown(document.querySelectorAll<HTMLElement>(COMPOSE_BODY));
  return bodies[bodies.length - 1] ?? null;
}

/** The compose window (new message or inline reply) holding `from`, or the last one opened. */
export function activeCompose(from: Element | null): HTMLElement | null {
  const own = from?.closest<HTMLElement>(COMPOSE);
  if (own?.querySelector(COMPOSE_BODY)) return own;
  return composeBody()?.closest<HTMLElement>(COMPOSE) ?? null;
}

export function accountEmail(): string | null {
  return document.title.match(/[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}/)?.[0] ?? null;
}
