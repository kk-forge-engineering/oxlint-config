# Changelog

Earlier releases are on [GitHub](https://github.com/kk-forge-engineering/oxlint-config/releases).

## [Unreleased]

### Fixed

- Layer checks count literal dynamic imports with dollar signs or escaped characters in module paths.
- Layer checks resolve a file's imports again after the package's import mappings change, even when the file stays the same.
