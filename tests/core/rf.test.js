// The browser forest must give the same probabilities as scikit-learn (docs/05).
import { describe, it, expect } from 'vitest';
import model from '../../data/rf_model.json';
import testcases from '../../data/rf_testcases.json';
import { predict } from '../../src/core/node/rf.js';
import { FEATURES } from '../../src/core/node/features.js';

describe('rf.js matches scikit-learn', () => {
  it('model uses the documented features and class order', () => {
    expect(model.features).toEqual(FEATURES);
    expect(model.classes).toEqual(['aman', 'kering_rawan', 'gangguan_non_bara', 'bara']);
    expect(model.trees).toHaveLength(25);
  });

  it.each(testcases.cases.map((c, i) => [i, c]))('case %i', (_i, c) => {
    const out = predict(model, c.features);
    for (const k of model.classes) expect(out.probs[k]).toBeCloseTo(c.probs[k], 6);
    expect(out.cls).toBe(c.cls);
  });
});
