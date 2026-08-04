/**
 * The Introduction statement, rendered word-by-word so the scroll can light it
 * up one word at a time.
 *
 * Lives here rather than in the animation script because it is page content:
 * it ships in the HTML, readable without JavaScript, and the script only
 * changes colour.
 */
export const STATEMENT_WORDS =
  "Seventeen years of turning complex fintech, SaaS, and AI products into clear, human experiences that actually ship.".split(
    " ",
  );

/** Words that light up in the accent colour rather than the plain foreground. */
export const ACCENT_WORDS = new Set(["fintech,", "SaaS,", "AI"]);

export const isAccentWord = (word: string): boolean => ACCENT_WORDS.has(word);
