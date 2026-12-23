// Every pattern here must take time in proportion to the length of the text,
// even on input made to slow it down: test/unit/long_input_test.ts checks that.

/** INLINE_TAG matches tags that can sit inside a word, as in `<b>w</b>ord`. */
const INLINE_TAG =
  /<\/?(?:a|abbr|b|code|del|em|i|ins|kbd|mark|s|small|span|strong|sub|sup|u|wbr)(?=[\s/>])[^<>]*>/gi;

/** ANY_TAG matches the other tags, and autolinks such as `<https://a.example>`. */
const ANY_TAG = /<[/!?]?[a-z][^<>]*>/gi;

/**
 * SKIPPED lists the start and end of the HTML parts whose text is not counted.
 * @type {[RegExp, RegExp][]}
 */
const SKIPPED = [
  [/<!--/g, /-->/g],
  [/<pre(?=[\s>])[^<>]*>/gi, /<\/pre\s*>/gi],
  [/<script(?=[\s>])[^<>]*>/gi, /<\/script\s*>/gi],
  [/<style(?=[\s>])[^<>]*>/gi, /<\/style\s*>/gi],
];

/**
 * stripMarkup returns roughly the words a reader sees in Markdown, HTML or
 * plain text, for counting only. It is NOT a sanitizer: its result can still
 * contain HTML, so never put it in a page.
 * @param {string} text
 */
export function stripMarkup(text) {
  let result = dropFencedCode(dropFrontmatter(text.split(/\r?\n/))).join("\n");
  // Inline code can mention a tag, which is then text and not markup.
  result = result.replace(/`[^`\n]*`/g, (code) => code.replaceAll("<", " "));
  for (const [start, end] of SKIPPED) result = dropBetween(result, start, end);
  result = result.replace(INLINE_TAG, "").replace(ANY_TAG, " ");
  return dropLinkTargets(result)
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
 * dropBetween removes each part from `start` to `end`; both need the g flag.
 * @param {string} text
 * @param {RegExp} start
 * @param {RegExp} end
 */
function dropBetween(text, start, end) {
  let result = "";
  let position = 0;
  while (true) {
    start.lastIndex = position;
    const opening = start.exec(text);
    if (opening === null) break;
    end.lastIndex = start.lastIndex;
    // Without an end here, no later start has one either.
    if (end.exec(text) === null) break;
    result += `${text.slice(position, opening.index)} `;
    position = end.lastIndex;
  }
  return result + text.slice(position);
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
