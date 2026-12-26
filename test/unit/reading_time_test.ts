import { deepStrictEqual, strictEqual, throws } from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_WORDS_PER_MINUTE, readingTime } from "../../src/mod.js";

/** words counts the words of a text. */
const words = (text: string) => readingTime(text).words;

describe("minutes", () => {
  it("rounds up at the default speed", () => {
    strictEqual(DEFAULT_WORDS_PER_MINUTE, 238);
    deepStrictEqual(readingTime("one"), { words: 1, minutes: 1 });
    strictEqual(readingTime("one ".repeat(238)).minutes, 1);
    strictEqual(readingTime("one ".repeat(239)).minutes, 2);
  });

  it("uses the given speed", () => {
    const text = "one ".repeat(300);
    strictEqual(readingTime(text, { wordsPerMinute: 100 }).minutes, 3);
    strictEqual(readingTime(text, { wordsPerMinute: undefined }).minutes, 2);
  });

  it("is zero only without words", () => {
    for (const text of ["", " \n\t", "🎉 — !", "---\n\n***\n\n___\n"]) {
      deepStrictEqual(readingTime(text), { words: 0, minutes: 0 }, text);
    }
  });

  it("refuses a speed that is not positive and finite", () => {
    for (const wordsPerMinute of [0, -1, Number.NaN, Infinity]) {
      throws(() => readingTime("one", { wordsPerMinute }), RangeError);
    }
  });
});

describe("words", () => {
  it("counts words, numbers and contractions, but not punctuation", () => {
    strictEqual(words("Don't panic: it costs 3.14, or 1,000 (at most)!"), 9);
    strictEqual(words("well-known snake_case"), 3);
  });

  it("counts languages without spaces between words", () => {
    strictEqual(words("我喜欢读书"), 3);
    strictEqual(words("สวัสดีครับ"), 2);
  });

  it("skips frontmatter only when it is closed", () => {
    strictEqual(words("---\ntitle: A post\n---\none two"), 2);
    strictEqual(words("\uFEFF---\r\ntitle: A post\r\n---\r\none two"), 2);
    strictEqual(words("---\none two"), 2);
    strictEqual(words("one\n\n---\n\ntwo\n\n---\n"), 2);
  });
});

describe("Markdown", () => {
  it("skips fenced code and counts inline code", () => {
    strictEqual(words("one\n\n```ts\nconst a = 1;\n```\n\ntwo"), 2);
    strictEqual(words("one\n~~~~\n~~~\ncode\n```\n~~~~\ntwo"), 2);
    strictEqual(words("> ```\n> code\n> ```\n\nrun `bun test` now"), 4);
    strictEqual(words("one\n```\ncode to the end"), 1);
    strictEqual(words("```not a fence```"), 3);
  });

  it("treats a tag in inline code as text", () => {
    strictEqual(words("a `<pre>` tag, then `</pre>`"), 5);
    strictEqual(words("use ``<script>`` and ``<!-- ` -->`` now"), 4);
    strictEqual(words("use `<script\nasync>` now"), 4);
  });

  it("ends inline code at an equal run of backticks in its paragraph", () => {
    strictEqual(words("a ``b ` <i>`` c"), 4);
    strictEqual(words("a `b `` <i> c"), 3);
    strictEqual(words("a `b\n \n<i> c`"), 3);
    strictEqual(words("a \\` b `<i>` c"), 4);
  });

  it("counts link text, but not URLs or image text", () => {
    strictEqual(words('see [the docs](https://a.example/b_(c) "Title")'), 3);
    strictEqual(words("see [the docs][ref]\n\n[ref]: https://a.example"), 3);
    strictEqual(words("one ![alt text](a.png) two"), 2);
    strictEqual(words("[![alt text](a.png)](https://a.example) one"), 1);
    strictEqual(words("one <https://a.example/b> https://a.example/c?d=e"), 1);
  });

  it("skips TOML frontmatter only when it is closed", () => {
    strictEqual(words('+++\ntitle = "a"\ndraft = false\n+++\none'), 1);
    strictEqual(words("+++\none two"), 2);
    strictEqual(words("+++\none\n---\ntwo"), 2);
  });

  it("skips footnote markers and counts the footnotes", () => {
    strictEqual(words("one[^1]\n\n[^1]: note"), 2);
    strictEqual(words("one[^a-note], two[^2]"), 2);
    strictEqual(words("run `[^a-z]` now"), 4);
  });

  it("skips math between double dollar signs", () => {
    strictEqual(words("one $$x^2 + y$$"), 1);
    strictEqual(words("one\n\n$$\na < b\nc > d\n$$\n\ntwo $$e$$ three"), 3);
    strictEqual(words("one $$ two"), 2);
    strictEqual(words("one $$ two three"), 3);
    strictEqual(words("one $$ two\n \nthree $$x$$ four"), 4);
    strictEqual(words("one $$ two\n\nthree $$x$$ four"), 4);
    strictEqual(words("one $$$ two $$$ three $5 `$$` four `$$`"), 5);
  });

  it("skips code made by indenting", () => {
    strictEqual(words("one\n\n    const a = 1;\n\ntwo"), 2);
    strictEqual(words("one\n\n    a\n\n\tb\n  \tc\ntwo"), 2);
    strictEqual(words("one\n\n    a\n  \n    b\n\n12. two\n\n    three"), 4);
    strictEqual(words("- a\n\none\n\n    b\n"), 2);
    strictEqual(words("**one**\n\n    a\n\n2.5 two\n\n    b\n"), 3);
  });

  it("counts indented text that is not code", () => {
    strictEqual(words("one\n    two\n    three"), 3);
    strictEqual(words("one\n\n   two"), 2);
    strictEqual(words("- one\n\n    two\n\n    - three\n\n        four"), 4);
    strictEqual(words("- a\n\n  b\n\n    - c d\n    - e\n\nf"), 6);
    strictEqual(words("1. a\n\n   b\n\n    c\n\nd"), 5);
    strictEqual(words("zero\n\n1. one\nlazy\n\n    two"), 5);
    strictEqual(words("one[^1]\n\n[^1]: two\n\n    three"), 3);
    strictEqual(words("one\n\n<div>\n\n    <p>two</p>\n\n    three</div>"), 3);
    strictEqual(words("\n    one\n\n    two\n"), 2);
  });

  it("ignores emphasis inside a word", () => {
    strictEqual(words("**w**ord _two_"), 2);
  });
});

describe("HTML", () => {
  it("counts the text and not the tags or attributes", () => {
    strictEqual(words('<p class="a b">one</p><p>two</p>'), 2);
    strictEqual(words("one<br/>two <b>w</b>ord <img alt='x y'>"), 3);
    strictEqual(words("5 < 6 and 7 > 3"), 5);
  });

  it("skips comments, code blocks, scripts and styles", () => {
    strictEqual(words("one <!-- a <b>c</b> --> two"), 2);
    strictEqual(words("one<!-- a -->two"), 2);
    strictEqual(words('<PRE class="a"><code>a b</code></PRE > one'), 1);
    strictEqual(words("<script>a()</script><style>b{}</style> one"), 1);
    strictEqual(words("<pre>a</pre> one <pre>b</pre> two"), 2);
  });

  it("hides the paragraph after a comment, script or style that is never closed", () => {
    strictEqual(words("one <!-- two three"), 1);
    strictEqual(words("one <script>var a = 1"), 1);
    strictEqual(words("one <style>b {}"), 1);
    strictEqual(words("one <!-- a\nb\n \ntwo <!-- c\n\nthree"), 3);
    strictEqual(words("one <script>a\n\ntwo <style>b\n\nthree"), 3);
    strictEqual(words("- one\n\n        <!-- a\n\n- two"), 2);
  });

  it("counts the text after any other part that is never closed", () => {
    strictEqual(words("<pre>one two"), 2);
    strictEqual(words("one <title> two <p hidden> three"), 3);
    strictEqual(words("<pre>a</pre> one <pre>two"), 2);
  });

  it("reads the end of a tag after its quoted attributes", () => {
    strictEqual(words('<img alt="a > b c d"> one two'), 2);
    strictEqual(words('<img alt = \'a > "b" <i>c</i>\' title="d > e"> one'), 1);
    strictEqual(words("<p title=it's>one</p> don't"), 2);
  });

  it("counts text that only looks like a tag", () => {
    strictEqual(words("a <b and <i>c</i>"), 4);
    strictEqual(words("a <b and c"), 4);
    strictEqual(words('a <b c="d <i>e</i>'), 5);
    strictEqual(words("a \\<!-- b"), 2);
  });

  it("reads comments as a browser does", () => {
    strictEqual(words("<!--> one <!---> two <!-- a --!> three"), 3);
    strictEqual(words('<!-- "a > b" <script> --> one'), 1);
  });

  it("skips scripts and styles that contain markup", () => {
    strictEqual(words('<script>if (a<b) c("<p>d</p><!--")</script > one'), 1);
    strictEqual(words("<STYLE>/* <p>a */</STYLE> one"), 1);
    strictEqual(words('one <script src="a.js"/> two'), 2);
  });

  it("skips elements that a reader does not see", () => {
    strictEqual(words("<svg><title>Logo mark</title></svg> one"), 1);
    strictEqual(words("<svg><desc>a b</desc><text>one</text></svg>"), 1);
    strictEqual(words("<svg><metadata>a</metadata></svg> one"), 1);
    strictEqual(words("<noscript>enable js</noscript> one"), 1);
    strictEqual(words("<template><p>a</p></template> one"), 1);
  });

  it("skips elements with the hidden attribute", () => {
    strictEqual(words("<p hidden>secret words</p> one"), 1);
    strictEqual(words('<div id="a" hidden="">b<div>c</div>d</div> one'), 1);
    strictEqual(words("one<span hidden>a</span>two"), 2);
    strictEqual(words('<p class="a hidden" data-hidden>one</p>'), 1);
    strictEqual(words("<input hidden> one <br hidden/> two"), 2);
  });

  it("reads entities", () => {
    strictEqual(words("don&#39;t don&#x27;t don&rsquo;t"), 3);
    strictEqual(words("one&nbsp;two &amp; three"), 3);
    strictEqual(words("one&#9999999;two"), 2);
  });

  it("gives the same count as the Markdown it came from", () => {
    const markdown =
      "# Hi there\n\nRun `a<b>` at [the *docs*](https://a.example).\n\n```\nx y\n```\n";
    const html =
      '<h1>Hi there</h1><p>Run <code>a&lt;b&gt;</code> at <a href="https://a.example">the <em>docs</em></a>.</p><pre><code>x y\n</code></pre>';
    strictEqual(words(markdown), 8);
    strictEqual(words(html), 8);
  });
});
