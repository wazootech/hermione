// Like every pattern in strip-markup.js, this must take time in proportion to
// the length of the text: test/unit/long_input_test.ts checks that.

/**
 * escapeInlineCode replaces markup with spaces inside inline code, where it is
 * text. As in Markdown, code ends at a run of as many backticks as it starts
 * with, in the same paragraph.
 * @param {string} text
 * @param {RegExp} markup
 */
export function escapeInlineCode(text, markup) {
  const runs = [...text.matchAll(/`+|\n[ \t]*\n/g)];
  const ends = findEnds(runs.map(([run]) => run));
  let result = "";
  let position = 0;
  for (let i = 0; i < runs.length; i++) {
    const start = runs[i].index;
    const end = ends[i];
    if (end === undefined || text[start - 1] === "\\") continue;
    result += text.slice(position, start);
    position = runs[end].index;
    result += text.slice(start, position).replace(markup, " ");
    i = end;
  }
  return result + text.slice(position);
}

/**
 * findEnds returns, for each run of backticks, the index of the next equal run
 * before a blank line.
 * @param {string[]} runs
 */
function findEnds(runs) {
  /** @type {(number | undefined)[]} */
  const ends = [];
  /** @type {Map<string, number>} */
  const next = new Map();
  for (let i = runs.length - 1; i >= 0; i--) {
    if (runs[i].startsWith("\n")) {
      next.clear();
      continue;
    }
    ends[i] = next.get(runs[i]);
    next.set(runs[i], i);
  }
  return ends;
}
