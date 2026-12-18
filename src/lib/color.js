const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function parseChannel(token, max) {
  const trimmed = token.trim();
  if (trimmed.endsWith('%')) return clamp((parseFloat(trimmed) / 100) * max, 0, max);
  return clamp(parseFloat(trimmed), 0, max);
}

function parseAlpha(token) {
  if (token === undefined) return 1;
  const trimmed = token.trim();
  const value = trimmed.endsWith('%') ? parseFloat(trimmed) / 100 : parseFloat(trimmed);
  return Number.isFinite(value) ? clamp(value, 0, 1) : 1;
}

function splitArguments(body) {
  const [channels, slashAlpha] = body.split('/');
  const parts = channels.trim().split(/[\s,]+/).filter(Boolean);
  if (slashAlpha !== undefined) parts.push(slashAlpha.trim());
  return parts;
}

/** Parses HEX (#rgb, #rgba, #rrggbb, #rrggbbaa), rgb()/rgba(), hsl()/hsla() and bare "r, g, b". */
export function parseColor(input) {
  const value = input.trim().toLowerCase();
  if (!value) return null;

  const hex = value.match(/^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/);
  if (hex) {
    let digits = hex[1];
    if (digits.length <= 4) digits = [...digits].map((digit) => digit + digit).join('');
    return {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
      a: digits.length === 8 ? Math.round((parseInt(digits.slice(6, 8), 16) / 255) * 100) / 100 : 1,
    };
  }

  const rgb = value.match(/^rgba?\(([^)]+)\)$/) ?? value.match(/^(\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[\d.]+%?)?)$/);
  if (rgb) {
    const parts = splitArguments(rgb[1]);
    if (parts.length < 3 || parts.slice(0, 3).some((part) => !Number.isFinite(parseFloat(part)))) return null;
    return {
      r: Math.round(parseChannel(parts[0], 255)),
      g: Math.round(parseChannel(parts[1], 255)),
      b: Math.round(parseChannel(parts[2], 255)),
      a: parseAlpha(parts[3]),
    };
  }

  const hsl = value.match(/^hsla?\(([^)]+)\)$/);
  if (hsl) {
    const parts = splitArguments(hsl[1]);
    if (parts.length < 3 || parts.slice(0, 3).some((part) => !Number.isFinite(parseFloat(part)))) return null;
    const hue = ((parseFloat(parts[0]) % 360) + 360) % 360;
    const saturation = clamp(parseFloat(parts[1]), 0, 100);
    const lightness = clamp(parseFloat(parts[2]), 0, 100);
    return { ...hslToRgb(hue, saturation, lightness), a: parseAlpha(parts[3]) };
  }

  return null;
}

export function hslToRgb(h, s, l) {
  const saturation = s / 100;
  const lightness = l / 100;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const segment = h / 60;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  const [r1, g1, b1] =
    segment < 1 ? [chroma, x, 0] : segment < 2 ? [x, chroma, 0] : segment < 3 ? [0, chroma, x] : segment < 4 ? [0, x, chroma] : segment < 5 ? [x, 0, chroma] : [chroma, 0, x];
  const m = lightness - chroma / 2;
  return { r: Math.round((r1 + m) * 255), g: Math.round((g1 + m) * 255), b: Math.round((b1 + m) * 255) };
}

export function rgbToHsl({ r, g, b }) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  let hue = 0;
  let saturation = 0;
  if (delta !== 0) {
    saturation = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (max === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
  }
  return { h: Math.round((hue + 360) % 360), s: Math.round(saturation * 100), l: Math.round(lightness * 100) };
}

const toHexPair = (value) => Math.round(value).toString(16).padStart(2, '0');

export function toHex({ r, g, b, a = 1 }) {
  const base = `#${toHexPair(r)}${toHexPair(g)}${toHexPair(b)}`;
  return (a < 1 ? base + toHexPair(a * 255) : base).toUpperCase();
}

export function toRgbString({ r, g, b, a = 1 }) {
  return a < 1 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
}

export function toHslString(color) {
  const { h, s, l } = rgbToHsl(color);
  return color.a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${color.a})` : `hsl(${h}, ${s}%, ${l}%)`;
}

export function compositeOver(foreground, background) {
  const alpha = foreground.a ?? 1;
  if (alpha >= 1) return { ...foreground, a: 1 };
  return {
    r: Math.round(foreground.r * alpha + background.r * (1 - alpha)),
    g: Math.round(foreground.g * alpha + background.g * (1 - alpha)),
    b: Math.round(foreground.b * alpha + background.b * (1 - alpha)),
    a: 1,
  };
}

export function relativeLuminance({ r, g, b }) {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(foreground, background) {
  const opaqueBackground = { ...background, a: 1 };
  const lighter = relativeLuminance(compositeOver(foreground, opaqueBackground));
  const darker = relativeLuminance(opaqueBackground);
  const [high, low] = lighter > darker ? [lighter, darker] : [darker, lighter];
  return (high + 0.05) / (low + 0.05);
}

export const wcagChecks = [
  { id: 'aa-normal', level: 'AA', label: 'Normal text', min: 4.5 },
  { id: 'aa-large', level: 'AA', label: 'Large text', min: 3 },
  { id: 'aaa-normal', level: 'AAA', label: 'Normal text', min: 7 },
  { id: 'aaa-large', level: 'AAA', label: 'Large text', min: 4.5 },
  { id: 'ui', level: 'AA', label: 'UI components', min: 3 },
];

export function readableTextOn(color) {
  return relativeLuminance(color) > 0.4 ? '#0A0A0B' : '#F4F4F5';
}
