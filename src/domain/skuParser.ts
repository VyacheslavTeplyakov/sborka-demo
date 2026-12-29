export interface SkuExtractionResult {
  best: string;
  candidates: string[];
  rawText: string;
}

const NOISE_WORDS = new Set([
  'MADE',
  'IN',
  'GERMANY',
  'MERCEDES',
  'BENZ',
  'BOSCH',
  'BMW',
  'ORIGINAL',
  'TEILE',
  'PART',
  'NO',
  'NR',
  'QTY',
  'PCS',
  'STUCK',
  'DATE',
  'LOT',
  'OEM',
]);

function cleanRawLine(line: string): string {
  return line
    .toUpperCase()
    .replace(/[^A-Z0-9\-./\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function scoreCandidate(token: string): number {
  const compact = token.replace(/[\s\-./]/g, '');
  if (compact.length < 4 || compact.length > 22) return -1;

  const digits = (compact.match(/\d/g) ?? []).length;
  const letters = (compact.match(/[A-Z]/g) ?? []).length;

  // Real automotive part numbers almost always contain at least 2 digits
  if (digits < 2) return -1;

  let score = 0;

  // Classic Mercedes (A1248204766, A 124 820 47 66)
  if (/^[A-Z]\s?\d{3}\s?\d{3}\s?\d{2}\s?\d{2}$/.test(token)) score += 60;
  // Classic BMW (51 41 1 973 500 or 11 digits)
  if (/^\d{2}\s?\d{2}\s?\d\s?\d{3}\s?\d{3}$/.test(token)) score += 55;
  // Classic Bosch (1 235 522 430 or 10 digits)
  if (/^\d\s?\d{3}\s?\d{3}\s?\d{3}$/.test(token)) score += 55;
  // Hyphenated / alphanumeric SKU (CL-042, 8D0-411-317)
  if (/^[A-Z0-9]{2,5}[-./][A-Z0-9]{2,6}([-./][A-Z0-9]{1,5})?$/.test(token)) {
    score += 40;
  }

  // Prefer realistic OEM lengths (6..14 chars)
  if (compact.length >= 6 && compact.length <= 14) score += 25;
  else if (compact.length >= 4 && compact.length <= 18) score += 10;

  // Bonus for high digit ratio (OEM numbers are mostly digits)
  if (digits >= 4) score += 15;
  if (letters > 0 && digits >= 3) score += 10;

  // Penalize date-like patterns (e.g. 12.04.1992 or 2026-12-29)
  if (/^\d{2}[./-]\d{2}[./-]\d{2,4}$/.test(token)) score -= 45;
  if (/^\d{4}[./-]\d{2}[./-]\d{2}$/.test(token)) score -= 45;

  return score;
}

function normalizeDisplaySku(token: string): string {
  // Collapse spaced pure-OEM patterns like "A 124 820 47 66" -> "A1248204766"
  if (/^[A-Z]\s\d{3}\s\d{3}\s\d{2}\s\d{2}$/.test(token)) {
    return token.replace(/\s+/g, '');
  }
  if (/^\d(\s\d{3}){3}$/.test(token)) {
    return token.replace(/\s+/g, '');
  }
  if (/^\d{2}\s\d{2}\s\d\s\d{3}\s\d{3}$/.test(token)) {
    return token.replace(/\s+/g, '');
  }
  return token.replace(/\s+/g, ' ').trim();
}

export function extractSkuCandidates(rawText: string): SkuExtractionResult {
  const seen = new Map<string, { display: string; score: number }>();

  const addCandidate = (raw: string) => {
    const trimmed = raw.replace(/^[-./\s]+|[-./\s]+$/g, '');
    if (!trimmed) return;
    const score = scoreCandidate(trimmed);
    if (score < 0) return;

    const display = normalizeDisplaySku(trimmed);
    const key = display.replace(/[\s\-./]/g, '');
    const existing = seen.get(key);
    if (!existing || score > existing.score) {
      seen.set(key, { display, score });
    }
  };

  const lines = rawText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = cleanRawLine(rawLine);
    if (!line) continue;

    // 1. Check for spaced OEM patterns inside the line (Mercedes, BMW, Bosch)
    const oemMatches = line.match(
      /\b(?:[A-Z]\s?\d{3}\s?\d{3}\s?\d{2}\s?\d{2}|\d{2}\s?\d{2}\s?\d\s?\d{3}\s?\d{3}|\d\s?\d{3}\s?\d{3}\s?\d{3})\b/g
    );
    if (oemMatches) {
      for (const m of oemMatches) addCandidate(m);
    }

    // 2. Check individual tokens separated by spaces
    const words = line.split(' ').filter((w) => w && !NOISE_WORDS.has(w));
    for (const w of words) {
      addCandidate(w);
    }

    // 3. Check whole filtered line if compact (e.g. "A 124 440 56 32")
    const joined = words.join(' ');
    if (joined && joined.length <= 24) {
      addCandidate(joined);
    }
  }

  const ranked = Array.from(seen.values())
    .sort((a, b) => b.score - a.score)
    .map((x) => x.display)
    .slice(0, 5);

  return {
    best: ranked[0] ?? '',
    candidates: ranked,
    rawText: rawText.trim(),
  };
}
