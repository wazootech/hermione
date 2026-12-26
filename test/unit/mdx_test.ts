import { strictEqual } from "node:assert/strict";
import { describe, it } from "node:test";
import { readingTime } from "../../src/mod.js";

/** words counts the words of an MDX text. */
const words = (text: string) => readingTime(text, { mdx: true }).words;

/** plain counts the words of the same text as Markdown. */
const plain = (text: string) => readingTime(text).words;

describe("MDX", () => {
  it("skips imports and exports", () => {
    strictEqual(words("export const a = 1;\n\none"), 1);
    strictEqual(words('---\na: b\n---\n\nimport A from "a";\n\none'), 1);
    strictEqual(words('import A from "a"\nimport B from "b"\n \none'), 1);
    strictEqual(
      words("one\n\nexport const a = {\n  b: 1,\n\n  c: 2 };\n\ntwo"),
      2,
    );
    strictEqual(words("export const A = () => (\n<b>\n\na</b>\n)\n\none"), 1);
    strictEqual(words("one\n\nexport const a = 1"), 1);
  });

  it("reads strings and comments in code", () => {
    strictEqual(words("export const a = '(\\'(';\n\none"), 1);
    strictEqual(words('{"\\"}"} one {`\\`}`} two'), 2);
    strictEqual(words("export const a = `\n\n{`; // it's {\n\none"), 1);
    strictEqual(words("export const a = 1; /* {\n\n */\n\none"), 1);
    strictEqual(words('{"}" + a} one {/* } */} two {`}`} three'), 3);
    strictEqual(words("{a && <b>don't :) https://a.example</b>} one"), 1);
  });

  it("skips comments and expressions", () => {
    strictEqual(words("{/* hidden note here */} one"), 1);
    strictEqual(words("one{a}two"), 2);
    strictEqual(words("one {{ a: { b }, c }} two"), 2);
    strictEqual(words("one {a.map((b) => ({ c: b }))} two"), 2);
    strictEqual(words("one\n\n{\n  a\n\n  }\n\ntwo"), 2);
  });

  it("skips the attributes of a component and counts the text inside", () => {
    strictEqual(words("<Foo items={[1,2,3].map((x) => x + 1)} />\n\none"), 1);
    strictEqual(words('<A b="{" c={d > 1} {...e}>one *two*</A> three'), 3);
    strictEqual(words("<Title>one</Title> <title>a</title>"), 1);
    strictEqual(words("<p hidden={a}>one</p> <p hidden>b</p>"), 1);
    strictEqual(words("<A>\n\n    one\n\n</A>\n\n    two"), 2);
  });

  it("counts text that only looks like code", () => {
    strictEqual(words("one\nimport two\n\nimported exports"), 5);
    strictEqual(words("one \\{two} `{three} a`"), 4);
    strictEqual(words("$$\\frac{a}{b}$$ one"), 1);
    strictEqual(words("<b>$${a}</b> and words <b>$${b}</b>"), 2);
    strictEqual(words("use `a\n{b}` and ``{ ` {c``"), 5);
  });

  it("counts the text after code that never ends", () => {
    strictEqual(words("one {two three"), 3);
    strictEqual(words("export (one\n\ntwo"), 3);
    strictEqual(words("one <A b={two> three"), 2);
    strictEqual(words("one {/* two"), 2);
  });

  it("changes nothing without the option", () => {
    strictEqual(plain("import one two"), 3);
    strictEqual(plain("export const a = 1;\n\none"), 5);
    strictEqual(plain("one {two} \\{three}"), 3);
    strictEqual(plain('<a b={c > "d"} one'), 2);
  });
});
