import type {
  Category,
  Condition,
  GarageData,
  Lot,
  Need,
  Part,
  Place,
  Project,
  Stock,
} from './types';

export function isServiceableCondition(condition: Condition): boolean {
  return (
    condition === 'new' || condition === 'used' || condition === 'restored'
  );
}

export function getProjectById(
  data: GarageData,
  projectId: string
): Project | undefined {
  return data.projects.find((p) => p.id === projectId);
}

export function getPartById(
  data: GarageData,
  partId: string
): Part | undefined {
  return data.parts.find((p) => p.id === partId);
}

export function getLotById(data: GarageData, lotId: string): Lot | undefined {
  return data.lots.find((l) => l.id === lotId);
}

export function getPlaceById(
  data: GarageData,
  placeId: string | null
): Place | undefined {
  if (!placeId) return undefined;
  return data.places.find((p) => p.id === placeId);
}

export function getCategoryById(
  data: GarageData,
  categoryId: string
): Category | undefined {
  return data.categories.find((c) => c.id === categoryId);
}

export function getProjectForCategory(
  data: GarageData,
  categoryId: string
): Project | null {
  const cat = getCategoryById(data, categoryId);
  if (!cat) return null;
  return getProjectById(data, cat.projectId) ?? null;
}

export function getCategoryPath(
  data: GarageData,
  categoryId: string
): Category[] {
  const path: Category[] = [];
  let cur = getCategoryById(data, categoryId);
  const visited = new Set<string>();
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    path.unshift(cur);
    cur = cur.parentId ? getCategoryById(data, cur.parentId) : undefined;
  }
  return path;
}

export function getPlacePath(data: GarageData, placeId: string): Place[] {
  const path: Place[] = [];
  let cur = getPlaceById(data, placeId);
  const visited = new Set<string>();
  while (cur && !visited.has(cur.id)) {
    visited.add(cur.id);
    path.unshift(cur);
    cur = cur.parentId ? getPlaceById(data, cur.parentId) : undefined;
  }
  return path;
}

export function getPlaceParentPathString(
  data: GarageData,
  placeId: string,
  separator = ' · '
): string {
  const path = getPlacePath(data, placeId);
  if (path.length <= 1) return '';
  return path
    .slice(0, -1)
    .map((p) => p.name)
    .join(separator);
}

export function getPlaceFullPathString(
  data: GarageData,
  placeId: string,
  separator = ' / '
): string {
  return getPlacePath(data, placeId)
    .map((p) => p.name)
    .join(separator);
}

export function getDescendantCategoryIds(
  data: GarageData,
  categoryId: string
): Set<string> {
  const result = new Set<string>([categoryId]);
  let added = true;
  while (added) {
    added = false;
    for (const c of data.categories) {
      if (c.parentId && result.has(c.parentId) && !result.has(c.id)) {
        result.add(c.id);
        added = true;
      }
    }
  }
  return result;
}

export function getChildCategories(
  data: GarageData,
  projectId: string,
  parentId: string | null
): Category[] {
  return data.categories.filter(
    (c) => c.projectId === projectId && c.parentId === parentId
  );
}

export function getChildPlaces(
  data: GarageData,
  parentId: string | null
): Place[] {
  return data.places.filter((p) => p.parentId === parentId);
}

export interface PlaceSummary {
  placeId: string | null;
  label: string;
  code?: string;
  subtitle: string;
  qty: number;
  installed: boolean;
  photo?: Place['photo'];
}

export interface StockWithLot {
  stock: Stock;
  lot: Lot;
  place: Place | null;
}

export interface NeedStats {
  need: Need;
  part: Part;
  project: Project;
  categoryPath: Category[];
  have: number;
  deficit: number;
  surplus: number;
  installedQty: number;
  storedNormalQty: number;
  forSaleQty: number;
  repairOrUncheckedQty: number;
  storedNormal: StockWithLot[];
  installed: StockWithLot[];
  forSale: StockWithLot[];
  repairOrUnchecked: StockWithLot[];
  allActive: StockWithLot[];
  placeSummaries: PlaceSummary[];
  spentKop: number;
  knownPriceLotsCount: number;
  unknownPriceLotsCount: number;
  lotCount: number;
  singleCondition: Condition | null;
  isHeterogeneous: boolean;
}

function buildPlaceSummaries(
  data: GarageData,
  entries: StockWithLot[]
): PlaceSummary[] {
  const map = new Map<string, PlaceSummary>();

  for (const item of entries) {
    if (item.stock.qty <= 0) continue;
    const isInst = item.stock.status === 'installed';
    const key = isInst
      ? '__installed__'
      : item.stock.placeId
        ? `place:${item.stock.placeId}`
        : '__unplaced__';

    const existing = map.get(key);
    if (existing) {
      existing.qty += item.stock.qty;
    } else if (isInst) {
      map.set(key, {
        placeId: null,
        label: 'На машине',
        subtitle: 'Установлено',
        qty: item.stock.qty,
        installed: true,
      });
    } else if (item.place) {
      map.set(key, {
        placeId: item.place.id,
        label: item.place.name,
        code: item.place.code,
        subtitle: getPlaceParentPathString(data, item.place.id),
        qty: item.stock.qty,
        installed: false,
        photo: item.place.photo,
      });
    } else {
      map.set(key, {
        placeId: null,
        label: 'Без адреса',
        subtitle: 'Место не указано',
        qty: item.stock.qty,
        installed: false,
      });
    }
  }

  return Array.from(map.values());
}

export function getNeedStats(data: GarageData, needId: string): NeedStats {
  const need = data.needs.find((n) => n.id === needId);
  if (!need) {
    throw new Error(`Need not found: ${needId}`);
  }
  const part = getPartById(data, need.partId)!;
  const project = getProjectForCategory(data, need.categoryId)!;
  const categoryPath = getCategoryPath(data, need.categoryId);

  const activeStocks: StockWithLot[] = [];
  for (const s of data.stock) {
    if (s.needId !== needId || s.status === 'sold' || s.qty <= 0) continue;
    const lot = getLotById(data, s.lotId);
    if (!lot) continue;
    activeStocks.push({
      stock: s,
      lot,
      place: getPlaceById(data, s.placeId) ?? null,
    });
  }

  const installed: StockWithLot[] = [];
  const storedNormal: StockWithLot[] = [];
  const forSale: StockWithLot[] = [];
  const repairOrUnchecked: StockWithLot[] = [];

  for (const item of activeStocks) {
    if (item.stock.status === 'installed') {
      installed.push(item);
    } else if (item.stock.askingKop !== undefined) {
      forSale.push(item);
    } else if (isServiceableCondition(item.lot.condition)) {
      storedNormal.push(item);
    } else {
      repairOrUnchecked.push(item);
    }
  }

  const installedQty = installed.reduce((acc, i) => acc + i.stock.qty, 0);
  const storedNormalQty = storedNormal.reduce((acc, i) => acc + i.stock.qty, 0);
  const forSaleQty = forSale.reduce((acc, i) => acc + i.stock.qty, 0);
  const repairOrUncheckedQty = repairOrUnchecked.reduce(
    (acc, i) => acc + i.stock.qty,
    0
  );

  const have = installedQty + storedNormalQty;
  const deficit = Math.max(0, need.qty - have);
  const remainingNeedAfterInstalled = Math.max(0, need.qty - installedQty);
  const surplus = Math.max(0, storedNormalQty - remainingNeedAfterInstalled);

  // Deduplicate lots so split stock rows never double-count purchase spend
  const uniqueLots = new Map<string, Lot>();
  for (const item of activeStocks) {
    uniqueLots.set(item.lot.id, item.lot);
  }
  // Also include sold lots if any were originally linked to this need
  for (const s of data.stock) {
    if (s.needId === needId) {
      const lot = getLotById(data, s.lotId);
      if (lot) uniqueLots.set(lot.id, lot);
    }
  }

  let spentKop = 0;
  let knownPriceLotsCount = 0;
  let unknownPriceLotsCount = 0;
  const conditions = new Set<Condition>();
  for (const lot of uniqueLots.values()) {
    conditions.add(lot.condition);
    if (lot.priceKop !== null) {
      spentKop += lot.qty * lot.priceKop;
      knownPriceLotsCount += 1;
    } else {
      unknownPriceLotsCount += 1;
    }
  }

  const nonEmptyGroupCount = [
    storedNormal.length > 0,
    installed.length > 0,
    forSale.length > 0,
    repairOrUnchecked.length > 0,
  ].filter(Boolean).length;

  const isHeterogeneous =
    nonEmptyGroupCount > 1 || conditions.size > 1 || forSale.length > 0;

  return {
    need,
    part,
    project,
    categoryPath,
    have,
    deficit,
    surplus,
    installedQty,
    storedNormalQty,
    forSaleQty,
    repairOrUncheckedQty,
    storedNormal,
    installed,
    forSale,
    repairOrUnchecked,
    allActive: activeStocks,
    placeSummaries: buildPlaceSummaries(data, [
      ...storedNormal,
      ...installed,
      ...repairOrUnchecked,
      ...forSale,
    ]),
    spentKop,
    knownPriceLotsCount,
    unknownPriceLotsCount,
    lotCount: uniqueLots.size,
    singleCondition:
      conditions.size === 1 ? Array.from(conditions)[0] : null,
    isHeterogeneous,
  };
}

export interface UnassignedPartStats {
  part: Part;
  activeStocks: StockWithLot[];
  totalQty: number;
  placeSummaries: PlaceSummary[];
  spentKop: number;
  knownPriceLotsCount: number;
  unknownPriceLotsCount: number;
  lotCount: number;
  singleCondition: Condition | null;
}

export function getUnassignedPartStats(
  data: GarageData,
  partId: string
): UnassignedPartStats | null {
  const part = getPartById(data, partId);
  if (!part) return null;

  const activeStocks: StockWithLot[] = [];
  for (const s of data.stock) {
    if (s.needId !== null || s.status === 'sold' || s.qty <= 0) continue;
    const lot = getLotById(data, s.lotId);
    if (!lot || lot.partId !== partId) continue;
    activeStocks.push({
      stock: s,
      lot,
      place: getPlaceById(data, s.placeId) ?? null,
    });
  }

  if (activeStocks.length === 0) return null;

  const uniqueLots = new Map<string, Lot>();
  for (const item of activeStocks) {
    uniqueLots.set(item.lot.id, item.lot);
  }

  let spentKop = 0;
  let knownPriceLotsCount = 0;
  let unknownPriceLotsCount = 0;
  const conditions = new Set<Condition>();
  for (const lot of uniqueLots.values()) {
    conditions.add(lot.condition);
    if (lot.priceKop !== null) {
      spentKop += lot.qty * lot.priceKop;
      knownPriceLotsCount += 1;
    } else {
      unknownPriceLotsCount += 1;
    }
  }

  return {
    part,
    activeStocks,
    totalQty: activeStocks.reduce((acc, i) => acc + i.stock.qty, 0),
    placeSummaries: buildPlaceSummaries(data, activeStocks),
    spentKop,
    knownPriceLotsCount,
    unknownPriceLotsCount,
    lotCount: uniqueLots.size,
    singleCondition:
      conditions.size === 1 ? Array.from(conditions)[0] : null,
  };
}

export function getAllUnassignedParts(
  data: GarageData
): UnassignedPartStats[] {
  const partIds = new Set<string>();
  for (const s of data.stock) {
    if (s.needId !== null || s.status === 'sold' || s.qty <= 0) continue;
    const lot = getLotById(data, s.lotId);
    if (lot) partIds.add(lot.partId);
  }
  const list: UnassignedPartStats[] = [];
  for (const partId of partIds) {
    const stats = getUnassignedPartStats(data, partId);
    if (stats) list.push(stats);
  }
  return list;
}

export interface ProjectStats {
  project: Project;
  positionsCount: number;
  completedCount: number;
  toBuyCount: number;
  forSaleCount: number;
  surplusCount: number;
  spentKop: number;
  unknownPriceLotsCount: number;
  needStatsList: NeedStats[];
}

export function getProjectStats(
  data: GarageData,
  projectId: string
): ProjectStats {
  const project = getProjectById(data, projectId)!;
  const projectCategoryIds = new Set(
    data.categories.filter((c) => c.projectId === projectId).map((c) => c.id)
  );
  const projectNeeds = data.needs.filter((n) =>
    projectCategoryIds.has(n.categoryId)
  );

  const needStatsList = projectNeeds.map((n) => getNeedStats(data, n.id));
  const positionsCount = needStatsList.length;
  const toBuyCount = needStatsList.filter((s) => s.deficit > 0).length;
  const completedCount = needStatsList.filter((s) => s.deficit === 0).length;
  const forSaleCount = needStatsList.reduce(
    (acc, s) => acc + s.forSale.length,
    0
  );
  const surplusCount = needStatsList.filter((s) => s.surplus > 0).length;

  let spentKop = 0;
  let unknownPriceLotsCount = 0;
  for (const lot of data.lots) {
    if (lot.costProjectId !== projectId) continue;
    if (lot.priceKop !== null) {
      spentKop += lot.qty * lot.priceKop;
    } else {
      unknownPriceLotsCount += 1;
    }
  }

  return {
    project,
    positionsCount,
    completedCount,
    toBuyCount,
    forSaleCount,
    surplusCount,
    spentKop,
    unknownPriceLotsCount,
    needStatsList,
  };
}

export interface CategoryStats {
  category: Category;
  positionsCount: number;
  completedCount: number;
  toBuyCount: number;
  directNeedStats: NeedStats[];
  childCategories: Category[];
}

export function getCategoryStats(
  data: GarageData,
  categoryId: string
): CategoryStats {
  const category = getCategoryById(data, categoryId)!;
  const subtreeIds = getDescendantCategoryIds(data, categoryId);
  const allSubtreeNeeds = data.needs.filter((n) =>
    subtreeIds.has(n.categoryId)
  );
  const allStats = allSubtreeNeeds.map((n) => getNeedStats(data, n.id));
  const directNeedStats = allStats.filter(
    (s) => s.need.categoryId === categoryId
  );

  return {
    category,
    positionsCount: allStats.length,
    completedCount: allStats.filter((s) => s.deficit === 0).length,
    toBuyCount: allStats.filter((s) => s.deficit > 0).length,
    directNeedStats,
    childCategories: getChildCategories(data, category.projectId, categoryId),
  };
}

export interface PlaceContentItem {
  key: string;
  part: Part;
  need: Need | null;
  project: Project | null;
  qty: number;
  stocks: StockWithLot[];
}

export function getPlaceDirectContents(
  data: GarageData,
  placeId: string | null
): { items: PlaceContentItem[]; distinctPartCount: number } {
  const map = new Map<string, PlaceContentItem>();
  const distinctParts = new Set<string>();

  for (const s of data.stock) {
    if (s.status !== 'stored' || s.qty <= 0) continue;
    if (s.placeId !== placeId) continue;
    const lot = getLotById(data, s.lotId);
    if (!lot) continue;
    const part = getPartById(data, lot.partId);
    if (!part) continue;

    distinctParts.add(part.id);
    const need = s.needId
      ? (data.needs.find((n) => n.id === s.needId) ?? null)
      : null;
    const project = need ? getProjectForCategory(data, need.categoryId) : null;
    const key = `${part.id}::${need?.id ?? 'free'}`;

    const existing = map.get(key);
    const entry: StockWithLot = {
      stock: s,
      lot,
      place: getPlaceById(data, s.placeId) ?? null,
    };
    if (existing) {
      existing.qty += s.qty;
      existing.stocks.push(entry);
    } else {
      map.set(key, {
        key,
        part,
        need,
        project,
        qty: s.qty,
        stocks: [entry],
      });
    }
  }

  return {
    items: Array.from(map.values()),
    distinctPartCount: distinctParts.size,
  };
}

export function getPlaceDistinctPartCount(
  data: GarageData,
  placeId: string | null
): number {
  const distinctParts = new Set<string>();
  for (const s of data.stock) {
    if (s.status !== 'stored' || s.qty <= 0) continue;
    if (s.placeId !== placeId) continue;
    const lot = getLotById(data, s.lotId);
    if (lot) distinctParts.add(lot.partId);
  }
  return distinctParts.size;
}

export interface MovableSourceGroup {
  key: string;
  placeId: string | null;
  place: Place | null;
  label: string;
  subtitle: string;
  askingKop?: number;
  qty: number;
  stockIds: string[];
}

export function getMovableSources(
  data: GarageData,
  partId: string,
  needId: string | null
): MovableSourceGroup[] {
  const map = new Map<string, MovableSourceGroup>();

  for (const s of data.stock) {
    if (s.status !== 'stored' || s.qty <= 0) continue;
    if (s.needId !== needId) continue;
    const lot = getLotById(data, s.lotId);
    if (!lot || lot.partId !== partId) continue;

    const place = getPlaceById(data, s.placeId) ?? null;
    const key = `${s.placeId ?? '__none__'}::${s.askingKop ?? 'normal'}`;
    const existing = map.get(key);
    if (existing) {
      existing.qty += s.qty;
      existing.stockIds.push(s.id);
    } else {
      map.set(key, {
        key,
        placeId: s.placeId,
        place,
        label: place ? place.code ?? place.name : 'Без адреса',
        subtitle: place
          ? getPlaceParentPathString(data, place.id)
          : 'Место не указано',
        askingKop: s.askingKop,
        qty: s.qty,
        stockIds: [s.id],
      });
    }
  }

  return Array.from(map.values());
}

export interface ForSaleListItem {
  stock: Stock;
  lot: Lot;
  part: Part;
  need: Need;
  place: Place | null;
}

export function getProjectForSaleItems(
  data: GarageData,
  projectId: string
): ForSaleListItem[] {
  const stats = getProjectStats(data, projectId);
  const items: ForSaleListItem[] = [];
  for (const ns of stats.needStatsList) {
    for (const fs of ns.forSale) {
      items.push({
        stock: fs.stock,
        lot: fs.lot,
        part: ns.part,
        need: ns.need,
        place: fs.place,
      });
    }
  }
  return items;
}

export function getPhotoAssetCount(data: GarageData): number {
  const keys = new Set<string>();
  for (const p of data.projects) if (p.photo) keys.add(p.photo);
  for (const p of data.parts) if (p.photo) keys.add(p.photo);
  for (const p of data.places) if (p.photo) keys.add(p.photo);
  return keys.size;
}
