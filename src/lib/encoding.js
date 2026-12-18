export function base64Encode(text, { urlSafe = false } = {}) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  const encoded = btoa(binary);
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : encoded;
}

export function base64Decode(input) {
  let normalized = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (/[^A-Za-z0-9+/=]/.test(normalized)) {
    const bad = normalized.match(/[^A-Za-z0-9+/=]/)[0];
    throw new Error(`“${bad}” isn't a Base64 character.`);
  }
  if (normalized.length % 4 === 1) throw new Error('Base64 input has an impossible length — a character is missing or extra.');
  normalized = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  let binary;
  try {
    binary = atob(normalized);
  } catch {
    throw new Error('Not valid Base64 — padding is in the wrong place.');
  }
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Decoded bytes are binary data, not UTF-8 text.');
  }
}

export function urlEncode(text, { component = true } = {}) {
  return component ? encodeURIComponent(text) : encodeURI(text);
}

export function urlDecode(text, { plusAsSpace = false } = {}) {
  const prepared = plusAsSpace ? text.replace(/\+/g, ' ') : text;
  try {
    return decodeURIComponent(prepared);
  } catch {
    const bad = prepared.match(/%(?![0-9a-fA-F]{2})[\s\S]{0,2}/);
    throw new Error(bad ? `Malformed escape “${bad[0]}” — % must be followed by two hex digits.` : 'Malformed percent-encoding.');
  }
}
