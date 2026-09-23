# Contributing

Thank you for improving ThreadMap and its environment manager.

1. Create a focused branch and keep unrelated changes out of the commit.
2. Run `npm run manager:test` for manager changes; it works from a fresh clone with a supported Node.js version.
3. For ThreadMap, patch, or compatibility changes, prepare the `.reference/deepseek-harness` development toolchain and use the manager to download and build the DSH releases needed by the compatibility matrix before running `npm run check`. Set `DSH_TARGET_ROOT` to the exact source under development when regenerating API types. The complete check is not a fresh-clone-only command.
4. Keep machine-specific data out of commits: `.runtime/`, `.reference/`, `.pnpm-store/`, and `node_modules/` are ignored. ThreadMap runtime JavaScript and type declarations under `packages/dsh-threadmap/lib/` are intentionally versioned; source maps and incremental compiler caches are not.
5. A DSH patch must name its exact target release, pass `git apply --check` against that clean commit, and update its registered SHA-256.
6. New machine-readable configuration files must be UTF-8 without BOM.

Please describe the tested DSH release and the verification performed in the pull request.
