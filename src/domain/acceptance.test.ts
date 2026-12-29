import { describe, expect, it } from 'vitest';
import { createInitialGarageData } from '@/data/seed';
import {
  getAllUnassignedParts,
  getCategoryStats,
  getMovableSources,
  getNeedStats,
  getPlaceDirectContents,
  getProjectForSaleItems,
  getProjectStats,
} from '@/domain/selectors';
import { searchGarage } from '@/domain/search';
import { addLot, createPart, moveStock, validateMoveStock } from '@/domain/operations';
import { formatRub } from '@/domain/format';

describe('Приёмка макета М0 (T01–T10)', () => {
  it('T01: Открыть гараж, W124 500E и BMW', () => {
    const data = createInitialGarageData();
    expect(data.projects).toHaveLength(3);
    expect(getAllUnassignedParts(data)).toHaveLength(1);

    const w124 = getProjectStats(data, 'w124');
    expect(w124.positionsCount).toBe(5);
    expect(w124.toBuyCount).toBe(2);
    expect(w124.forSaleCount).toBe(1);
    expect(w124.spentKop).toBe(14950000);

    const bmw = getProjectStats(data, 'e30');
    expect(bmw.positionsCount).toBe(6);
    expect(bmw.toBuyCount).toBe(2);
    expect(bmw.forSaleCount).toBe(1);
    expect(bmw.spentKop).toBe(2415000);
    expect(formatRub(bmw.spentKop)).toBe('24\u00A0150\u00A0₽');
  });

  it('T02: Открыть BMW → Кузов → Двери → Левая передняя дверь → Обшивка', () => {
    const data = createInitialGarageData();
    const leftDoor = getCategoryStats(data, 'left');
    // Уплотнитель лежит уровнем выше обшивки
    expect(leftDoor.directNeedStats.map((s) => s.part.id)).toEqual(['seal']);
    expect(leftDoor.childCategories.map((c) => c.id)).toEqual(['trim']);

    const trim = getCategoryStats(data, 'trim');
    expect(trim.positionsCount).toBe(3);
    expect(trim.completedCount).toBe(2);
    expect(trim.toBuyCount).toBe(1);

    const panel = getNeedStats(data, 'n2');
    expect(panel.installedQty).toBe(1);
    expect(panel.placeSummaries[0]?.label).toBe('На машине');
  });

  it('T03: Искать «клипса», «CL042», затем «А12»', () => {
    const data = createInitialGarageData();

    const r1 = searchGarage(data, 'клипса', null);
    expect(r1.parts).toHaveLength(1);
    expect(r1.parts[0].part.id).toBe('clip');
    expect(r1.parts[0].locations.map((l) => `${l.label}:${l.qty}`)).toEqual([
      'A-12:6',
      'B-03:2',
    ]);

    const r2 = searchGarage(data, 'CL042', null);
    expect(r2.parts).toHaveLength(1);
    expect(r2.parts[0].part.id).toBe('clip');

    // Кириллическая А!
    const r3 = searchGarage(data, 'А12', null);
    expect(r3.exactPlaces).toHaveLength(1);
    expect(r3.exactPlaces[0].id).toBe('a12');

    const a12Contents = getPlaceDirectContents(data, 'a12');
    expect(a12Contents.distinctPartCount).toBe(2);
    expect(a12Contents.items.map((i) => i.part.id).sort()).toEqual([
      'clip',
      'handle',
    ]);
  });

  it('T04: Перенести 2 пистона из A-12 в B-03', () => {
    const data = createInitialGarageData();
    const sources = getMovableSources(data, 'clip', 'n1');
    const a12Source = sources.find((s) => s.placeId === 'a12')!;

    const res = moveStock(data, {
      partId: 'clip',
      needId: 'n1',
      sourceGroupKey: a12Source.key,
      targetPlaceId: 'b03',
      qty: 2,
    });
    expect(res.error).toBeUndefined();

    const stats = getNeedStats(res.data, 'n1');
    expect(stats.have).toBe(8);
    expect(stats.deficit).toBe(4);
    expect(stats.spentKop).toBe(65000);

    const byPlace = Object.fromEntries(
      stats.placeSummaries.map((p) => [p.placeId, p.qty])
    );
    expect(byPlace['a12']).toBe(4);
    expect(byPlace['b03']).toBe(4);
  });

  it('T05: Указать перенос 7 из A-12 либо тот же адрес', () => {
    const data = createInitialGarageData();
    const sources = getMovableSources(data, 'clip', 'n1');
    const a12Source = sources.find((s) => s.placeId === 'a12')!;

    const over = validateMoveStock(data, {
      partId: 'clip',
      needId: 'n1',
      sourceGroupKey: a12Source.key,
      targetPlaceId: 'b03',
      qty: 7,
    });
    expect(over.ok).toBe(false);
    expect(over.error).toBe('В A-12 только 6 шт.');

    const same = validateMoveStock(data, {
      partId: 'clip',
      needId: 'n1',
      sourceGroupKey: a12Source.key,
      targetPlaceId: 'a12',
      qty: 2,
    });
    expect(same.ok).toBe(false);
    expect(same.error).toBeTruthy();

    // Исходные остатки не изменились (6 и 2)
    const stats = getNeedStats(data, 'n1');
    const byPlace = Object.fromEntries(
      stats.placeSummaries.map((p) => [p.placeId, p.qty])
    );
    expect(byPlace['a12']).toBe(6);
    expect(byPlace['b03']).toBe(2);
  });

  it('T06: Из коробки A-12 добавить к пистонам 4 шт. по 90 ₽', () => {
    const data = createInitialGarageData();
    const res = addLot(data, {
      partId: 'clip',
      needId: 'n1',
      qty: 4,
      priceKop: 9000,
      placeId: 'a12',
      condition: 'new',
    });
    expect(res.error).toBeUndefined();

    const clip = getNeedStats(res.data, 'n1');
    const byPlace = Object.fromEntries(
      clip.placeSummaries.map((p) => [p.placeId, p.qty])
    );
    expect(byPlace['a12']).toBe(10);
    expect(byPlace['b03']).toBe(2);
    expect(clip.have).toBe(12);
    expect(clip.deficit).toBe(0);
    expect(clip.spentKop).toBe(101000);

    const bmw = getProjectStats(res.data, 'e30');
    expect(bmw.spentKop).toBe(2451000);
    const toBuy = bmw.needStatsList.filter((n) => n.deficit > 0);
    expect(toBuy).toHaveLength(1);
    expect(toBuy[0].part.id).toBe('seal');
  });

  it('T07: Сразу после T04 выполнить T06 без сброса', () => {
    const data = createInitialGarageData();
    const a12Source = getMovableSources(data, 'clip', 'n1').find(
      (s) => s.placeId === 'a12'
    )!;

    const afterMove = moveStock(data, {
      partId: 'clip',
      needId: 'n1',
      sourceGroupKey: a12Source.key,
      targetPlaceId: 'b03',
      qty: 2,
    }).data;

    const afterBuy = addLot(afterMove, {
      partId: 'clip',
      needId: 'n1',
      qty: 4,
      priceKop: 9000,
      placeId: 'a12',
      condition: 'new',
    }).data;

    const clip = getNeedStats(afterBuy, 'n1');
    const byPlace = Object.fromEntries(
      clip.placeSummaries.map((p) => [p.placeId, p.qty])
    );
    expect(byPlace['a12']).toBe(8);
    expect(byPlace['b03']).toBe(4);
    expect(clip.lotCount).toBe(3);
    expect(clip.spentKop).toBe(101000);

    // Проверка инварианта: сумма остатков каждой партии === купленному количеству
    const clipLots = afterBuy.lots.filter((l) => l.partId === 'clip');
    expect(clipLots).toHaveLength(3);
    for (const lot of clipLots) {
      const sumQty = afterBuy.stock
        .filter((s) => s.lotId === lot.id)
        .reduce((acc, s) => acc + s.qty, 0);
      expect(sumQty).toBe(lot.qty);
    }
  });

  it('T08: Добавить «Молдинг двери» с адресом A-12 без проекта и цены', () => {
    const data = createInitialGarageData();
    const res = createPart(data, {
      name: 'Молдинг двери',
      qty: 1,
      placeId: 'a12',
      projectId: null,
      categoryId: null,
      priceKop: null,
      condition: 'new',
    });
    expect(res.error).toBeUndefined();
    expect(res.partId).toBeTruthy();

    expect(getAllUnassignedParts(res.data)).toHaveLength(2);
    expect(getPlaceDirectContents(res.data, 'a12').distinctPartCount).toBe(3);
    expect(getProjectStats(res.data, 'e30').spentKop).toBe(2415000);
  });

  it('T09: Переключить «Продать», «Излишки», затем проект', () => {
    const data = createInitialGarageData();
    const bmw = getProjectStats(data, 'e30');
    const forSale = getProjectForSaleItems(data, 'e30');
    expect(forSale).toHaveLength(1);
    expect(forSale[0].part.id).toBe('lamp');
    expect(forSale[0].place?.code).toBe('B-03');
    expect(forSale[0].lot.priceKop).toBe(450000);
    expect(forSale[0].stock.askingKop).toBe(550000);
    expect(bmw.surplusCount).toBe(0);

    const delta = getProjectStats(data, 'delta');
    expect(delta.positionsCount).toBe(2);
    expect(delta.toBuyCount).toBe(0);
    expect(delta.completedCount).toBe(2);
  });

  it('T10: Сброс демо возвращает исходные позиции без добавленных строк', () => {
    const data = createInitialGarageData();
    const initialParts = data.parts.length;
    const initialStock = data.stock.length;
    const modified = createPart(data, {
      name: 'Молдинг двери',
      qty: 1,
      placeId: 'a12',
      projectId: null,
      categoryId: null,
      priceKop: null,
      condition: 'new',
    }).data;
    expect(modified.parts).toHaveLength(initialParts + 1);

    const reset = createInitialGarageData();
    expect(reset.parts).toHaveLength(initialParts);
    expect(reset.stock).toHaveLength(initialStock);
  });
});
