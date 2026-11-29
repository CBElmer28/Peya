import { businessError } from './business-error';

type RangeFilters = { from?: string; to?: string; minAmount?: number | null; maxAmount?: number | null };

/** Rechaza filtros de fecha o monto invertidos (desde > hasta, minimo > maximo). */
export function assertValidRanges(q: RangeFilters): void {
  if (q.from && q.to && q.from > q.to) {
    throw businessError(400, 'INVALID_DATE_RANGE', 'La fecha inicial no puede ser mayor que la final.');
  }
  if (q.minAmount != null && q.maxAmount != null && q.minAmount > q.maxAmount) {
    throw businessError(400, 'INVALID_AMOUNT_RANGE', 'El monto mínimo no puede ser mayor que el máximo.');
  }
}
