"""Builds data/dataset.csv: synthetic training data for the SILVAPYRO Random Forest.

The physics and the node pipeline are the Python twin of the simulator (tools/sim_physics.py).
Each session is one scenario template from data/scenarios.json with parameters randomised
around the JSON values. Sampling every 3 min with sensor noise, EMA and the 24 h baseline,
whose freeze rule is the simulator's own, with the status computed using P_bara = 0
(no model exists yet when the data is made). DATA IS SYNTHETIC: not field or test-box data.

Usage:  python tools/generate_dataset.py
"""

import copy
import csv
import json
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from config import BASELINE, DATASET, NODE  # noqa: E402
import sim_physics as sp  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FEATURES = ["dT10", "dT30", "rateT10", "rateT30", "T30minusT10", "CO", "rateCO", "theta", "VPD", "PDI"]


def u(rng, lo_hi):
    return float(rng.uniform(lo_hi[0], lo_hi[1]))


def random_pulses(rng, duration):
    cfg = DATASET["pulse"]
    n = int(rng.integers(cfg["count"][0], cfg["count"][1] + 1))
    return [{"tc": u(rng, (3600, duration - 3600)), "A": u(rng, cfg["A"]), "sigma_min": u(rng, cfg["sigma_min"])}
            for _ in range(n)]


def make_session(scen_json, template, rng):
    """Resolve a scenario template and randomise it. Returns (params, duration)."""
    by_id = {s["id"]: s for s in scen_json["scenarios"]}
    sc = by_id[template]
    p = {**copy.deepcopy(scen_json["defaults"]), **copy.deepcopy(sc["params"])}
    if template != "terik" and template != "kering" and rng.random() < DATASET["hotWeatherProb"]:
        p.update({k: by_id["terik"]["params"][k] for k in ("TairMean", "TairAmp", "RHMean", "RHAmp", "SurfAmp")})

    s = DATASET["ampScale"]
    for k in ("TairAmp", "RHAmp", "SurfAmp"):
        p[k] *= u(rng, s)
    for k, d in DATASET["meanShift"].items():
        p[k] += u(rng, (-d, d))
    ts = DATASET["thetaScale"]
    p["thetaStart"] *= u(rng, ts)
    p["thetaEnd"] = min(p["thetaStart"], p["thetaEnd"] * u(rng, ts))
    p["tauDry_h"] *= u(rng, s)

    duration = sc["duration"]
    if template == "nonbara":
        p["coEvents"] = random_pulses(rng, duration)
    elif template in ("normal", "terik", "bara") and rng.random() < DATASET["extraPulseProb"]:
        p["coEvents"] = random_pulses(rng, duration)

    if template == "bara":
        b, e = DATASET["bara"], p["ember"]
        e.update({
            "start": u(rng, b["start_h"]) * 3600, "z0": u(rng, b["z0"]), "r0": u(rng, b["r0"]),
            "v_cm_per_h": u(rng, b["v"]), "v_z_ratio": u(rng, b["v_z_ratio"]), "zMin": u(rng, b["zMin"]),
            "TEmberCore": u(rng, b["TEmberCore"]), "COEmberMax": u(rng, b["COEmberMax"]),
        })
        e["gasDelay_h"] *= u(rng, b["gasScale"])
        e["gasRamp_h"] *= u(rng, b["gasScale"])
    elif template == "bara_dekat":
        b, e = DATASET["bara_dekat"], p["ember"]
        e.update({
            "z0": u(rng, b["z0"]), "r0": u(rng, b["r0"]), "v_cm_per_h": u(rng, b["v"]),
            "TEmberCore": u(rng, b["TEmberCore"]), "COEmberMax": u(rng, b["COEmberMax"]),
        })
    return p, duration


def label_of(w):
    """Synthetic ground truth from physical conditions, never from the features (docs/05)."""
    lab = DATASET["label"]
    if w["emberActive"] and w["emberRise30"] >= lab["emberRise30"]:
        return "bara"
    if w["coPulse"] >= lab["pulseCO"]:
        return "gangguan_non_bara"
    if w["theta"] < lab["theta"]:
        return "kering_rawan"
    return "aman"


def run_session(p, duration, rng):
    """Mirror of createNode + runCycle, sampling every DATASET step, P_bara = 0 for status."""
    dry = sp.EmberDryLoss(p)
    f, baseline, history = None, sp.Baseline(), []
    for t in range(-NODE["warmup_s"], 0, NODE["warmupStep_s"]):
        f = sp.ema_all(f, sp.read_all(sp.sample_world(t, p, dry), rng))
        baseline.push(t, f["T10"], f["T30"])
        history.append({"t": t, "T10": f["T10"], "T30": f["T30"], "CO": f["CO"]})

    status = ("aman", 0)
    rows = []
    for t in range(0, duration + 1, DATASET["step_s"]):
        w = sp.sample_world(t, p, dry)
        f = sp.ema_all(f, sp.read_all(w, rng))
        b10, b30 = baseline.value()
        v = sp.vpd(f["Tair"], f["RH"])
        pd = sp.pdi(f["theta"], v)
        feat = {
            "dT10": f["T10"] - b10,
            "dT30": f["T30"] - b30,
            "rateT10": sp.rate_over(history, t, f["T10"], "T10"),
            "rateT30": sp.rate_over(history, t, f["T30"], "T30"),
            "T30minusT10": f["T30"] - f["T10"],
            "CO": f["CO"],
            "rateCO": sp.rate_over(history, t, f["CO"], "CO"),
            "theta": f["theta"],
            "VPD": v,
            "PDI": pd,
        }
        dtmax = max(feat["dT10"], feat["dT30"])
        status = sp.next_status(status, sp.fhi(0.0, pd, dtmax))
        freeze = status[0] != "aman" or dtmax >= BASELINE["freezeDeltaT"]
        baseline.update(t, f["T10"], f["T30"], freeze)
        history = sp.trim_history(history + [{"t": t, "T10": f["T10"], "T30": f["T30"], "CO": f["CO"]}], t)
        rows.append((t, feat, label_of(w), int(sp.threshold_alarm(dtmax, f["CO"]))))
    return rows


def main():
    with open(os.path.join(ROOT, "data", "scenarios.json"), encoding="utf-8") as fh:
        scen_json = json.load(fh)
    master = np.random.default_rng(DATASET["seed"])
    out_path = os.path.join(ROOT, "data", "dataset.csv")
    started = time.time()
    counts, sid = {}, 0
    with open(out_path, "w", newline="", encoding="utf-8") as fh:
        wr = csv.writer(fh)
        wr.writerow(["session_id", "scenario", "t", *FEATURES, "label", "ember_start", "threshold_alarm"])
        for template, n in DATASET["sessions"].items():
            for _ in range(n):
                rng = np.random.default_rng(master.integers(2**31))
                p, duration = make_session(scen_json, template, rng)
                ember_start = p["ember"]["start"] if p.get("ember") else ""
                for t, feat, label, thr in run_session(p, duration, rng):
                    wr.writerow([sid, template, t, *(f"{feat[k]:.6g}" for k in FEATURES), label, ember_start, thr])
                    counts[label] = counts.get(label, 0) + 1
                sid += 1
            print(f"  {template:<11} {n:>4} sesi  ({time.time() - started:5.1f} s)")
    total = sum(counts.values())
    print(f"dataset.csv: {sid} sesi, {total} baris (DATA SINTETIS)")
    for k in ("aman", "kering_rawan", "gangguan_non_bara", "bara"):
        print(f"  {k:<18} {counts.get(k, 0):>7}  ({100 * counts.get(k, 0) / total:4.1f} %)")


if __name__ == "__main__":
    main()
