# Agent guidelines

Wazoo's shared rules are in the
[workspace guide](https://github.com/wazootech/workspace/blob/main/AGENTS.md#code-health-standards).
This repository's own:

- Set up with `bun install`. Before pushing, run `bun run ci` (format, lint, type
  check, tests).
- Consumers install this repository from GitHub at a commit SHA, so `src/` is
  what they run. Keep it plain JavaScript that needs no build: Node.js doesn't
  load TypeScript from `node_modules`. Types are in `src/mod.d.ts`, and the type
  check fails if `src/mod.js` disagrees with them.
- `bun run check:package` installs your last commit from Git and uses it on
  Node.js, Bun and Deno, which must all be on your PATH.
  `scripts/check-package.ts` lists every exported name; update the list when you
  add or remove one.
- Keep it free of runtime dependencies.
- Don't add `build`, `prepare` or install scripts to `package.json`: npm would
  then install the development tools in every consumer.
- It only counts words. Never describe it, or use its output, as sanitized HTML.
- Every pattern in `src/strip-markup.js` must take linear time. When you add or
  change one, add input that could slow it down to
  `test/unit/long_input_test.ts`.
