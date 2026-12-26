import { escapeInlineCode } from "./inline-code.js";
import {
  dropFencedCode,
  dropFrontmatter,
  dropIndentedCode,
} from "./strip-blocks.js";
import { stripHtml } from "./strip-html.js";

// Every pattern here must take time in proportion to the length of the text,
// even on input made to slow it down: test/unit/long_input_test.ts checks that.

/**
 * stripMarkup returns roughly the words a reader sees in Markdown, HTML or
 * plain text, for counting only. It is NOT a sanitizer: its result can still
 * contain HTML, so never put it in a page.
 * @param {string} text
 */
export function stripMarkup(text) {
  const lines = dropFencedCode(dropFrontmatter(text.split(/\r?\n/)));
  // Inline code and `\<` can mention a tag, a footnote or math, which is then
  // text and not markup.
  const result = escapeInlineCode(
    dropIndentedCode(lines).join("\n"),
    /<|\[\^|\$\$/g,
  ).replace(/\\</g, " ");
  return dropLinkTargets(stripHtml(dropMath(result)))
    .replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z][a-z\d]{1,30}));/gi, decode)
    .replaceAll("*", "");
}

/**
 * dropMath removes math between two `$$`. A blank line in between means that
 * the first one was only text.
 * @param {string} text
 */
function dropMath(text) {
  const parts = text.split(/(?<!\$)\$\$(?!\$)/);
  let result = parts[0];
  for (let i = 1; i < parts.length; i++) {
    if (i + 1 < parts.length && !/\n[ \t]*\n/.test(parts[i])) i++;
    result += ` ${parts[i]}`;
  }
  return result;
}

/**
 * dropLinkTargets keeps the text of links and footnotes, and drops URLs, image
 * text and footnote markers.
 * @param {string} text
 */
function dropLinkTargets(text) {
  return text
    .replace(/!\[[^[\]]*\]/g, "]")
    .replace(/\]\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)/g, "")
    .replace(/\]\[[^[\]\n]*\]/g, "")
    .replace(/\[\^[^\s[\]]+\]/g, " ")
    .replace(/^ {0,3}\[(?!\^)[^[\]\n]+\]:[^\n]*$/gm, "")
    .replace(/\bhttps?:\/\/[!-;=?-~]*/gi, " ");
}

/**
 * decode turns an HTML entity into its character, or a space if it is named.
 * @param {string} _
 */
function decode(_, decimal = "", hex = "", name = "") {
  if (name !== "") return /^(?:apos|rsquo)$/i.test(name) ? "'" : " ";
  const code = hex === "" ? Number(decimal) : Number.parseInt(hex, 16);
  return code <= 0x10ffff ? String.fromCodePoint(code) : " ";
}
