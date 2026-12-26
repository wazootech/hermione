// Line by line, so each function takes time in proportion to the text.

/** CONTAINER starts a list item, a footnote or HTML, whose text can be indented. */
const CONTAINER = /^ {0,3}(?:[-+*](?!\S)|\d{1,9}[.)](?!\S)|\[\^[^\]]*\]:|<)/;

/**
 * dropFrontmatter removes a leading block between two `---` or `+++` lines.
 * @param {string[]} lines
 */
export function dropFrontmatter(lines) {
  const fence = lines[0]?.replace("\uFEFF", "").trimEnd();
  if (fence !== "---" && fence !== "+++") return lines;
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === fence);
  return end === -1 ? lines : lines.slice(end + 1);
}

/**
 * dropFencedCode removes Markdown code between fence lines.
 * @param {string[]} lines
 */
export function dropFencedCode(lines) {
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
 * dropIndentedCode removes lines that are code because they are indented by
 * four spaces or a tab. When indented lines could be prose, it keeps them:
 * after a list item, a footnote or HTML, up to a blank line and a line that is
 * not indented at all, and at the start of the text.
 * @param {string[]} lines
 */
export function dropIndentedCode(lines) {
  let inContainer = true;
  // Code can't start right after a line of text: that continues the paragraph.
  let canStart = true;
  return lines.filter((line) => {
    if (line.trim() === "") {
      canStart = true;
      return true;
    }
    if (/^(?: {4}| {0,3}\t)/.test(line)) {
      if (canStart && !inContainer) return false;
    } else if (CONTAINER.test(line)) inContainer = true;
    else if (canStart && !line.startsWith(" ")) inContainer = false;
    canStart = false;
    return true;
  });
}
