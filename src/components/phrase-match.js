// How often a phrase occurs in a message. The phrase is plain text, matched as whole words
// ("hi" is not found in "this"); any run of spaces in it matches any run of spaces.
export function countPhrase(message, phrase, ignoreCase) {
  const text = typeof phrase === 'string' ? phrase.trim() : '';
  if (!text) return 0;
  const word = '[\\p{L}\\p{N}_]';
  const body = text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/\s+/g, '\\s+');
  const before = new RegExp('^' + word, 'u').test(text) ? '(?<!' + word + ')' : '';
  const after = new RegExp(word + '$', 'u').test(text) ? '(?!' + word + ')' : '';
  return [...message.matchAll(new RegExp(before + body + after, ignoreCase ? 'giu' : 'gu'))].length;
}

// null means ordinary conversation. Invalid price requests must never trigger a tip.
export function parsePriceMessage(text) {
  const parts = text.trim().split(/\s*=\s*|\s+equals\b\s*/i);
  if (parts.length === 1) return null;
  const [phrase, tokens] = parts;
  if (parts.length !== 2 || !phrase || phrase.length > 100 ||
      !/^[1-9]\d*$/.test(tokens) || !Number.isSafeInteger(Number(tokens))) {
    return {error: 'Use phrase = positive whole number'};
  }
  return {phrase, tokens};
}
