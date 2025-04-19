/**
 * Normalizes text by converting to lowercase, removing accents, and trimming whitespace
 * 
 * @param {string} text - The text to normalize
 * @returns {string} - The normalized text
 */
export const normalizeText = (text) => {
  if (!text) return '';
  
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
};

/**
 * Checks if two strings are similar (case-insensitive, accent-insensitive)
 * 
 * @param {string} text1 - First text to compare
 * @param {string} text2 - Second text to compare
 * @returns {boolean} - True if texts are similar
 */
export const areTextsSimilar = (text1, text2) => {
  return normalizeText(text1) === normalizeText(text2);
};

/**
 * Checks if a text exists in an array of objects by comparing a specific property
 * 
 * @param {string} text - Text to search for
 * @param {Array} array - Array of objects to search in
 * @param {string} property - Property name to compare against
 * @param {string} [excludeId] - Optional ID to exclude from comparison
 * @returns {boolean} - True if a match is found
 */
export const isDuplicateInArray = (text, array, property, excludeId = null) => {
  if (!text || !array || !array.length || !property) return false;
  
  const normalizedText = normalizeText(text);
  
  return array.some(item => 
    (!excludeId || item.id !== excludeId) && 
    normalizeText(item[property]) === normalizedText
  );
};
