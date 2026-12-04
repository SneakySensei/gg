# CLAUDE.md

## Finding Gmail's elements (required)

GG must work in every Gmail display language and survive Gmail restyles.

- **Allowed:** ARIA roles (`role="button"`, `role="main"`…), element types
  (`tr`, `input[type="radio"]`), and stable markup: attributes such as `href`,
  `name`, `type`, `data-*`, `email`, Gmail's action attributes (e.g. `act`,
  `command`), state attributes (`aria-checked`, `aria-expanded`), and position in
  the page structure.
- **Not allowed:** matching visible text, `aria-label`, `data-tooltip` or `title`
  values (they are translated), and Gmail's generated class names (`.zA`, `.a3s`…,
  they change without notice).
- If a control has no language-independent hook, use Gmail's own keyboard
  shortcut for it instead, or leave the feature out. Never add an English-only path.
- Verify new selectors against live Gmail, ideally in a non-English language.

## Changelog (required)

`CHANGELOG.md` uses the [Keep a Changelog](https://keepachangelog.com) format and
must stay current.

- **Every change:** when you make a change that affects users of the extension
  (features, fixes, behaviour, permissions, appearance, supported browsers) or how
  it is released, add a short, user-facing line under `## [Unreleased]` in the
  right group (`Added`, `Changed`, `Fixed`, `Removed`, `Security`). Do this in
  the same commit as the change. Internal-only work (refactors, tests, the
  landing site under `site/`) needs no entry unless it changes behaviour.
- **Creating a release:** before running `bun pm version <patch|minor|major>`,
  rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` (the new version and
  today's date), add a fresh empty `## [Unreleased]` above it, and update the
  compare links at the bottom. Commit that changelog edit, then run
  `bun pm version`, so the tagged release commit contains its own changelog
  section. Push with `git push --follow-tags` (only when asked to push).
- The release workflow (`.github/workflows/release.yml`) copies the tagged
  version's section into the GitHub Release notes, so a release without a
  section falls back to an auto-generated commit list. Never release without one.
