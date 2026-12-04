# Contributing to GG

Thanks for helping make Gmail faster. Bug reports, ideas and pull requests are all welcome.

## Reporting bugs and requesting features

Use [GitHub Issues](https://github.com/SneakySensei/gg/issues/new/choose) and pick the
**Bug report** or **Feature request** form. Before filing a bug, check that Gmail's own
keyboard shortcuts are on (Gmail Settings → General → Keyboard shortcuts on): most of
GG's shortcuts rely on them.

Never include email contents, addresses or other personal details in an issue or screenshot.

## Making a change

1. **Open an issue first** for anything bigger than a small fix, so we can agree on the
   approach before you spend time on it.
2. Fork the repository and create a branch from `main`.
3. Set up and run the extension (needs [Bun](https://bun.sh)):
   ```sh
   bun install
   bun run dev            # Chromium, with hot reload
   bun run dev:firefox    # Firefox 128+
   ```
   See the [README](README.md#develop) for browser profile setup.
4. Make your change, then check it:
   ```sh
   bun run compile        # type-check
   bun run release:check  # type-check and build both store zips
   ```
   Test it in Gmail in both a Chromium browser and Firefox where you can.
5. Add a line for any change users would notice under `## [Unreleased]` in
   [CHANGELOG.md](CHANGELOG.md), in the right group (`Added`, `Changed`, `Fixed`,
   `Removed`, `Security`).
6. Open a pull request that says what changed and why, and links the issue.

## Guidelines

- **Privacy first.** GG runs entirely in the browser. Don't add network requests,
  analytics, remote code or new permissions; changes that need one will need a strong
  reason and a privacy policy update.
- **Find Gmail's elements in a way that works in every language and survives
  restyles.** Use ARIA roles, element types and stable markup (attributes such as
  `href`, `name`, `type`, `data-*` and Gmail's action attributes) plus page structure
  (see `utils/engine/page.ts`). Never match visible text, `aria-label`, tooltips or
  titles: they change with the user's language. Never use Gmail's generated class
  names: they change without notice. When a control has no such hook, prefer
  pressing Gmail's own keyboard shortcut instead.
- **Original work only.** Don't copy code from other extensions. Ideas for shortcuts
  are fine; their implementations must be written fresh.
- **Keep shortcuts optional.** New shortcuts go in `utils/shortcuts.ts` with an id,
  group and default, so users can turn them off on the settings page. Shortcuts that
  change behaviour aggressively should start turned off.
- Keep pull requests focused on one change.

## Releases

Releases are made by the maintainer: tagging a version publishes it to the Chrome Web
Store and Firefox Add-ons automatically. Contributors don't need to bump the version.
