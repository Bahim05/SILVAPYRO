"""Python twin of src/core/physics/ and src/core/node/ (minus the Random Forest).

Every function mirrors its JavaScript counterpart line by line, with the constants from
tools/config.py. If you change one side, change the other (CLAUDE.md, docs/09).
"""

import math
from collections import deque

from config import (
    BASELINE, DAY_S, DEPTH, EMA_ALPHA, EMBER, FORMULA, MOISTURE, NODE, SENSORS, SOIL,
    STATUS, THRESHOLD_RULE, TIME,
)

OMEGA = 2 * math.pi / DAY_S
PHI = OMEGA * SOIL["surfacePeakHour"] * 3600 - math.pi / 2


# --- clock.js -----------------------------------------------------------------------------
def clock_seconds(t):
    return TIME["startHour"] * 3600 + t


def hour_of_day(t):
    return ((clock_seconds(t) / 3600) % 24 + 24) % 24


# --- physics/air.js -------------------------------------------------------------------------
def _phase(h):
    return math.sin(2 * math.pi * (h - 9) / 24)


def air_temp(h, p):
    return p["TairMean"] + p["TairAmp"] * _phase(h)


def air_rh(h, p):
    return min(100, max(25, p["RHMean"] - p["RHAmp"] * _phase(h)))


# --- physics/soilTemp.js --------------------------------------------------------------------
def daily_soil_temp(z, t, p):
    damp = z / p["D"]
    return p["TsoilMean"] + p["SurfAmp"] * math.exp(-damp) * math.sin(OMEGA * clock_seconds(t) - damp - PHI)


def ember_front(t, e):
    if not e or t < e["start"]:
        return {"active": False, "tau_h": 0, "z": None, "r": None}
    tau_h = (t - e["start"]) / 3600
    v = e["v_cm_per_h"] / 100
    return {
        "active": True,
        "tau_h": tau_h,
        "r": max(0, e["r0"] - v * e["v_h_ratio"] * tau_h),
        "z": max(e["zMin"], e["z0"] - v * e["v_z_ratio"] * tau_h),
    }


def ember_temp_rise(z, front, e):
    if not front["active"]:
        return 0.0
    dist = math.hypot(z - front["z"], front["r"])
    return e["TEmberCore"] * math.exp(-dist / e["L"])


# --- physics/moisture.js --------------------------------------------------------------------
def base_theta(t, p):
    return p["thetaEnd"] + (p["thetaStart"] - p["thetaEnd"]) * math.exp(-t / (p["tauDry_h"] * 3600))


class EmberDryLoss:
    """emberDryLoss(t, p) with cached full steps. Same midpoint grid and the same summation
    order as the JS loop, so results are identical; the cache only avoids re-summing."""

    def __init__(self, p):
        self.e = p.get("ember")
        self.cum = [0.0]

    def _step_loss(self, s, dt):
        e = self.e
        mid = s + dt / 2
        rise = ember_temp_rise(DEPTH["T10"], ember_front(mid, e), e)
        return MOISTURE["emberDryRatePerDegH"] * max(0, rise - MOISTURE["emberDryOffset"]) * (dt / 3600)

    def __call__(self, t):
        e = self.e
        if not e or t <= e["start"]:
            return 0.0
        step = MOISTURE["integrationStep_s"]
        n_full = int((t - e["start"]) // step)
        while len(self.cum) <= n_full:
            k = len(self.cum) - 1
            self.cum.append(self.cum[-1] + self._step_loss(e["start"] + k * step, step))
        loss = self.cum[n_full]
        s = e["start"] + n_full * step
        if s < t:
            loss += self._step_loss(s, t - s)
        return loss


def theta(t, p, dry):
    return max(MOISTURE["thetaMin"], base_theta(t, p) - dry(t))


# --- physics/gas.js -------------------------------------------------------------------------
def gas_factor(tau_h, e):
    delay = e.get("gasDelay_h", 0) or 0
    ramp = e.get("gasRamp_h", 0) or 0
    if tau_h < delay:
        return 0.0
    if ramp <= 0:
        return 1.0
    return min(1.0, (tau_h - delay) / ramp)


def ember_co(front, e):
    if not front["active"]:
        return 0.0
    return (gas_factor(front["tau_h"], e) * e["COEmberMax"]
            * math.exp(-front["z"] / EMBER["coDepthScale"]) * math.exp(-front["r"] / EMBER["coRadiusScale"]))


def pulse_co(t, events):
    total = 0.0
    for ev in events or []:
        sigma = ev["sigma_min"] * 60
        total += ev["A"] * math.exp(-((t - ev["tc"]) ** 2) / (2 * sigma * sigma))
    return total


# --- physics/index.js -----------------------------------------------------------------------
def sample_world(t, p, dry):
    h = hour_of_day(t)
    e = p.get("ember")
    front = ember_front(t, e)
    rise10 = ember_temp_rise(DEPTH["T10"], front, e) if e else 0.0
    rise30 = ember_temp_rise(DEPTH["T30"], front, e) if e else 0.0
    rise_tc = ember_temp_rise(DEPTH["TC"], front, e) if e else 0.0
    co_e = ember_co(front, e) if e else 0.0
    co_p = pulse_co(t, p.get("coEvents"))
    return {
        "Tair": air_temp(h, p),
        "RH": air_rh(h, p),
        "T10": daily_soil_temp(DEPTH["T10"], t, p) + rise10,
        "T30": daily_soil_temp(DEPTH["T30"], t, p) + rise30,
        "Ttc": daily_soil_temp(DEPTH["TC"], t, p) + rise_tc,
        "theta": theta(t, p, dry),
        "CO": p["CObase"] + co_e + co_p,
        "emberActive": front["active"],
        "emberRise30": rise30,
        "coEmber": co_e,
        "coPulse": co_p,
    }


# --- physics/sensors.js ---------------------------------------------------------------------
def quantize(v, res):
    # JS Math.round rounds halves up; Python round() would round halves to even.
    return math.floor(v / res + 0.5) * res


def read_sensor(phys, spec, rng):
    if phys >= spec["max"]:
        return spec["max"], True
    if phys <= spec["min"]:
        return spec["min"], True
    noisy = phys + spec["sigma"] * rng.standard_normal()
    return min(spec["max"], max(spec["min"], quantize(noisy, spec["resolution"]))), False


def read_all(w, rng):
    t10, s10 = read_sensor(w["T10"], SENSORS["ds18b20"], rng)
    t30, s30 = read_sensor(w["T30"], SENSORS["ds18b20"], rng)
    return {
        "T10": t10, "T30": t30, "saturated": s10 or s30,
        "Ttc": read_sensor(w["Ttc"], SENSORS["thermocouple"], rng)[0],
        "Tair": read_sensor(w["Tair"], SENSORS["sht40Temp"], rng)[0],
        "RH": read_sensor(w["RH"], SENSORS["sht40RH"], rng)[0],
        "CO": read_sensor(w["CO"], SENSORS["ze07co"], rng)[0],
        "theta": read_sensor(w["theta"], SENSORS["soilMoisture"], rng)[0],
    }


# --- node/ema.js ----------------------------------------------------------------------------
SIGNALS = ["T10", "T30", "Ttc", "Tair", "RH", "CO", "theta"]


def ema_all(prev, reading):
    if prev is None:
        return {k: reading[k] for k in SIGNALS}
    return {k: EMA_ALPHA * reading[k] + (1 - EMA_ALPHA) * prev[k] for k in SIGNALS}


# --- formulas.js ----------------------------------------------------------------------------
def vpd(T, RH):
    k = FORMULA["tetens"]
    return k["a"] * math.exp(k["b"] * T / (T + k["c"])) * (1 - RH / 100)


def pdi(th, v):
    wet = min(1, max(0, th / MOISTURE["thetaSat"]))
    a = FORMULA["pdiAlpha"]
    return a * (1 - wet) + (1 - a) * min(1, max(0, v) / FORMULA["vpdCrit"])


def fhi(p_bara, pdi_v, dtmax):
    w = FORMULA["weights"]
    return (w["pBara"] * min(1, max(0, p_bara)) + w["pdi"] * min(1, max(0, pdi_v))
            + w["dT"] * min(1, max(0, dtmax / FORMULA["dTCrit"])))


def status_from_fhi(v):
    v = round(v * 1e9) / 1e9
    if v >= STATUS["daruratMin"]:
        return "darurat"
    if v >= STATUS["siagaMin"]:
        return "siaga"
    return "aman"


# --- node/status.js -------------------------------------------------------------------------
RANK = {"aman": 0, "siaga": 1, "darurat": 2}


def next_status(prev, fhi_v):
    status, low = prev
    raw = status_from_fhi(fhi_v)
    if RANK[raw] > RANK[status]:
        return raw, 0
    h = STATUS["hysteresis"]
    if status == "darurat":
        below = fhi_v < h["daruratToSiagaBelow"]
    else:
        below = status == "siaga" and fhi_v < h["siagaToAmanBelow"]
    if not below:
        return status, 0
    low += 1
    if low < h["consecutive"]:
        return status, low
    return ("siaga" if status == "darurat" else "aman"), 0


# --- node/baseline.js -----------------------------------------------------------------------
class Baseline:
    """Same rule as baseline.js. Keeps running sums over a deque instead of re-summing the
    24 h buffer on every sample (same mean, up to float rounding), which keeps the
    generator fast."""

    def __init__(self):
        self.buf = deque()
        self.s10 = 0.0
        self.s30 = 0.0
        self.frozen = False
        self.frozen_value = None
        self.clear_since = None

    def value(self):
        if self.frozen:
            return self.frozen_value
        if not self.buf:
            return None
        n = len(self.buf)
        return (self.s10 / n, self.s30 / n)

    def push(self, t, t10, t30):
        while self.buf and self.buf[0][0] <= t - BASELINE["window_s"]:
            _, a, b = self.buf.popleft()
            self.s10 -= a
            self.s30 -= b
        self.buf.append((t, t10, t30))
        self.s10 += t10
        self.s30 += t30

    def update(self, t, t10, t30, freeze_now):
        if freeze_now:
            if not self.frozen:
                self.frozen_value = self.value()
                self.frozen = True
            self.clear_since = None
            return
        if self.frozen:
            if self.clear_since is None:
                self.clear_since = t
            if t - self.clear_since < BASELINE["releaseHold_s"]:
                return
            self.frozen, self.frozen_value, self.clear_since = False, None, None
        self.push(t, t10, t30)


# --- node/features.js -----------------------------------------------------------------------
def rate_over(history, t, current, key):
    if not history:
        return 0.0
    ref = history[0]
    for e in history:
        if e["t"] <= t - NODE["rateWindow_s"]:
            ref = e
        else:
            break
    dt_min = (t - ref["t"]) / 60
    return (current - ref[key]) / dt_min if dt_min > 0 else 0.0


def trim_history(history, t):
    cutoff = t - 2 * NODE["rateWindow_s"]
    i = 0
    while i < len(history) - 1 and history[i + 1]["t"] <= cutoff:
        i += 1
    return history[i:]


def threshold_alarm(dtmax, co):
    return dtmax >= THRESHOLD_RULE["dTmax"] or co >= THRESHOLD_RULE["co"]
