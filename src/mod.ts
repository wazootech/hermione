import { stripMarkup } from "./strip-markup.ts";

/**
 * DEFAULT_WORDS_PER_MINUTE is the average silent reading speed of adults for
 * English non-fiction, from Brysbaert's 2019 review of 190 studies:
 * https://doi.org/10.1016/j.jml.2019.104047
 */
export const DEFAULT_WORDS_PER_MINUTE = 238;

/** ReadingTimeOptions are the optional settings of `readingTime`. */
export interface ReadingTimeOptions {
  /** wordsPerMinute is the reading speed. The default is 238. */
  wordsPerMinute?: number;
}

/** ReadingTime is the size of a text and how long it takes to read. */
export interface ReadingTime {
  /** words is the number of words counted. */
  words: number;
  /** minutes is a whole number, rounded up. It is 0 only without words. */
  minutes: number;
}

/**
 * readingTime counts the words of a Markdown, HTML or plain text post and
 * estimates the minutes needed to read it, rounded up. The README lists what
 * counts as a word. It returns only numbers and says nothing about whether the
 * text is safe to show.
 *
 * It throws a `RangeError` if `wordsPerMinute` is not a positive, finite number.
 */
export function readingTime(
  text: string,
  options: ReadingTimeOptions = {},
): ReadingTime {
  const { wordsPerMinute = DEFAULT_WORDS_PER_MINUTE } = options;
  if (!Number.isFinite(wordsPerMinute) || wordsPerMinute <= 0) {
    throw new RangeError("wordsPerMinute must be a positive, finite number");
  }
  const words = countWords(stripMarkup(text));
  return { words, minutes: Math.ceil(words / wordsPerMinute) };
}

/**
 * countWords counts with `Intl.Segmenter`, which also finds words in languages
 * that put no spaces between them. The fixed locale keeps the result the same
 * on every machine.
 */
function countWords(text: string): number {
  const segmenter = new Intl.Segmenter("en", { granularity: "word" });
  let words = 0;
  for (const { isWordLike, segment } of segmenter.segment(text)) {
    // A line of underscores is a divider, but Unicode calls it a word.
    if (isWordLike && /[^_]/.test(segment)) words++;
  }
  return words;
}
