# @wazootech/hermione

Estimates the reading time of a post in Markdown, HTML or plain text. It has no
dependencies and runs on Node.js 22 or newer, Bun and Deno. Wazoo Technologies
owns it, and wrote it for the [Wazoo blog](https://blog.wazoo.dev).

## Install

Install it from GitHub, pinned to the full SHA of a
[commit on `main`](https://github.com/wazootech/hermione/commits/main):

```sh
npm install github:wazootech/hermione#<sha>
bun add github:wazootech/hermione#<sha>
```

npm 12 blocks Git dependencies unless your project's `.npmrc` has
`allow-git=root`, which allows only the ones in your own `package.json`.

Commit the lockfile. There is no build step: the package is the JavaScript in
`src/`, with its types beside it. Deno can't install from Git, so import the
file by URL:

```ts
import { readingTime } from "https://raw.githubusercontent.com/wazootech/hermione/<sha>/src/mod.js";
```

## Usage

```ts
import { readingTime } from "@wazootech/hermione";

const { words, minutes } = readingTime(post);
const label = `${minutes} min read`;

readingTime(post, { wordsPerMinute: 200 }); // for slower readers
readingTime(post, { mdx: true }); // for an .mdx file
```

- `words` is the number of words counted.
- `minutes` is `words / wordsPerMinute`, rounded up to a whole minute. It is `0`
  only when there are no words.
- `wordsPerMinute` is 238 by default, exported as `DEFAULT_WORDS_PER_MINUTE`:
  the average for adults who read English non-fiction silently
  ([Brysbaert, 2019](https://doi.org/10.1016/j.jml.2019.104047)). Set your own
  for other languages. A value that is not a positive, finite number throws a
  `RangeError`.
- `mdx` is `false` by default. Set it for MDX, and imports, exports, comments and
  `{…}` expressions are not counted. Text inside components is. It is an option
  because a line of plain Markdown can start with "import" too.

> [!WARNING]
> This package only counts words. It does not sanitize HTML or make it safe to
> show.

## What counts as a word

[`Intl.Segmenter`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter)
finds the words, so languages without spaces between words, such as Chinese,
Japanese and Thai, work too. Numbers count; punctuation and emoji don't.
"Don't" is one word and "well-known" is two.

| Part of the post                                          | Counted |
| --------------------------------------------------------- | ------- |
| Text, headings, link text, inline code                    | Yes     |
| Code blocks: fenced, indented and `<pre>`                 | No      |
| Math between `$$`, footnote markers such as `[^1]`        | No      |
| HTML tags and attributes, comments, `<script>`, `<style>` | No      |
| HTML that is not shown: `hidden`, `<noscript>`, `<title>` | No      |
| URLs, link titles, image text                             | No      |
| Frontmatter between `---` or `+++` lines at the start     | No      |

A comment, `<script>` or `<style>` that is never closed hides the text up to the
next blank line. A browser would hide the rest of the post, but one stray tag
should not lose it all. After any other unclosed tag, the text is counted.

As in Markdown, lines indented by four spaces or a tab are code when they come
after a blank line, also in plain text. They are counted where they can be prose:
after a list item, a footnote or an HTML tag, and at the start of the post.

It is an estimate and not a full parser. For example, indented code inside a list
is counted, and so are math between single `$` and text that only CSS hides.
In MDX, a regular expression with an unmatched bracket or quote, such as `/[{]/`,
can make the code after it count as text.

## Develop

Set up and test with [Bun](https://bun.sh) 1.4.5 or newer:

```sh
bun install && bun run ci
```

## Name

Named after
[Hermione Granger](https://harrypotter.fandom.com/wiki/Hermione_Granger), who
reads a lot. This project is not affiliated with or endorsed by the owners of
Harry Potter.

## License

[MIT](LICENSE)
