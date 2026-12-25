import type { TrackerKind } from '../core/schema';
import { checkKind } from './check';
import { dateKind } from './date';
import { durationKind } from './duration';
import { listKind } from './list';
import { moneyKind } from './money';
import { numberKind } from './number';
import { progressKind } from './progress';
import { scaleKind } from './scale';
import { setsKind } from './sets';
import type { KindModule } from './types';

const kindMap = new Map<TrackerKind, KindModule>([
  ['check', checkKind],
  ['number', numberKind],
  ['scale', scaleKind],
  ['duration', durationKind],
  ['money', moneyKind],
  ['progress', progressKind],
  ['sets', setsKind],
  ['date', dateKind],
  ['list', listKind],
]);

export function getKindModule(kind: TrackerKind): KindModule | undefined {
  return kindMap.get(kind);
}

export function isKindSupported(kind: TrackerKind): boolean {
  return kindMap.has(kind);
}

export const ALL_KIND_MODULES: KindModule[] = Array.from(kindMap.values());
