// The plain comparison rule the Random Forest is compared with (docs/04 10, F-08):
// alarm if dTmax >= 2.0 C OR CO >= 15 ppm. Constant, shown in the UI as is.
import { THRESHOLD_RULE } from '../config.js';

export function thresholdAlarm(dTmax, co) {
  return dTmax >= THRESHOLD_RULE.dTmax || co >= THRESHOLD_RULE.co;
}
