function isWordBoundary(text, index) {
  if (index === 0) return true;
  const previous = text[index - 1];
  const current = text[index];
  if (/[\s\-_./:#(]/.test(previous)) return true;
  return previous === previous.toLowerCase() && current !== current.toLowerCase();
}

/**
 * Scores how well `query` matches `text`.
 * Contiguous substrings win, then subsequences with consecutive and word-start hits.
 * Returns null when not every query character can be found in order.
 */
export function fuzzyMatch(query, text) {
  const needle = query.trim().toLowerCase();
  if (!needle) return { score: 0, indices: [] };
  const haystack = text.toLowerCase();

  const substringIndex = haystack.indexOf(needle);
  if (substringIndex !== -1) {
    const indices = Array.from({ length: needle.length }, (_, offset) => substringIndex + offset);
    const boundaryBonus = isWordBoundary(text, substringIndex) ? 40 : 0;
    return { score: 200 + boundaryBonus + needle.length * 4 - substringIndex - text.length * 0.05, indices };
  }

  const indices = [];
  let score = 0;
  let searchFrom = 0;
  let previousIndex = -2;
  for (const character of needle) {
    if (character === ' ') continue;
    const found = haystack.indexOf(character, searchFrom);
    if (found === -1) return null;
    score += 1;
    if (found === previousIndex + 1) score += 6;
    if (isWordBoundary(text, found)) score += 9;
    score -= Math.min(found - searchFrom, 10) * 0.6;
    indices.push(found);
    previousIndex = found;
    searchFrom = found + 1;
  }
  return { score: score - text.length * 0.05, indices };
}

export function splitByIndices(text, indices) {
  if (!indices?.length) return [{ text, match: false }];
  const marked = new Set(indices);
  const parts = [];
  for (let index = 0; index < text.length; index += 1) {
    const match = marked.has(index);
    const last = parts[parts.length - 1];
    if (last && last.match === match) last.text += text[index];
    else parts.push({ text: text[index], match });
  }
  return parts;
}
