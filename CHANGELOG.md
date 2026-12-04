# Changelog

All notable changes to GG – Greater experience for Gmail™ are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.2] - 2026-12-05

### Fixed
- GG now works in every Gmail display language, not just English: the one-time
  shortcut setup, hover hints, Move to Inbox, Unsubscribe, Attach, Schedule send,
  Edit subject, Reply to intro, RSVP, closing notifications and the Appearance
  options no longer depend on English text.
- Fewer breakages when Gmail updates its page: GG no longer relies on Gmail's
  internal style names.

### Changed
- Hover hints now show on Gmail's toolbar, compose and navigation controls, in
  your Gmail language. Hints on the buttons that appear inside an email row were
  removed.

## [1.0.1] - 2026-12-05

### Changed
- Releases are now published to the Chrome Web Store and Firefox Add-ons
  automatically when a version tag is pushed. The extension itself is unchanged
  from 1.0.0.

## [1.0.0] - 2026-11-27

First public release, on the Chrome Web Store and Firefox Add-ons.

### Added
- Keyboard shortcuts for Gmail, with nudges that teach them as you work.
- Appearance presets to reshape Gmail's layout and density.
- Settings page with a global on/off switch and per-section reset.
- One-time setup that turns on Gmail's own keyboard shortcuts for each account.
- Welcome splash on first install.

[Unreleased]: https://github.com/SneakySensei/gg/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/SneakySensei/gg/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/SneakySensei/gg/releases/tag/v1.0.1
[1.0.0]: https://github.com/SneakySensei/gg/commits/3305cf6
