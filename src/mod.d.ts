/**
 * DEFAULT_WORDS_PER_MINUTE is the average silent reading speed of adults for
 * English non-fiction, from Brysbaert's 2019 review of 190 studies:
 * https://doi.org/10.1016/j.jml.2019.104047
 */
export declare const DEFAULT_WORDS_PER_MINUTE = 238;

/** ReadingTimeOptions are the optional settings of `readingTime`. */
export interface ReadingTimeOptions {
  /** wordsPerMinute is the reading speed. The default is 238. */
  wordsPerMinute?: number;
  /**
   * mdx says that the text is MDX: its imports, exports and `{…}` expressions
   * are then not counted. The default is false.
   */
  mdx?: boolean;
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
export declare function readingTime(
  text: string,
  options?: ReadingTimeOptions,
): ReadingTime;
