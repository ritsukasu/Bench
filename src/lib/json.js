function positionToLineColumn(text, position) {
  const clamped = Math.max(0, Math.min(position, text.length));
  const before = text.slice(0, clamped);
  const line = before.split('\n').length;
  const column = clamped - before.lastIndexOf('\n');
  return { line, column };
}

function cleanErrorMessage(message) {
  return (
    message
      .replace(/^JSON\.parse:\s*/i, '')
      .replace(/\s*at line \d+ column \d+ of the JSON data$/i, '')
      .replace(/\s*\(line \d+ column \d+\)$/i, '')
      .replace(/\s*in JSON at position \d+.*$/i, '')
      .replace(/^"[\s\S]*?" is not valid JSON$/i, 'Unexpected token')
      .replace(/\s+/g, ' ')
      .trim() || 'Invalid JSON'
  );
}

export function locateJsonError(text, error) {
  const message = String(error?.message ?? error);
  const lineColumn = message.match(/line (\d+) column (\d+)/i);
  let location = null;
  if (lineColumn) {
    location = { line: Number(lineColumn[1]), column: Number(lineColumn[2]) };
  } else {
    const position = message.match(/position (\d+)/i);
    if (position) location = positionToLineColumn(text, Number(position[1]));
    else if (/end of (JSON )?(input|data)/i.test(message)) location = positionToLineColumn(text, text.length);
  }
  const lines = text.split('\n');
  return {
    message: cleanErrorMessage(message),
    line: location?.line ?? null,
    column: location?.column ?? null,
    lineText: location ? (lines[location.line - 1] ?? '') : null,
  };
}

function describeShape(value) {
  let keys = 0;
  let maxDepth = 0;
  const walk = (node, depth) => {
    maxDepth = Math.max(maxDepth, depth);
    if (Array.isArray(node)) node.forEach((child) => walk(child, depth + 1));
    else if (node && typeof node === 'object') {
      for (const child of Object.values(node)) {
        keys += 1;
        walk(child, depth + 1);
      }
    }
  };
  walk(value, 0);
  const type = Array.isArray(value) ? `array[${value.length}]` : value === null ? 'null' : typeof value;
  return { type, keys, depth: maxDepth };
}

export function analyzeJson(input, { mode = 'beautify', indent = 2 } = {}) {
  if (!input.trim()) return { status: 'empty' };
  try {
    const value = JSON.parse(input);
    const output = mode === 'minify' ? JSON.stringify(value) : JSON.stringify(value, null, indent === 'tab' ? '\t' : indent);
    return {
      status: 'valid',
      output,
      shape: describeShape(value),
      inputBytes: new TextEncoder().encode(input).length,
      outputBytes: new TextEncoder().encode(output).length,
    };
  } catch (error) {
    return { status: 'invalid', error: locateJsonError(input, error) };
  }
}
