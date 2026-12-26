import { escapeInlineCode } from "./inline-code.js";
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
  // Inline code and `\<` can mention a tag, which is then text and not markup.
  const result = escapeInlineCode(lines.join("\n"), /</g).replace(/\\</g, " ");
  return dropLinkTargets(stripHtml(result))
    .replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z][a-z\d]{1,30}));/gi, decode)
    .replaceAll("*", "");
}

/**
 * dropFrontmatter removes a leading block between two `---` lines.
 * @param {string[]} lines
 */
function dropFrontmatter(lines) {
  if (lines[0]?.replace("\uFEFF", "").trimEnd() !== "---") return lines;
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === "---");
  return end === -1 ? lines : lines.slice(end + 1);
}

/**
 * dropFencedCode removes Markdown code between fence lines.
 * @param {string[]} lines
 */
function dropFencedCode(lines) {
  let open = "";
  return lines.filter((line) => {
    const [, fence, rest] = /^[ \t>]*(`{3,}|~{3,})([^`]*)$/.exec(line) ?? [];
    if (fence === undefined || rest === undefined) return open === "";
    if (open === "") open = fence;
    else if (fence.startsWith(open) && rest.trim() === "") open = "";
    return false;
  });
}

/**
 * dropLinkTargets keeps the text of links, and drops URLs and image text.
 * @param {string} text
 */
function dropLinkTargets(text) {
  return text
    .replace(/!\[[^[\]]*\]/g, "]")
    .replace(/\]\([^()\n]*(?:\([^()\n]*\)[^()\n]*)*\)/g, "")
    .replace(/\]\[[^[\]\n]*\]/g, "")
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
