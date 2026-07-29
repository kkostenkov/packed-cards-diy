// Pure rendering logic — no DOM, no fetch. Testable directly with node:test.

export function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let i = 0;
  const len = text.length;

  function pushField() {
    row.push(field);
    field = '';
  }
  function pushRow() {
    pushField();
    rows.push(row);
    row = [];
  }

  while (i < len) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += char;
      i += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (char === ',') {
      pushField();
      i += 1;
      continue;
    }
    if (char === '\r') {
      i += 1;
      continue;
    }
    if (char === '\n') {
      pushRow();
      i += 1;
      continue;
    }
    field += char;
    i += 1;
  }
  if (field.length > 0 || row.length > 0) {
    pushRow();
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0] === ''));
  if (nonEmptyRows.length === 0) return [];

  const headers = nonEmptyRows[0];
  return nonEmptyRows.slice(1).map((r) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] !== undefined ? r[idx] : '';
    });
    return obj;
  });
}

export function indexRowsByPosition(rows) {
  const map = new Map();
  for (const row of rows) {
    map.set(Number(row.position), row);
  }
  return map;
}

export function computeCardPositions(allGameRows) {
  const positions = new Set();
  for (const rows of allGameRows) {
    for (const row of rows) {
      const pos = Number(row.position);
      if (!Number.isInteger(pos)) {
        throw new Error(`Invalid position value: ${row.position}`);
      }
      positions.add(pos);
    }
  }
  return Array.from(positions).sort((a, b) => a - b);
}

export function renderTemplate(template, fields) {
  return template.replace(
    /\{\{\{\s*([a-zA-Z0-9_]+)\s*\}\}\}|\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (match, rawKey, escapedKey) => {
      if (rawKey !== undefined) {
        return Object.prototype.hasOwnProperty.call(fields, rawKey) ? String(fields[rawKey]) : '';
      }
      const value = Object.prototype.hasOwnProperty.call(fields, escapedKey) ? fields[escapedKey] : '';
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
  );
}

export function resolveActiveGames(manifestNames, existingFolders) {
  return manifestNames.filter((name) => existingFolders.has(name));
}

export function composeCardHTML(position, activeGames) {
  let html = '';
  for (const game of activeGames) {
    const fields = game.rowsByPosition.get(position);
    if (!fields) continue;
    const rendered = renderTemplate(game.template, fields);
    html += `<div class="game-${game.name}">${rendered}</div>`;
  }
  return html;
}
