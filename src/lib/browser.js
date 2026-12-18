export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (e.g. sandboxed iframes without clipboard permission).
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  textarea.remove();
  return ok;
}

// Inside a sandboxed host (e.g. a claude.ai artifact) plain downloads are blocked; use the host's downloads capability when offered.
let hostDownloads = null;
if (typeof window !== 'undefined' && typeof window.claude?.use === 'function') {
  window.claude
    .use('downloads')
    .then((api) => (hostDownloads = api))
    .catch(() => {});
}

/** Saves a text file. Resolves true when the file was handed to the browser, false if the viewer declined or it failed. */
export async function downloadFile(filename, content, mimeType = 'text/plain') {
  if (hostDownloads) {
    try {
      await hostDownloads.save({ filename, data: content });
      return true;
    } catch {
      return false;
    }
  }
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file.'));
    reader.readAsText(file);
  });
}

export function insertAtCursor(textarea, insertion, onChange) {
  const { selectionStart, selectionEnd, value } = textarea;
  const next = value.slice(0, selectionStart) + insertion + value.slice(selectionEnd);
  onChange(next);
  requestAnimationFrame(() => {
    textarea.selectionStart = textarea.selectionEnd = selectionStart + insertion.length;
  });
}
