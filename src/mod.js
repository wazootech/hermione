import { stripMarkup } from "./strip-markup.js";

// Consumers install this file from GitHub as it is, with no build. Its public
// types and their documentation are in mod.d.ts; the `@type` comments below make
// the type check fail when the two files disagree.

/**
 * DEFAULT_WORDS_PER_MINUTE is documented in mod.d.ts.
 * @type {typeof import("./mod.d.ts").DEFAULT_WORDS_PER_MINUTE}
 */
export const DEFAULT_WORDS_PER_MINUTE = 238;

/**
 * readingTime is documented in mod.d.ts.
 * @type {typeof import("./mod.d.ts").readingTime}
 */
export const readingTime = (text, options = {}) => {
  const { wordsPerMinute = DEFAULT_WORDS_PER_MINUTE, mdx = false } = options;
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError("wordsPerMinute must be a positive, finite number");
  }
  const words = countWords(stripMarkup(text, mdx));
  return { words, minutes: Math.ceil(words / wordsPerMinute) };
};

/**
 * countWords counts with `Intl.Segmenter`, which also finds words in languages
 * that put no spaces between them. The fixed locale keeps the result the same
 * on every machine.
 * @param {string} text
 */
function countWords(text) {
  const segmenter = new Intl.Segmenter("en", { granularity: "word" });
  let words = 0;
  for (const { isWordLike, segment } of segmenter.segment(text)) {
    // A line of underscores is a divider, but Unicode calls it a word.
    if (isWordLike && /[^_]/.test(segment)) words++;
  }
  return words;
}
