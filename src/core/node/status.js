// FHI -> Aman / Siaga / Darurat with hysteresis, and the matching sleep interval (docs/04 8).
// Going up is immediate. Going down needs FHI below a lower line twice in a row, one level at
// a time, so the status does not flicker around a boundary.
import { STATUS } from '../config.js';
import { statusFromFhi } from '../formulas.js';

const RANK = { aman: 0, siaga: 1, darurat: 2 };

export function createStatus() {
  return { status: 'aman', lowCount: 0 };
}

/** Next status state { status, lowCount } for a new FHI value. */
export function nextStatus(prev, fhiValue) {
  const raw = statusFromFhi(fhiValue);
  if (RANK[raw] > RANK[prev.status]) return { status: raw, lowCount: 0 };

  const h = STATUS.hysteresis;
  const below =
    prev.status === 'darurat'
      ? fhiValue < h.daruratToSiagaBelow
      : prev.status === 'siaga' && fhiValue < h.siagaToAmanBelow;
  if (!below) return { status: prev.status, lowCount: 0 };

  const lowCount = prev.lowCount + 1;
  if (lowCount < h.consecutive) return { status: prev.status, lowCount };
  return { status: prev.status === 'darurat' ? 'siaga' : 'aman', lowCount: 0 };
}

export function sleepInterval(status) {
  return STATUS.sleep_s[status];
}
