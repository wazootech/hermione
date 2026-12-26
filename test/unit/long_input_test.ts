import { ok } from "node:assert/strict";
import { describe, it } from "node:test";
import { readingTime } from "../../src/mod.js";

const LENGTH = 300_000;

/** LIMIT is far above the usual time (well under 0.5 s) for a slow machine. */
const LIMIT = 4000;

/** PIECES are repeated to make each pattern start often and never finish. */
const PIECES =
  "< <a <a< <pre <pre> </pre <!-- <script> <style> ` ``` ~~~ [ ![ ]( ](a( ](() ](a(b) ][ [a]: & &# &#x http:// _ * - > a 語 `<"
    .split(" ")
    .concat('<a b="', `<a b="' c='" d="`, "<p hidden>", "<p hidden></p>")
    .concat("` `` ", "`` ` ``` ", "`a\n\n", "<!--\n\n", "<script>\n\n")
    .concat("$$ ", "$$$a", "$$a\n\n", "[^", "[^a]: ", "+++\n")
    .concat("    a\n\n", "- a\n\n    b\n", "\n \n")
    .concat("{ ", "{ '", "'\\'", "`\\`", "{`", "{/*", "/* ", "// ", "<A b={")
    .concat("import a\n\n", "import {\n\n", "export (\n\n")
    .concat("</script ", "<title><i>", "= ", "\\<")
    .concat(" ", "\n", "</pre ", "```\n", "---\n", "[a]:\n");

/** PREFIXES open something that the repeated piece then leaves open. */
const PREFIXES = [
  "",
  "](",
  "![",
  "<a ",
  '<a b="',
  "`",
  "<pre>",
  "<script>",
  "{",
  "export (",
  "---\n",
];

describe("long input", () => {
  for (const piece of PIECES) {
    it(
      `stays fast for repeated ${JSON.stringify(piece)}`,
      { timeout: 60_000 },
      () => {
        const body = piece.repeat(Math.ceil(LENGTH / piece.length));
        for (const prefix of PREFIXES) {
          const start = performance.now();
          readingTime(prefix + body);
          readingTime(prefix + body, { mdx: true });
          const time = performance.now() - start;
          ok(time < LIMIT, `${JSON.stringify(prefix)}: ${time} ms`);
        }
      },
    );
  }
});
