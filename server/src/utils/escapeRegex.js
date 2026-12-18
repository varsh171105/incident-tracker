/**
 * Escapes characters that have a special meaning in regular expressions so
 * user search text is matched literally. Without this, a search such as
 * "(500" would throw, and a crafted pattern could make the query very slow.
 *
 * @param {string} text raw user input
 * @returns {string} text safe to pass to `new RegExp()`
 */
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
