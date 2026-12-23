// Uses the installed package. It fails if a result is wrong, and prints what it
// saw as one line of JSON. check-package.ts runs this same file on Node.js, Bun
// and Deno and compares the lines, so it uses only syntax and globals that all
// three have.
//
// Usage: <runtime> package-probe.mjs <package specifier>
import { deepStrictEqual } from "node:assert/strict";
import process from "node:process";

const api = await import(process.argv[2]);
const samples = {
  "": { words: 0, minutes: 0 },
  "---\ntitle: A\n---\n# One [two](https://a.example)\n\n```\nx\n```\n": {
    words: 2,
    minutes: 1,
  },
  "<p>one</p><p>two</p><pre>x</pre>": { words: 2, minutes: 1 },
  我喜欢读书: { words: 3, minutes: 1 },
  [`${"word ".repeat(239)}`]: { words: 239, minutes: 2 },
};
const results = Object.keys(samples).map((text) => api.readingTime(text));
deepStrictEqual(results, Object.values(samples));

console.log(JSON.stringify({ exports: Object.keys(api).sort(), results }));
