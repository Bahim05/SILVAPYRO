// Evaluates the exported Random Forest (data/rf_model.json, produced by tools/train_rf.py).
// Each tree follows scikit-learn's layout: feature[i] = -2 marks a leaf, value[i] holds the
// leaf's class probabilities. The forest probability is the mean over trees.

const LEAF = -2;

/**
 * @param {object} model rf_model.json contents
 * @param {object} features keyed by name, see core/node/features.js
 * @returns {{ probs: Record<string, number>, cls: string }}
 */
export function predict(model, features) {
  // scikit-learn compares float32 inputs against the thresholds; fround reproduces that,
  // so a value sitting exactly on a split goes the same way as in Python.
  const x = model.features.map((name) => Math.fround(features[name]));
  const k = model.classes.length;
  const sum = new Array(k).fill(0);

  for (const tree of model.trees) {
    let i = 0;
    while (tree.feature[i] !== LEAF) {
      i = x[tree.feature[i]] <= tree.threshold[i] ? tree.left[i] : tree.right[i];
    }
    const v = tree.value[i];
    for (let c = 0; c < k; c++) sum[c] += v[c];
  }

  const probs = {};
  let cls = model.classes[0];
  let best = -1;
  model.classes.forEach((name, c) => {
    probs[name] = sum[c] / model.trees.length;
    if (probs[name] > best) {
      best = probs[name];
      cls = name;
    }
  });
  return { probs, cls };
}
