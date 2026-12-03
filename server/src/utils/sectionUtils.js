/**
 * Normalizes section display names so bare single-letter section codes (e.g. "A", "B")
 * render consistently as "Section A", "Section B", etc.
 */
function formatSectionName(name) {
  const trimmed = String(name || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';

  if (/^[A-Za-z]$/.test(trimmed)) {
    return `Section ${trimmed.toUpperCase()}`;
  }

  const match = /^section\s+([A-Za-z0-9-]+)$/i.exec(trimmed);
  if (match) {
    const suffix = /^[a-z]$/.test(match[1]) ? match[1].toUpperCase() : match[1];
    return `Section ${suffix}`;
  }

  return trimmed;
}

/**
 * Deduplicates legacy single-letter section rows (e.g. "A" / "B") against canonical
 * "Section A" / "Section B" rows within the same semester, keeping the active/canonical row
 * and formatting its name consistently.
 */
function dedupeAndNormalizeSections(rows = []) {
  const grouped = new Map();

  for (const row of rows) {
    const normalizedName = formatSectionName(row.name);
    const semKey = row.semester_id ?? 'none';
    const key = `${semKey}::${normalizedName.toLowerCase()}`;

    const candidate = {
      ...row,
      name: normalizedName,
      _rawName: row.name
    };

    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, candidate);
      continue;
    }

    const candCount = Number(candidate.student_count || 0);
    const existCount = Number(existing.student_count || 0);
    const candIsCanonical = /^section\s+/i.test(String(candidate._rawName || '').trim());
    const existIsCanonical = /^section\s+/i.test(String(existing._rawName || '').trim());

    let shouldReplace = false;
    if (candCount !== existCount) {
      shouldReplace = candCount > existCount;
    } else if (candIsCanonical !== existIsCanonical) {
      shouldReplace = candIsCanonical;
    } else {
      shouldReplace = Number(candidate.id) < Number(existing.id);
    }

    if (shouldReplace) {
      grouped.set(key, candidate);
    }
  }

  return Array.from(grouped.values())
    .map(({ student_count, _rawName, ...clean }) => clean)
    .sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = {
  formatSectionName,
  dedupeAndNormalizeSections
};
