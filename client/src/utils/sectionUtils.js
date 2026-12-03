export function formatSectionName(name) {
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

export function normalizeSections(sections = []) {
  const grouped = new Map();

  for (const sec of sections) {
    const normalizedName = formatSectionName(sec.name);
    const semKey = sec.semester_id ?? 'none';
    const key = `${semKey}::${normalizedName.toLowerCase()}`;
    const candidate = { ...sec, name: normalizedName, _rawName: sec.name };

    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, candidate);
      continue;
    }

    const candCanonical = /^section\s+/i.test(String(candidate._rawName || '').trim());
    const existCanonical = /^section\s+/i.test(String(existing._rawName || '').trim());
    if (candCanonical && !existCanonical) {
      grouped.set(key, candidate);
    }
  }

  return Array.from(grouped.values())
    .map(({ _rawName, ...clean }) => clean)
    .sort((a, b) => a.name.localeCompare(b.name));
}
