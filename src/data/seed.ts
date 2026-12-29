import rawSeed from '../seed.json';
import type { GarageData } from '../domain/types';

export const INITIAL_RECENT_SEARCHES = [
  'A-12',
  'Задний фонарь',
  'Уплотнитель',
];

export const INITIAL_RECENT_PLACE_IDS = ['a12', 'b03', 'c01'];

export function createInitialGarageData(): GarageData {
  return structuredClone(rawSeed) as GarageData;
}
