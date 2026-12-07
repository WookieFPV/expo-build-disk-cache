# Contributing

Thanks for contributing to `expo-build-disk-cache`!

## Setup

This project uses [Bun](https://bun.sh/).

```bash
bun install
bun test            # run tests
bun run test:perf   # run the perf tests (see below)
bun run typecheck   # run tsc
bun run lint        # run biome, with autofix
bun run check:engines  # check runtime deps support our engines.node
bun run test:smoke  # run the packed package with node (build first)
```

`src/__tests__/resolveBuildCache.perf.test.ts` asserts wall-clock budgets against the real disk and writes up to 500Mb per case, so it is skipped unless you run `bun run test:perf`. CI does not run it - the budgets fail on slow or shared runners without anything being wrong. Run it locally when you touch the read/write path.

## Pull Requests

Branch off `main` and add tests where practical. For user-facing changes, run `bun run changeset` and commit the generated file. CI requires one when runtime `dependencies` or `engines` change.

## Releases

Changesets on `main` update a `chore: release` PR. Merging it publishes to npm.

## Reporting Issues

Use the bug report form. It asks for versions, config and `debug: true` logs.
