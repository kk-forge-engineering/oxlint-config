# Changelog

Earlier releases are on [GitHub](https://github.com/kk-forge-engineering/oxlint-config/releases).

## [Unreleased]

### Added

- The optional `ui.json` preset flags direct imports of selected UI primitives and hand-built tab lists outside `src/shared/ui`.

### Fixed

- Layer checks count literal dynamic imports with dollar signs or escaped characters in module paths.
- Layer checks resolve a file's imports again after the package's import mappings change, even when the file stays the same.

## [15.0.0] - 2026-11-24

### Changed

- Replace `#/` with `#src/` in imports and rename `#/*` to `#src/*` in `package.json`. The layer checks reject other `#` aliases except `#tests/` and platform SDK names.

[Unreleased]: https://github.com/kk-forge-engineering/oxlint-config/compare/v15.0.0...HEAD
[15.0.0]: https://github.com/kk-forge-engineering/oxlint-config/compare/v14.0.0...v15.0.0
