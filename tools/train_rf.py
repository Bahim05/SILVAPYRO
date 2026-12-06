"""Trains the SILVAPYRO Random Forest on the SYNTHETIC dataset and exports it for the browser.

Outputs (all in data/):
  rf_model.json      trees in scikit-learn layout (feature -2 = leaf), leaf values as probabilities
  rf_metrics.json    test-set metrics for the RF and for the plain threshold rule
  rf_testcases.json  feature rows with scikit-learn's own probabilities, for the JS parity test

The split is per session (GroupShuffleSplit on session_id), so no session appears in both
train and test (prevents leakage, as stressed in the report). These metrics describe the
model on simulator data only: they are NOT field or test-box results.

Usage:  python tools/train_rf.py   (runs generate_dataset.py first if dataset.csv is missing)
"""

import json
import os
import subprocess
import sys

import numpy as np
import pandas as pd
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import GroupShuffleSplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
FEATURES = ["dT10", "dT30", "rateT10", "rateT30", "T30minusT10", "CO", "rateCO", "theta", "VPD", "PDI"]
CLASSES = ["aman", "kering_rawan", "gangguan_non_bara", "bara"]  # order used by the simulator


def export_forest(model):
    """Trees as plain arrays, leaf values reordered to CLASSES and normalised to probabilities."""
    order = [list(model.classes_).index(c) for c in CLASSES]
    trees = []
    for est in model.estimators_:
        t = est.tree_
        value = t.value[:, 0, :][:, order]
        value = value / value.sum(axis=1, keepdims=True)
        trees.append({
            "feature": t.feature.tolist(),
            "threshold": [round(float(x), 9) for x in t.threshold],
            "left": t.children_left.tolist(),
            "right": t.children_right.tolist(),
            "value": [[round(float(p), 9) for p in row] for row in value],
        })
    return {
        "features": FEATURES,
        "classes": CLASSES,
        "data": "sintetis, dibangkitkan dari model fisika simulator",
        "trees": trees,
    }


def detection_minutes(test, alarm_col):
    """Mean minutes from ember start to the first 'bara' alarm, per test session with an ember."""
    delays, missed = [], 0
    for _, g in test[test["ember_start"].notna()].groupby("session_id"):
        start = g["ember_start"].iloc[0]
        hits = g[(g["t"] >= start) & g[alarm_col]]
        if len(hits):
            delays.append((hits["t"].iloc[0] - start) / 60)
        else:
            missed += 1
    return {
        "rata_rata_menit": round(float(np.mean(delays)), 1) if delays else None,
        "median_menit": round(float(np.median(delays)), 1) if delays else None,
        "sesi_bara": len(delays) + missed,
        "sesi_terlewat": missed,
    }


def binary_metrics(y_true_bara, y_pred_bara):
    tp = int(np.sum(y_true_bara & y_pred_bara))
    fp = int(np.sum(~y_true_bara & y_pred_bara))
    fn = int(np.sum(y_true_bara & ~y_pred_bara))
    neg = int(np.sum(~y_true_bara))
    return {
        "recall_bara": round(tp / (tp + fn), 4) if tp + fn else None,
        "precision_bara": round(tp / (tp + fp), 4) if tp + fp else None,
        "alarm_palsu": round(fp / neg, 4) if neg else None,
    }


def main():
    csv_path = os.path.join(DATA, "dataset.csv")
    if not os.path.exists(csv_path):
        subprocess.run([sys.executable, os.path.join(ROOT, "tools", "generate_dataset.py")], check=True)
    df = pd.read_csv(csv_path)

    split = GroupShuffleSplit(n_splits=1, test_size=0.2, random_state=42)
    train_idx, test_idx = next(split.split(df, groups=df["session_id"]))
    train, test = df.iloc[train_idx], df.iloc[test_idx].copy()

    model = RandomForestClassifier(
        n_estimators=25, max_depth=6, min_samples_leaf=5, class_weight="balanced", random_state=42, n_jobs=-1
    )
    model.fit(train[FEATURES], train["label"])

    test["pred"] = model.predict(test[FEATURES])
    test["rf_bara"] = test["pred"] == "bara"
    test["thr_bara"] = test["threshold_alarm"] == 1
    truth = (test["label"] == "bara").to_numpy()

    cm = confusion_matrix(test["label"], test["pred"], labels=CLASSES)
    importance = sorted(zip(FEATURES, model.feature_importances_), key=lambda kv: -kv[1])
    per_scenario = {}
    for sc, g in test.groupby("scenario"):
        per_scenario[sc] = {
            "sampel": int(len(g)),
            "rf_prediksi_bara": round(float(g["rf_bara"].mean()), 4),
            "threshold_alarm": round(float(g["thr_bara"].mean()), 4),
        }

    metrics = {
        "data": "sintetis, dibangkitkan dari model fisika simulator",
        "bukan_hasil_uji_lapangan": True,
        "catatan": "Diukur pada data sintetis simulator. Bukan akurasi di lapangan.",
        "sklearn_version": sklearn.__version__,
        "split": "GroupShuffleSplit per session_id, 80% train / 20% test, random_state 42",
        "jumlah": {
            "sesi_train": int(train["session_id"].nunique()),
            "sesi_test": int(test["session_id"].nunique()),
            "sampel_train": int(len(train)),
            "sampel_test": int(len(test)),
        },
        "random_forest": {
            **binary_metrics(truth, test["rf_bara"].to_numpy()),
            "waktu_deteksi": detection_minutes(test, "rf_bara"),
            "akurasi_4_kelas": round(float((test["pred"] == test["label"]).mean()), 4),
        },
        "threshold": {
            "aturan": "alarm jika dTmax >= 2.0 C atau CO >= 15 ppm",
            **binary_metrics(truth, test["thr_bara"].to_numpy()),
            "waktu_deteksi": detection_minutes(test, "thr_bara"),
        },
        "confusion_matrix": {"kelas": CLASSES, "baris_label_kolom_prediksi": cm.tolist()},
        "per_skenario_test": per_scenario,
        "feature_importance": [{"fitur": k, "nilai": round(float(v), 4)} for k, v in importance],
    }

    # Parity cases for the JS test: one row per class plus a few random rows from the test set.
    rng = np.random.default_rng(7)
    picks = [test[test["label"] == c].sample(1, random_state=1) for c in CLASSES if (test["label"] == c).any()]
    picks.append(test.iloc[rng.choice(len(test), 4, replace=False)])
    cases_df = pd.concat(picks)
    order = [list(model.classes_).index(c) for c in CLASSES]
    proba = model.predict_proba(cases_df[FEATURES])[:, order]
    cases = [{
        "features": {k: float(row[k]) for k in FEATURES},
        "probs": {c: float(p) for c, p in zip(CLASSES, pr)},
        "cls": CLASSES[int(np.argmax(pr))],
    } for (_, row), pr in zip(cases_df.iterrows(), proba)]

    with open(os.path.join(DATA, "rf_model.json"), "w", encoding="utf-8") as fh:
        json.dump(export_forest(model), fh, separators=(",", ":"))
    with open(os.path.join(DATA, "rf_metrics.json"), "w", encoding="utf-8") as fh:
        json.dump(metrics, fh, indent=2, ensure_ascii=False)
    with open(os.path.join(DATA, "rf_testcases.json"), "w", encoding="utf-8") as fh:
        json.dump({"data": "sintetis", "cases": cases}, fh, indent=2)

    rf, thr = metrics["random_forest"], metrics["threshold"]
    print("Random Forest pada DATA SINTETIS (bukan hasil uji lapangan)")
    print(f"  sesi train/test: {metrics['jumlah']['sesi_train']}/{metrics['jumlah']['sesi_test']}")
    print(f"  {'':<22}{'RF':>10}{'threshold':>12}")
    for key, name in (("recall_bara", "recall bara"), ("precision_bara", "precision bara"), ("alarm_palsu", "alarm palsu")):
        print(f"  {name:<22}{rf[key]:>10}{thr[key]:>12}")
    print(f"  {'deteksi rata-rata (mnt)':<22}{rf['waktu_deteksi']['rata_rata_menit']:>10}"
          f"{thr['waktu_deteksi']['rata_rata_menit']:>12}")
    print(f"  akurasi 4 kelas: {rf['akurasi_4_kelas']}")
    print("  per skenario (fraksi sampel dianggap bara):")
    for sc, v in per_scenario.items():
        print(f"    {sc:<11} RF {v['rf_prediksi_bara']:.3f}   threshold {v['threshold_alarm']:.3f}")
    print("  confusion matrix (baris label, kolom prediksi):", CLASSES)
    for c, row in zip(CLASSES, cm):
        print(f"    {c:<18} {row.tolist()}")
    print("  fitur terpenting:", ", ".join(f"{k} {v:.3f}" for k, v in importance[:4]))


if __name__ == "__main__":
    main()
