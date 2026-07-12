/**
 * Safely parses a value into an array.
 * - If value is already an array, returns it.
 * - If value is null/undefined/empty string, returns [].
 * - If value is a valid JSON string, parses it (wrapping in an array if not already one).
 * - If value is a plain string with commas, splits it into an array of trimmed strings.
 * - Otherwise, returns the value wrapped in a single-element array.
 */
export const safeParseArray = (value) => {
  if (value === null || value === undefined) {
    return [];
  }
  if (Array.isArray(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return [];
    }
    // If it looks like a JSON array/string/primitive, try to parse it
    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      trimmed === 'true' ||
      trimmed === 'false' ||
      trimmed === 'null' ||
      !isNaN(trimmed)
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed;
        }
        if (parsed === null || parsed === undefined) {
          return [];
        }
        return [parsed];
      } catch (e) {
        // Fall back to treating it as a normal string
      }
    }
    
    // Check if it's a comma-separated list of items
    if (trimmed.includes(',')) {
      return trimmed
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    
    return [trimmed];
  }
  
  return [value];
};

/**
 * Safely parses any JSON string with a custom fallback value on failure.
 */
export const safeParseJSON = (value, fallback = null) => {
  if (value === null || value === undefined) return fallback;
  try {
    return JSON.parse(value);
  } catch (e) {
    return fallback;
  }
};
