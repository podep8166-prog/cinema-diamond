/**
 * Recursively sanitizes data before writing to Firestore.
 * Removes undefined, null, NaN, invalid arrays, and empty objects.
 */
export function sanitizeFirestoreData(obj: any): any {
  if (obj === null || obj === undefined || Number.isNaN(obj)) {
    return undefined; // Stripped completely
  }

  if (obj instanceof Date) {
    return obj;
  }

  if (Array.isArray(obj)) {
    const cleanedArray = obj
      .map(item => sanitizeFirestoreData(item))
      .filter(item => item !== undefined);
    return cleanedArray.length > 0 ? cleanedArray : undefined;
  }

  if (typeof obj === "object") {
    const cleanedObj: Record<string, any> = {};
    let hasKeys = false;
    for (const [key, value] of Object.entries(obj)) {
      const cleanedValue = sanitizeFirestoreData(value);
      if (cleanedValue !== undefined) {
        cleanedObj[key] = cleanedValue;
        hasKeys = true;
      }
    }
    return hasKeys ? cleanedObj : undefined;
  }

  return obj;
}
