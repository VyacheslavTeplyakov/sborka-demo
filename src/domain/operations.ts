import type { Condition, GarageData, Lot, Need, Part, Stock } from './types';
import { getMovableSources, getPlaceById, getProjectForCategory } from './selectors';

let idSeq = 1000;
function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}${idSeq}`;
}

export interface MoveStockParams {
  partId: string;
  needId: string | null;
  sourceGroupKey: string;
  targetPlaceId: string | null;
  qty: number;
}

export interface MoveValidationResult {
  ok: boolean;
  error?: string;
  sourceLabel?: string;
  targetLabel?: string;
  sourceAfter?: number;
  targetAfter?: number;
  totalQty?: number;
}

export function validateMoveStock(
  data: GarageData,
  params: MoveStockParams
): MoveValidationResult {
  const sources = getMovableSources(data, params.partId, params.needId);
  const source = sources.find((s) => s.key === params.sourceGroupKey);
  if (!source) {
    return { ok: false, error: 'Не найден исходный остаток' };
  }

  const targetPlace = getPlaceById(data, params.targetPlaceId);
  const targetLabel = targetPlace
    ? (targetPlace.code ?? targetPlace.name)
    : 'Без адреса';

  if (source.placeId === params.targetPlaceId) {
    return {
      ok: false,
      error: 'Выберите другое место назначения',
      sourceLabel: source.label,
      targetLabel,
    };
  }

  if (!Number.isInteger(params.qty) || params.qty < 1) {
    return {
      ok: false,
      error: 'Укажите целое количество не меньше 1',
      sourceLabel: source.label,
      targetLabel,
    };
  }

  if (params.qty > source.qty) {
    const placePrefix = source.placeId ? `В ${source.label}` : 'Без адреса';
    return {
      ok: false,
      error: `${placePrefix} только ${source.qty} шт.`,
      sourceLabel: source.label,
      targetLabel,
    };
  }

  const existingTarget = sources.find(
    (s) =>
      s.placeId === params.targetPlaceId &&
      (s.askingKop ?? null) === (source.askingKop ?? null)
  );
  const totalQty = sources
    .filter((s) => (s.askingKop ?? null) === (source.askingKop ?? null))
    .reduce((acc, s) => acc + s.qty, 0);

  return {
    ok: true,
    sourceLabel: source.label,
    targetLabel,
    sourceAfter: source.qty - params.qty,
    targetAfter: (existingTarget?.qty ?? 0) + params.qty,
    totalQty,
  };
}

export function moveStock(
  data: GarageData,
  params: MoveStockParams
): { data: GarageData; error?: string } {
  const check = validateMoveStock(data, params);
  if (!check.ok) {
    return { data, error: check.error };
  }

  const sources = getMovableSources(data, params.partId, params.needId);
  const source = sources.find((s) => s.key === params.sourceGroupKey)!;
  const sourceIds = new Set(source.stockIds);

  let remaining = params.qty;
  const nextStock: Stock[] = [];
  const movedChunks: Array<{
    lotId: string;
    needId: string | null;
    qty: number;
    askingKop?: number;
  }> = [];

  for (const s of data.stock) {
    if (sourceIds.has(s.id) && remaining > 0) {
      const take = Math.min(s.qty, remaining);
      remaining -= take;
      movedChunks.push({
        lotId: s.lotId,
        needId: s.needId,
        qty: take,
        ...(s.askingKop !== undefined ? { askingKop: s.askingKop } : {}),
      });
      const left = s.qty - take;
      if (left > 0) {
        nextStock.push({ ...s, qty: left });
      }
      // If left === 0, drop zero row per Spec §4 rule 7
    } else {
      nextStock.push({ ...s });
    }
  }

  // Merge ONLY completely identical stock rows of the same lot (Spec §4 rule 7)
  for (const chunk of movedChunks) {
    const identical = nextStock.find(
      (s) =>
        s.lotId === chunk.lotId &&
        s.needId === chunk.needId &&
        s.placeId === params.targetPlaceId &&
        s.status === 'stored' &&
        (s.askingKop ?? null) === (chunk.askingKop ?? null)
    );
    if (identical) {
      identical.qty += chunk.qty;
    } else {
      nextStock.push({
        id: nextId('s'),
        lotId: chunk.lotId,
        needId: chunk.needId,
        qty: chunk.qty,
        placeId: params.targetPlaceId,
        status: 'stored',
        ...(chunk.askingKop !== undefined
          ? { askingKop: chunk.askingKop }
          : {}),
      });
    }
  }

  return {
    data: {
      ...data,
      stock: nextStock,
    },
  };
}

export interface AddLotParams {
  partId: string;
  needId: string | null;
  qty: number;
  priceKop: number | null;
  placeId: string | null;
  condition: Condition;
}

export function addLot(
  data: GarageData,
  params: AddLotParams
): { data: GarageData; lotId?: string; error?: string } {
  if (!Number.isInteger(params.qty) || params.qty < 1) {
    return { data, error: 'Количество должно быть не меньше 1' };
  }

  let costProjectId: string | null = null;
  if (params.needId) {
    const need = data.needs.find((n) => n.id === params.needId);
    if (need) {
      costProjectId = getProjectForCategory(data, need.categoryId)?.id ?? null;
    }
  }

  const lotId = nextId('l');
  const newLot: Lot = {
    id: lotId,
    partId: params.partId,
    costProjectId,
    qty: params.qty,
    priceKop: params.priceKop,
    condition: params.condition,
  };

  const newStock: Stock = {
    id: nextId('s'),
    lotId,
    needId: params.needId,
    qty: params.qty,
    placeId: params.placeId,
    status: 'stored',
  };

  return {
    lotId,
    data: {
      ...data,
      lots: [...data.lots, newLot],
      stock: [...data.stock, newStock],
    },
  };
}

export interface CreatePartParams {
  name: string;
  qty: number;
  placeId: string | null;
  projectId: string | null;
  categoryId: string | null;
  requiredQty?: number;
  priceKop: number | null;
  sku?: string;
  condition: Condition;
  note?: string;
}

export function createPart(
  data: GarageData,
  params: CreatePartParams
): {
  data: GarageData;
  partId?: string;
  needId?: string | null;
  error?: string;
} {
  const trimmedName = params.name.trim();
  if (!trimmedName) {
    return { data, error: 'Введите название детали' };
  }
  if (!Number.isInteger(params.qty) || params.qty < 1) {
    return { data, error: 'Количество должно быть не меньше 1' };
  }

  const partId = nextId('p');
  const newPart: Part = {
    id: partId,
    name: trimmedName,
    ...(params.sku?.trim() ? { sku: params.sku.trim() } : {}),
    ...(params.note?.trim() ? { note: params.note.trim() } : {}),
  };

  let needId: string | null = null;
  let newNeeds = data.needs;
  let costProjectId: string | null = null;

  if (params.projectId && params.categoryId) {
    needId = nextId('n');
    const reqQty =
      params.requiredQty && params.requiredQty >= 1
        ? Math.floor(params.requiredQty)
        : params.qty;
    const newNeed: Need = {
      id: needId,
      categoryId: params.categoryId,
      partId,
      qty: reqQty,
    };
    newNeeds = [...data.needs, newNeed];
    costProjectId = params.projectId;
  }

  const lotId = nextId('l');
  const newLot: Lot = {
    id: lotId,
    partId,
    costProjectId,
    qty: params.qty,
    priceKop: params.priceKop,
    condition: params.condition,
  };

  const newStock: Stock = {
    id: nextId('s'),
    lotId,
    needId,
    qty: params.qty,
    placeId: params.placeId,
    status: 'stored',
  };

  return {
    partId,
    needId,
    data: {
      ...data,
      parts: [...data.parts, newPart],
      needs: newNeeds,
      lots: [...data.lots, newLot],
      stock: [...data.stock, newStock],
    },
  };
}
