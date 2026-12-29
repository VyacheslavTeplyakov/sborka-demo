import type { GarageData, Need, Part, Place, Project } from './types';
import {
  getNeedStats,
  getPlaceFullPathString,
  getProjectForCategory,
  getUnassignedPartStats,
} from './selectors';

const HOMOGLYPHS: Record<string, string> = {
  а: 'a',
  в: 'b',
  с: 'c',
  е: 'e',
  н: 'h',
  к: 'k',
  м: 'm',
  о: 'o',
  р: 'p',
  т: 't',
  х: 'x',
};

export function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ');
}

export function normalizeCode(value: string): string {
  return normalizeText(value)
    .replace(/[-_\s/.]+/g, '')
    .replace(/[авсенкмортх]/g, (ch) => HOMOGLYPHS[ch] ?? ch);
}

export interface SearchPartHit {
  key: string;
  part: Part;
  need: Need | null;
  project: Project | null;
  have: number;
  required: number | null;
  deficit: number;
  locations: Array<{
    placeId: string | null;
    label: string;
    qty: number;
    installed: boolean;
  }>;
}

export interface SearchResults {
  exactPlaces: Place[];
  parts: SearchPartHit[];
  places: Place[];
}

export function matchesPartQuery(part: Part, rawQuery: string): boolean {
  const qText = normalizeText(rawQuery);
  const qCode = normalizeCode(rawQuery);
  if (!qText) return false;

  if (normalizeText(part.name).includes(qText)) return true;
  if (part.aliases?.some((a) => normalizeText(a).includes(qText))) return true;
  if (part.note && normalizeText(part.note).includes(qText)) return true;
  if (part.sku && qCode && normalizeCode(part.sku).includes(qCode)) return true;
  if (part.sku && normalizeText(part.sku).includes(qText)) return true;

  return false;
}

export function matchesPlaceQuery(
  data: GarageData,
  place: Place,
  rawQuery: string
): { exactCode: boolean; matched: boolean } {
  const qText = normalizeText(rawQuery);
  const qCode = normalizeCode(rawQuery);
  if (!qText) return { exactCode: false, matched: false };

  if (place.code && qCode && normalizeCode(place.code) === qCode) {
    return { exactCode: true, matched: true };
  }
  if (place.code && qCode && normalizeCode(place.code).includes(qCode)) {
    return { exactCode: false, matched: true };
  }
  if (normalizeText(place.name).includes(qText)) {
    return { exactCode: false, matched: true };
  }
  const fullPath = getPlaceFullPathString(data, place.id);
  if (normalizeText(fullPath).includes(qText)) {
    return { exactCode: false, matched: true };
  }
  return { exactCode: false, matched: false };
}

export function searchGarage(
  data: GarageData,
  rawQuery: string,
  scopeProjectId: string | null
): SearchResults {
  const qText = normalizeText(rawQuery);
  if (!qText) {
    return { exactPlaces: [], parts: [], places: [] };
  }

  const exactPlaces: Place[] = [];
  const otherPlaces: Place[] = [];

  for (const place of data.places) {
    const res = matchesPlaceQuery(data, place, rawQuery);
    if (res.exactCode) {
      exactPlaces.push(place);
    } else if (res.matched && scopeProjectId === null) {
      otherPlaces.push(place);
    }
  }

  const partHits: SearchPartHit[] = [];

  for (const part of data.parts) {
    if (!matchesPartQuery(part, rawQuery)) continue;

    const partNeeds = data.needs.filter((n) => n.partId === part.id);
    let addedForPart = false;

    for (const need of partNeeds) {
      const project = getProjectForCategory(data, need.categoryId);
      if (scopeProjectId && project?.id !== scopeProjectId) continue;

      const stats = getNeedStats(data, need.id);
      const locations = stats.placeSummaries.map((ps) => ({
        placeId: ps.placeId,
        label: ps.code ?? ps.label,
        qty: ps.qty,
        installed: ps.installed,
      }));

      partHits.push({
        key: `need:${need.id}`,
        part,
        need,
        project,
        have: stats.have,
        required: need.qty,
        deficit: stats.deficit,
        locations,
      });
      addedForPart = true;
    }

    if (scopeProjectId === null) {
      const freeStats = getUnassignedPartStats(data, part.id);
      if (freeStats && (freeStats.totalQty > 0 || !addedForPart)) {
        partHits.push({
          key: `free:${part.id}`,
          part,
          need: null,
          project: null,
          have: freeStats.totalQty,
          required: null,
          deficit: 0,
          locations: freeStats.placeSummaries.map((ps) => ({
            placeId: ps.placeId,
            label: ps.code ?? ps.label,
            qty: ps.qty,
            installed: ps.installed,
          })),
        });
      }
    }
  }

  return {
    exactPlaces,
    parts: partHits,
    places: otherPlaces,
  };
}

export function findSimilarParts(
  data: GarageData,
  rawName: string,
  rawSku = ''
): Part[] {
  const qText = normalizeText(rawName);
  const qCode = normalizeCode(rawSku);
  if (qText.length < 2 && qCode.length < 3) return [];
  return data.parts.filter((part) => {
    if (qCode.length >= 3 && part.sku && normalizeCode(part.sku) === qCode) {
      return true;
    }
    if (qText.length >= 2) {
      const pName = normalizeText(part.name);
      if (pName.includes(qText) || qText.includes(pName)) return true;
      if (
        part.aliases?.some((a) => {
          const na = normalizeText(a);
          return na.includes(qText) || qText.includes(na);
        })
      ) {
        return true;
      }
    }
    return false;
  });
}
