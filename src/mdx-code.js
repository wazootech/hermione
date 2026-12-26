// Like every pattern in strip-markup.js, this must take time in proportion to
// the length of the text: test/unit/long_input_test.ts checks that.

/** TOKEN is what can start or end a part of JavaScript. `://` is in a URL. */
const TOKEN = /\\[^]|["'`]|\/\*|(?<!:)\/\/|[([{}\])]|\n[ \t]*\n/g;

/** STRING_ENDS matches the rest of a string after its opening quote. */
const STRING_ENDS = new Map([
  ['"', /(?:[^"\\\n]|\\[^])*"/y],
  ["'", /(?:[^'\\\n]|\\[^])*'/y],
  ["`", /(?:[^`\\]|\\[^])*`/y],
]);

/** COMMENT_ENDS matches the rest of a comment. */
const COMMENT_ENDS = new Map([
  ["/*", /\*\//g],
  ["//", /(?=\n)|$/g],
]);

/**
 * CodeEnd returns the position after the code that starts at a position, or -1.
 * @typedef {(position: number, isModule?: boolean) => number} CodeEnd
 */

/**
 * createCodeEnd makes the function that finds the end of a `{…}` expression or,
 * with `isModule`, of an import or export, which ends at a blank line. After
 * code that never ends it always returns -1, so the text is read only once.
 * @param {string} text
 * @returns {CodeEnd}
 */
export function createCodeEnd(text) {
  let failed = false;
  return (position, isModule = false) => {
    if (failed) return -1;
    const end = findCodeEnd(text, position, isModule);
    failed = end === -1;
    return end;
  };
}

/**
 * findCodeEnd counts brackets outside strings and comments. In an expression it
 * counts only braces, because the text of a component can contain ":)".
 * @param {string} text
 * @param {number} position
 * @param {boolean} isModule
 */
function findCodeEnd(text, position, isModule) {
  let depth = 0;
  while (true) {
    TOKEN.lastIndex = position;
    const token = TOKEN.exec(text);
    if (token === null) return isModule && depth <= 0 ? text.length : -1;
    const [piece] = token;
    position = TOKEN.lastIndex;
    const partEnd = STRING_ENDS.get(piece) ?? COMMENT_ENDS.get(piece);
    if (partEnd) {
      partEnd.lastIndex = position;
      // Without an end, a quote is an apostrophe in the text of a component.
      if (partEnd.test(text)) position = partEnd.lastIndex;
      else if (piece === "/*") return -1;
    } else if (piece.startsWith("\n")) {
      if (isModule && depth <= 0) return token.index;
    } else if (piece === "{" || (isModule && /[([]/.test(piece))) {
      depth++;
    } else if (piece === "}" || (isModule && /[)\]]/.test(piece))) {
      depth--;
      if (!isModule && depth <= 0) return position;
    }
  }
}

/**
 * dropModules removes MDX imports and exports. They start a line after a blank
 * line, where MDX never reads those two words as text.
 * @param {string} text
 */
export function dropModules(text) {
  const start = /(?:(?:^|\n)[ \t]*\n|^)(?=(?:import|export) )/g;
  const codeEnd = createCodeEnd(text);
  let result = "";
  let position = 0;
  while (true) {
    start.lastIndex = position;
    if (!start.test(text)) break;
    const end = codeEnd(start.lastIndex, true);
    if (end === -1) break;
    result += text.slice(position, start.lastIndex);
    position = end;
  }
  return result + text.slice(position);
}
