import type { GarageData, Route } from './types';
import { getCategoryById, getPlaceById, getProjectById } from './selectors';

export function getRouteBackLabel(
  previousRoute: Route | null,
  data: GarageData,
  fallback = 'Назад'
): string {
  if (!previousRoute) return fallback;
  switch (previousRoute.kind) {
    case 'garage':
      return 'Гараж';
    case 'unassigned':
      return 'Без проекта';
    case 'project':
      return getProjectById(data, previousRoute.projectId)?.name ?? 'Проект';
    case 'category':
      return (
        getCategoryById(data, previousRoute.categoryId)?.name ?? 'Каталог'
      );
    case 'search':
      return 'Поиск';
    case 'storage':
      return 'Хранение';
    case 'place':
      if (previousRoute.placeId === 'unplaced') return 'Без адреса';
      return getPlaceById(data, previousRoute.placeId)?.name ?? 'Хранение';
    case 'lists':
      return 'Списки';
    case 'backup':
      return 'Копия гаража';
    default:
      return fallback;
  }
}
