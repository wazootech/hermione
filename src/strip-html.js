import { createCodeEnd } from "./mdx-code.js";

// Like every pattern in strip-markup.js, this must take time in proportion to
// the length of the text: test/unit/long_input_test.ts checks that.

/** OPENING matches the start of a comment, a tag or an autolink. */
const OPENING = /<(?:!--|([/!?]?)([a-z][^\s/<>]*))/gi;

/** MDX_OPENING also matches the start of a `{…}` expression. */
const MDX_OPENING = new RegExp(`${OPENING.source}|\\{`, "gi");

/** INLINE is the tags that can sit inside a word, as in `<b>w</b>ord`. */
const INLINE = new Set(
  "a abbr b code del em i ins kbd mark s small span strong sub sup u wbr".split(
    " ",
  ),
);

/** SKIPPED is the elements whose text is code or is not shown to a reader. */
const SKIPPED = new Set("pre noscript template title desc metadata".split(" "));

/** COMMENT_END matches the place after a comment. */
const COMMENT_END = /(?<=--!?>)/g;

/** RAW is the end tags of the elements that contain no tags of their own. */
const RAW = new Map([
  ["script", /<\/script(?=[\s/>])/gi],
  ["style", /<\/style(?=[\s/>])/gi],
]);

/**
 * Token is a piece of text, or a tag with the text that replaces it.
 * @typedef {{ text: string, name?: string, close?: boolean, skip?: boolean, end?: number }} Token
 */

/**
 * stripHtml removes tags, comments and the text that a reader does not see. It
 * is NOT a sanitizer: its result can still contain HTML. With `mdx`, it also
 * removes `{…}` expressions, and `<Title>` is a component and not `<title>`.
 * @param {string} text
 * @param {boolean} mdx
 */
export function stripHtml(text, mdx) {
  const tokens = tokenize(text, mdx);
  matchEnds(tokens);
  let result = "";
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    result += token.text;
    // Without its end tag, a skipped element would hide the rest of the post.
    if (token.skip && token.end !== undefined) i = token.end;
  }
  return result;
}

/**
 * tokenize splits the text at its tags. Comments, scripts and styles leave a
 * space; one that is never closed hides the rest of its paragraph.
 * @param {string} text
 * @param {boolean} mdx
 */
function tokenize(text, mdx) {
  const findHiddenEnd = createFindHiddenEnd(text);
  const codeEnd = mdx ? createCodeEnd(text) : undefined;
  /** @type {Token[]} */
  const tokens = [];
  let position = 0;
  while (true) {
    const opening = find(mdx ? MDX_OPENING : OPENING, text, position);
    if (opening === null) break;
    tokens.push({ text: text.slice(position, opening.index) });
    if (codeEnd && opening[0] === "{") {
      const end = codeEnd(opening.index);
      tokens.push({ text: " " });
      position = end === -1 ? opening.index + 1 : end;
      continue;
    }
    const [, mark, written] = opening;
    const name = mdx ? written : written?.toLowerCase();
    if (name === undefined) {
      // From the first "-", because `<!-->` is a whole comment.
      position = findHiddenEnd(COMMENT_END, opening.index + 2);
      tokens.push({ text: " " });
      continue;
    }
    const start = opening.index + opening[0].length;
    const { end, attributes } = scanTag(text, start, codeEnd);
    position = end;
    if (attributes === undefined) {
      tokens.push({ text: text.slice(opening.index, end) });
      continue;
    }
    const tag = toToken(mark, name, attributes);
    tokens.push(tag);
    const raw = tag.close === false && RAW.get(name);
    if (raw) position = findHiddenEnd(raw, end);
  }
  tokens.push({ text: text.slice(position) });
  return tokens;
}

/**
 * createFindHiddenEnd makes the function that finds where hidden text ends: at
 * the end that the pattern matches or, without one, at the next blank line. It
 * remembers which ends are missing, so it looks for each only once.
 * @param {string} text
 */
function createFindHiddenEnd(text) {
  /** @type {Set<RegExp>} */
  const missing = new Set();
  return (/** @type {RegExp} */ pattern, /** @type {number} */ position) => {
    if (!missing.has(pattern)) {
      const end = find(pattern, text, position);
      if (end !== null) return end.index;
      missing.add(pattern);
    }
    return find(/\n[ \t]*\n/g, text, position)?.index ?? text.length;
  };
}

/**
 * scanTag reads from after a tag's name to after its `>`, and returns the
 * attributes without the text of their values. If it is not a tag after all, there
 * are no attributes, and `end` is where to look for the next one.
 * @param {string} text
 * @param {number} position
 * @param {import("./mdx-code.js").CodeEnd} [codeEnd] is given only for MDX.
 * @returns {{ end: number, attributes?: string }}
 */
function scanTag(text, position, codeEnd) {
  let attributes = "";
  while (true) {
    const stop = find(/[<>{]|=\s*["']/g, text, position);
    if (stop === null) return { end: text.length };
    if (stop[0] === "<") return { end: stop.index };
    attributes += text.slice(position, stop.index);
    const end = stop.index + stop[0].length;
    if (stop[0] === ">") return { end, attributes };
    if (stop[0] === "{") {
      attributes += "{}";
      position = Math.max(end, codeEnd?.(stop.index) ?? end);
      continue;
    }
    const quote = text.indexOf(stop[0].slice(-1), end);
    if (quote === -1) return { end };
    attributes += '=""';
    position = quote + 1;
  }
}

/**
 * toToken describes a tag. `close` is undefined for a tag that has no content,
 * such as `<br/>` and `<!doctype html>`.
 * @param {string} mark
 * @param {string} name
 * @param {string} attributes
 * @returns {Token}
 */
function toToken(mark, name, attributes) {
  const text = INLINE.has(name) ? "" : " ";
  if (mark === "/") return { text, name, close: true };
  if (mark !== "" || attributes.endsWith("/")) return { text };
  const skip =
    SKIPPED.has(name) || /\shidden(?=\s|=(?!\{)|$)/i.test(attributes);
  return { text: skip ? " " : text, name, close: false, skip };
}

/**
 * matchEnds sets the `end` of each start tag to the index of its end tag.
 * @param {Token[]} tokens
 */
function matchEnds(tokens) {
  /** @type {Map<string, Token[]>} */
  const open = new Map();
  for (const [i, token] of tokens.entries()) {
    if (token.name === undefined) continue;
    const starts = open.get(token.name) ?? [];
    open.set(token.name, starts);
    if (!token.close) {
      starts.push(token);
      continue;
    }
    const start = starts.pop();
    if (start) start.end = i;
  }
}

/**
 * find returns the first match of a pattern with the g flag from a position.
 * @param {RegExp} pattern
 * @param {string} text
 * @param {number} position
 */
function find(pattern, text, position) {
  pattern.lastIndex = position;
  return pattern.exec(text);
}
