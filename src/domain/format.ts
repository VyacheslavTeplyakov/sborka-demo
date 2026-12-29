import type { Condition, Place, Project } from './types';

export function formatNumber(n: number): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

export function formatRub(kop: number | null | undefined): string {
  if (kop === null || kop === undefined) return '—';
  const sign = kop < 0 ? '−' : '';
  const abs = Math.abs(kop);
  const rub = Math.floor(abs / 100);
  const rem = abs % 100;
  if (rem === 0) {
    return `${sign}${formatNumber(rub)}\u00A0₽`;
  }
  return `${sign}${formatNumber(rub)},${rem.toString().padStart(2, '0')}\u00A0₽`;
}

export function plural(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
}

export function formatPositions(count: number): string {
  return `${count} ${plural(count, 'позиция', 'позиции', 'позиций')}`;
}

export function formatChildPlaces(children: Place[]): string {
  const count = children.length;
  if (count === 0) return 'Пусто';
  const allRacks = children.every((c) =>
    c.name.toLowerCase().startsWith('стеллаж')
  );
  if (allRacks) {
    return `${count} ${plural(count, 'стеллаж', 'стеллажа', 'стеллажей')}`;
  }
  const allBoxes = children.every((c) =>
    c.name.toLowerCase().startsWith('коробк')
  );
  if (allBoxes) {
    return `${count} ${plural(count, 'коробка', 'коробки', 'коробок')}`;
  }
  return `${count} ${plural(count, 'место', 'места', 'мест')}`;
}

export function conditionLabel(condition: Condition): string {
  switch (condition) {
    case 'new':
      return 'Новый';
    case 'used':
      return 'Б/у';
    case 'unchecked':
      return 'Не проверено';
    case 'restored':
      return 'Восстановлено';
    case 'repair':
      return 'Требует ремонта';
    case 'damaged':
      return 'Повреждено';
    default:
      return condition ? `Состояние: ${condition}` : 'Неизвестно';
  }
}

export function shortProjectName(project: Project): string {
  if (project.id === 'w124') return 'W124 500E';
  if (project.id === 'e30') return 'BMW E30';
  if (project.id === 'delta') return 'Lancia Delta';
  const words = project.name.trim().split(/\s+/);
  return words.slice(0, 2).join(' ');
}

export function chipProjectName(project: Project): string {
  if (project.id === 'w124') return 'W124 500E';
  if (project.id === 'e30') return 'BMW E30';
  if (project.id === 'delta') return 'Lancia';
  return project.name.trim().split(/\s+/)[0] ?? project.name;
}

export function parseRubToKop(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}
