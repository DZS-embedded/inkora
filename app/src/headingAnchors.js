// Resolve Markdown fragments against the same nonempty heading order as the outline.
export function findHeadingIndex(href, headings) {
  if (typeof href !== 'string' || !href.startsWith('#') || href.length === 1) return -1;
  let fragment;
  try {
    fragment = decodeURIComponent(href.slice(1));
  } catch {
    return -1;
  }

  const used = new Set();
  let index = 0;
  for (const { text } of headings) {
    const trimmed = text.trim();
    if (!trimmed) continue;
    const base = trimmed.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_\-\s]/gu, '').replace(/\s/g, '-');
    let slug = base;
    let suffix = 0;
    while (used.has(slug)) slug = `${base}-${++suffix}`;
    used.add(slug);
    if (slug === fragment) return index;
    index += 1;
  }
  return -1;
}
