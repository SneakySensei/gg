# CLAUDE.md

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
