# Agent guidelines

Wazoo's shared rules are in the
[workspace guide](https://github.com/wazootech/workspace/blob/main/AGENTS.md#code-health-standards).
This repository's own:

- Set up with `bun install`. Before pushing, run `bun run ci` (format, lint, type
  check, tests).
- `bun run build && bun run check:package` installs the packed package in an
  empty project and uses it on Node.js, Bun and Deno, which must all be on your
  PATH. `scripts/check-package.ts` lists every exported name; update the list
  when you add or remove one.
- Keep it free of runtime dependencies. The build fails if the output imports
  anything.
- It only counts words. Never describe it, or use its output, as sanitized HTML.
- Every pattern in `src/strip-markup.ts` must take linear time. When you add or
  change one, add input that could slow it down to
  `test/unit/long_input_test.ts`.
- There is no publish workflow yet, so a merge to `main` publishes nothing.
