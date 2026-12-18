export function deriveNoteTitle(body) {
  const firstLine = body.split('\n').find((line) => line.trim()) ?? '';
  const cleaned = firstLine
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+[.)])\s+/, '')
    .replace(/^\[[ xX]\]\s+/, '')
    .replace(/[*_`~=]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim();
  return cleaned.slice(0, 80) || 'Untitled note';
}

export function deriveNoteExcerpt(body) {
  const lines = body.split('\n').filter((line) => line.trim());
  const rest = lines
    .slice(1)
    .find((line) => !/^\s*(```|~~~|[-*_]{3,}\s*$)/.test(line));
  return (rest ?? '')
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+[.)])\s+/, '')
    .replace(/^\[[ xX]\]\s+/, '')
    .replace(/[*_`~=]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .trim()
    .slice(0, 120);
}

export function sortNotes(notes) {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
}

export function countText(body) {
  const trimmed = body.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    characters: body.length,
    lines: body ? body.split('\n').length : 0,
  };
}
