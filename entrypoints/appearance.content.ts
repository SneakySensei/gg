import '@/assets/appearance.css';
import { GLOBAL_KEY } from '@/utils/shortcuts';
import { APPEARANCE_DEFS, APPEARANCE_KEY, normalizeAppearance, type AppearanceSettings } from '@/utils/appearance';

/**
 * Applies Appearance switches as classes on <html>. Runs at document_start so
 * hidden parts of Gmail don't flash on screen before being hidden. The CSS
 * itself finds Gmail's elements by markup only (see assets/appearance.css).
 */
export default defineContentScript({
  matches: ['*://mail.google.com/*'],
  runAt: 'document_start',
  async main() {
    const apply = (s: AppearanceSettings) => {
      const root = document.documentElement;
      for (const def of APPEARANCE_DEFS) root.classList.toggle(def.className, s[def.id]);
    };

    // The kill switch (GLOBAL_KEY false) shows Gmail untouched.
    const load = async () => {
      const data = await browser.storage.sync.get([APPEARANCE_KEY, GLOBAL_KEY]);
      const s = normalizeAppearance(data[APPEARANCE_KEY]);
      if (data[GLOBAL_KEY] === false) for (const def of APPEARANCE_DEFS) s[def.id] = false;
      apply(s);
    };
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === 'sync' && (APPEARANCE_KEY in changes || GLOBAL_KEY in changes)) void load();
    });
    await load();
  },
});
