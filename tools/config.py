"""Copy of the constants in src/core/config.js. Keep both files identical.

Changing a value here or there means: change the other file too, then retrain the
Random Forest (python tools/train_rf.py). Scenario numbers live in data/scenarios.json.
"""

TIME = {"startHour": 6}
DAY_S = 86400

DEPTH = {"T10": 0.10, "T30": 0.30, "TC": 0.40}

SOIL = {"surfacePeakHour": 13}

EMBER = {"coDepthScale": 0.25, "coRadiusScale": 0.6}

MOISTURE = {
    "thetaSat": 0.85,  # ASUMSI
    "emberDryRatePerDegH": 0.0005,
    "emberDryOffset": 5,
    "thetaMin": 0.05,
    "integrationStep_s": 600,
    "waterTable": {"thetaWet": 0.75, "depthWet": 0.05, "thetaDry": 0.25, "depthDry": 0.8},
}

SENSORS = {
    "ds18b20": {"sigma": 0.10, "resolution": 0.0625, "min": -55, "max": 125},
    "thermocouple": {"sigma": 0.25, "resolution": 0.25, "min": -200, "max": 1350},
    "sht40Temp": {"sigma": 0.05, "resolution": 0.01, "min": -40, "max": 125},
    "sht40RH": {"sigma": 0.5, "resolution": 0.01, "min": 0, "max": 100},
    "ze07co": {"sigma": 0.3, "resolution": 0.1, "min": 0, "max": 500, "tau_s": 30},
    "soilMoisture": {"sigma": 0.01, "resolution": 0.001, "min": 0, "max": 1},
}

EMA_ALPHA = 0.3  # ASUMSI

FORMULA = {
    "tetens": {"a": 0.6108, "b": 17.27, "c": 237.3},
    "pdiAlpha": 0.6,
    "vpdCrit": 2.0,  # ASUMSI
    "weights": {"pBara": 0.5, "pdi": 0.25, "dT": 0.25},
    "dTCrit": 8,  # ASUMSI
}

STATUS = {
    "siagaMin": 0.3,
    "daruratMin": 0.6,
    "sleep_s": {"aman": 900, "siaga": 180, "darurat": 30},
    "hysteresis": {"daruratToSiagaBelow": 0.55, "siagaToAmanBelow": 0.25, "consecutive": 2},
}

BASELINE = {"window_s": 86400, "freezeDeltaT": 1.5, "releaseHold_s": 3600}

NODE = {
    "id": "N-01",
    "stabilize_s": 20,  # ASUMSI
    "rateWindow_s": 900,  # ASUMSI, rates over a fixed 15 min look-back
    "warmup_s": 86400,
    "warmupStep_s": 900,
}

POWER = {
    "tActive_s": 30,
    "iActive_mA": 120,
    "iSleep_mA": 1,
    "cellCapacity_mAh": 3000,
    "cells": 2,
    "depthOfDischarge": 0.8,
    "solarStartHour": 7,
    "solarEndHour": 17,
    "solarCharge_mA": 300,
    "initialSoc": 0.8,
    "vEmpty": 3.3,
    "vFull": 4.2,
    "integrateStep_s": 600,
}

# Browser-only network sketch (docs/04 9); mirrored for completeness, unused by the tools.
NETWORK = {
    "range_km": 1.5,
    "maxHops": 2,
    "nodes": [
        {"id": "N-01", "pos": [-0.9, 0.2]},
        {"id": "N-02", "pos": [-2.0, 0.55]},
        {"id": "N-03", "pos": [1.0, -0.1]},
        {"id": "N-04", "pos": [2.1, 0.35]},
        {"id": "N-05", "pos": [2.3, -0.6]},
    ],
    "packetBytes": {"full": 24, "heartbeat": 12},
    "n02EmberDelay_s": 10800,
    "seedStep": 101,
    "keepPackets": 40,
    "keepFeed": 30,
}

THRESHOLD_RULE = {"dTmax": 2.0, "co": 15}

# Display-only (browser picture); mirrored for completeness, unused by the tools.
VIEW = {"coSmokeFull_ppm": 40, "emberFadeIn_h": 1, "emberGrowth_h": 12, "flowStep_ms": 160, "uiRefresh_ms": 100, "chartMinWindow_h": 6, "packetHop_ms": 650, "tourStep_ms": 4000}

DEFAULT_SEED = 20261205


# ---------------------------------------------------------------------------
# Dataset generation only (tools/generate_dataset.py). Not used by the browser.
# Each session = one scenario template with parameters randomised around the JSON values.
# ---------------------------------------------------------------------------
DATASET = {
    "seed": 42,
    "step_s": 180,  # sample every 3 min (denser than an Aman node, docs/05)
    "sessions": {"normal": 60, "terik": 70, "kering": 50, "nonbara": 80, "bara": 110, "bara_dekat": 50},
    "ampScale": (0.8, 1.2),  # +-20 % around JSON amplitudes
    "meanShift": {"TairMean": 1.5, "RHMean": 6.0, "TsoilMean": 1.5},
    "hotWeatherProb": 0.35,  # non-terik session borrows terik weather (bara or smoke on a hot day)
    "extraPulseProb": 0.25,  # normal/terik/bara session also gets passing smoke
    "thetaScale": (0.85, 1.15),
    "pulse": {"count": (3, 6), "A": (15, 60), "sigma_min": (3, 10)},
    "bara": {
        "start_h": (3, 10), "z0": (0.50, 0.70), "r0": (0.35, 0.65), "v": (1.0, 5.0),
        "v_z_ratio": (0.6, 1.0), "zMin": (0.40, 0.48), "TEmberCore": (550, 650),
        "COEmberMax": (100, 180), "gasScale": (0.75, 1.25),
    },
    "bara_dekat": {
        "z0": (0.38, 0.46), "r0": (0.06, 0.18), "v": (2.0, 4.0),
        "TEmberCore": (600, 700), "COEmberMax": (140, 200),
    },
    "label": {"emberRise30": 1.0, "pulseCO": 5.0, "theta": 0.40},
}
