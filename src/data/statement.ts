/**
 * The Introduction statement, rendered word-by-word so the scroll can light it
 * up one word at a time.
 *
 * Lives here rather than in the animation script because it is page content:
 * it ships in the HTML, readable without JavaScript, and the script only
 * changes colour.
 */
export const STATEMENT_WORDS =
  "I design the parts of the product that run the business. Payments, compliance, and the workflows nobody demos.".split(
    " ",
  );

/**
 * Words that light up in the accent colour rather than the plain foreground.
 * Matched on the whole whitespace-delimited token, so trailing punctuation is
 * part of the key — "demos." not "demos".
 */
export const ACCENT_WORDS = new Set(["Payments,", "compliance,", "demos."]);

export const isAccentWord = (word: string): boolean => ACCENT_WORDS.has(word);
