// Pure logic: no DOM here, so it can be tested with Node.
(function (root) {
  const emptySheet = () => ({ date: '', location: '', call: '', scenes: [], cast: [] });

  // "HH:MM" strings sort correctly as text. Returns a copy.
  const byTime = (items) => [...items].sort((a, b) => a.time.localeCompare(b.time));

  // Accepts "9:05", "09:05", "2pm", "2:30 PM". Returns "HH:MM" or "".
  function toTime(text) {
    const m = String(text).trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
    if (!m || (!m[2] && !m[3])) return '';
    let h = Number(m[1]);
    const min = Number(m[2] || 0);
    const half = (m[3] || '').toLowerCase();
    if (half) {
      if (h < 1 || h > 12) return '';
      h = (h % 12) + (half === 'pm' ? 12 : 0);
    }
    if (h > 23 || min > 59) return '';
    return String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  }

  // One scene per line: "number, description, time". Commas in the description are fine.
  function parseScenes(text) {
    const scenes = [];
    const skipped = [];
    for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const parts = line.split(',').map((p) => p.trim());
      const time = toTime(parts.length >= 3 ? parts[parts.length - 1] : '');
      const description = parts.slice(1, -1).join(', ');
      if (parts[0] && description && time) scenes.push({ number: parts[0], description, time });
      else skipped.push(line);
    }
    return { scenes, skipped };
  }

  // The whole sheet travels inside the link, so no server is needed.
  function encodeSheet(sheet) {
    return encodeURIComponent(JSON.stringify(sheet));
  }

  // Links can be edited or cut off, so keep only the fields we expect.
  function cleanSheet(data) {
    const str = (v) => (typeof v === 'string' ? v : '');
    const list = (v, keys) =>
      (Array.isArray(v) ? v : [])
        .filter((x) => x && typeof x === 'object')
        .map((x) => Object.fromEntries(keys.map((k) => [k, str(x[k])])));
    return {
      date: str(data?.date),
      location: str(data?.location),
      call: str(data?.call),
      scenes: list(data?.scenes, ['number', 'description', 'time']),
      cast: list(data?.cast, ['name', 'character', 'time']),
    };
  }

  function decodeSheet(text) {
    try {
      return cleanSheet(JSON.parse(decodeURIComponent(text)));
    } catch {
      return null;
    }
  }

  const api = { emptySheet, byTime, toTime, parseScenes, encodeSheet, decodeSheet, cleanSheet };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sheet = api;
})(this);
