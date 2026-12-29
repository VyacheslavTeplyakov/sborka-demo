export type PhotoKey = 'bmw' | 'lancia' | 'clip' | 'box' | 'w124';

export type Condition =
  | 'new'
  | 'used'
  | 'unchecked'
  | 'restored'
  | 'repair'
  | 'damaged'
  | string;

export type StockStatus = 'stored' | 'installed' | 'sold';

export interface Project {
  id: string;
  name: string;
  year: number;
  photo?: PhotoKey;
}

export interface Category {
  id: string;
  projectId: string;
  parentId: string | null;
  name: string;
}

export interface Place {
  id: string;
  name: string;
  code?: string;
  parentId: string | null;
  photo?: PhotoKey;
}

export interface Part {
  id: string;
  name: string;
  sku?: string;
  aliases?: string[];
  note?: string;
  photo?: PhotoKey;
}

export interface Need {
  id: string;
  categoryId: string;
  partId: string;
  qty: number;
}

export interface Lot {
  id: string;
  partId: string;
  costProjectId: string | null;
  qty: number;
  priceKop: number | null;
  condition: Condition;
}

export interface Stock {
  id: string;
  lotId: string;
  needId: string | null;
  qty: number;
  placeId: string | null;
  status: StockStatus;
  askingKop?: number;
}

export interface GarageEvent {
  id: string;
  ts: string;
  type: string;
  refs: Record<string, string>;
  before?: unknown;
  after?: unknown;
}

export interface GarageData {
  schemaVersion: number;
  currency: string;
  projects: Project[];
  categories: Category[];
  places: Place[];
  parts: Part[];
  needs: Need[];
  lots: Lot[];
  stock: Stock[];
  events: GarageEvent[];
}

export type TabId = 'garage' | 'catalog' | 'storage' | 'lists';
export type ListsSubtab = 'buy' | 'surplus' | 'sell';

export interface NewPartPrefill {
  name?: string;
  placeId?: string | null;
  projectId?: string | null;
  categoryId?: string | null;
}

export type Route =
  | { kind: 'garage' }
  | { kind: 'unassigned' }
  | { kind: 'project'; projectId: string }
  | { kind: 'category'; projectId: string; categoryId: string }
  | { kind: 'search' }
  | {
      kind: 'part';
      partId: string;
      needId: string | null;
      completedBannerTs?: number;
    }
  | { kind: 'storage' }
  | { kind: 'place'; placeId: string | 'unplaced' }
  | { kind: 'lists'; projectId: string; subtab: ListsSubtab }
  | { kind: 'newPart'; prefill?: NewPartPrefill }
  | { kind: 'backup' };
