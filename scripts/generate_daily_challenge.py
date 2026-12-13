#!/usr/bin/env python3
"""Generate a varied daily Mirror-Verse stage and validate both realities with game-like physics."""
import datetime as dt
import hashlib
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "daily-challenge.json"
HISTORY = ROOT / "daily-challenge-history.json"
WORLD_W, WORLD_H, GROUND_Y = 1800, 400, 350
PLAYER_W, PLAYER_H = 24, 28
GRAVITY, JUMP_VELOCITY, MAX_SPEED, ACCEL = 2200.0, -680.0, 260.0, 3000.0
DT = 1 / 240
NAMES = [
    "Abyssal Switchback", "False Floor Protocol", "Neon Catacombs",
    "The Shattered Causeway", "Trust Fall Express", "Riftglass Run",
    "Dead Air District", "The Last Safe Platform", "Voltage Graveyard",
    "No-Map Nightmare", "Hollow Skyline", "Afterimage Gauntlet",
    "The Unforgiving Shortcut", "Glassjaw Crossing", "Redline Labyrinth",
    "One More Mistake", "The Drop Was A Lie", "Borrowed Ground"
]
THEMES = ["OBSIDIAN RUINS", "NEON FLOODPLAIN", "RIFT CATHEDRAL", "BROKEN SKYWAY", "VOID INDUSTRIAL"]

def overlap(a, b):
    return a[0] < b[0] + b[2] and a[0] + a[2] > b[0] and a[1] < b[1] + b[3] and a[1] + a[3] > b[1]

def hazard_rect(h, t):
    offset = math.sin(t * h["speed"] + h["phase"]) * h["range"]
    return (h["x"] + (offset if h.get("axis") == "x" else 0),
            h["y"] + (offset if h.get("axis") == "y" else 0), h["w"], h["h"])

def simulate(level):
    """Run the real movement constants against both worlds using one shared jump stream."""
    worlds = [level["p1"], level["p2"]]
    states = [{"x": float(w["spawn"]["x"]), "y": float(w["spawn"]["y"]),
               "vx": 0.0, "vy": 0.0, "ground": True} for w in worlds]
    # The same input is sent to both avatars. Each jump is scheduled early enough
    # to clear the next pit or hazard using the game's 680 px/s jump impulse.
    triggers = sorted(set(
        [gap["x"] - 88 for w in worlds for gap in w.get("gaps", [])] +
        [hazard["x"] - 80 for w in worlds for hazard in w.get("spikes", [])] +
        [hazard["x"] - 100 for w in worlds for hazard in w.get("movingHazards", [])] +
        [gate["x"] - 80 for w in worlds for gate in w.get("laserGates", [])]
    ))
    trigger_index = 0
    t = 0.0
    for _ in range(240 * 18):
        lead_x = min(s["x"] for s in states)
        jump_now = trigger_index < len(triggers) and lead_x >= triggers[trigger_index]
        if jump_now:
            trigger_index += 1
        for state, world in zip(states, worlds):
            state["vx"] = min(MAX_SPEED, state["vx"] + ACCEL * DT)
            if jump_now and state["ground"]:
                state["vy"] = JUMP_VELOCITY
                state["ground"] = False
            state["vy"] = min(1400.0, state["vy"] + GRAVITY * DT)
            old_y = state["y"]
            state["x"] += state["vx"] * DT
            state["y"] += state["vy"] * DT
            state["ground"] = False
            rect = (state["x"], state["y"], PLAYER_W, PLAYER_H)
            # Platform collision mirrors the game's vertical landing resolution.
            for platform in world["platforms"]:
                px, py, pw, ph = platform
                if overlap(rect, (px, py, pw, ph)):
                    if state["vy"] > 0 and old_y + PLAYER_H <= py + 2:
                        state["y"] = py - PLAYER_H
                        state["vy"] = 0.0
                        state["ground"] = True
                        rect = (state["x"], state["y"], PLAYER_W, PLAYER_H)
                    elif state["vy"] < 0 and old_y >= py + ph - 2:
                        state["y"] = py + ph
                        state["vy"] = 0.0
                        rect = (state["x"], state["y"], PLAYER_W, PLAYER_H)
            rect = (state["x"], state["y"], PLAYER_W, PLAYER_H)
            for spike in world["spikes"]:
                if overlap(rect, (spike["x"] + 3, spike["y"] + 4, spike["w"] - 6, spike["h"] - 4)):
                    return False, f"spike collision in reality {worlds.index(world) + 1} at {t:.2f}s"
            for saw in world["movingHazards"]:
                if overlap(rect, hazard_rect(saw, t)):
                    return False, f"moving hazard collision in reality {worlds.index(world) + 1} at {t:.2f}s"
            for gate in world["laserGates"]:
                phase = (t + gate["phase"]) % gate["period"]
                if phase < gate["activeFor"] and overlap(rect, (gate["x"], gate["y"], gate["w"], gate["h"])):
                    return False, f"laser collision in reality {worlds.index(world) + 1} at {t:.2f}s"
            if state["y"] > WORLD_H + 140:
                return False, f"fell into a pit in reality {worlds.index(world) + 1}"
        t += DT
        if all(s["x"] + PLAYER_W >= WORLD_W - 50 for s in states):
            return True, "both realities completed with shared controls and game movement physics"
    return False, "physics simulation timed out"

def build(day, attempt=0):
    rng = random.Random(f"{day.isoformat()}:{attempt}:mirror-verse-v4")
    gap_starts = [500, 900, 1300]
    gap_widths = [rng.randint(52, 62), rng.randint(56, 68), rng.randint(50, 64)]
    gaps = [{"x": x, "w": width} for x, width in zip(gap_starts, gap_widths)]
    stations = [250, 700, 1100, 1600]
    worlds = []
    base_kinds = [rng.choice(["spike", "saw", "laser", "double-spike"]) for _ in stations]
    kind_order = ["spike", "saw", "laser", "double-spike"]
    for world_index in range(2):
        platforms = []
        cursor = 0
        for gap in gaps:
            if gap["x"] > cursor:
                platforms.append([cursor, GROUND_Y, gap["x"] - cursor, 50])
            cursor = gap["x"] + gap["w"]
        platforms.append([cursor, GROUND_Y, WORLD_W - cursor, 50])
        # High catwalks, fractured ceilings and suspended slabs add visual layers
        # without silently changing the tested ground route.
        upper = rng.choice([
            [[330, 145, 190, 16], [820, 105, 220, 16], [1260, 150, 170, 16]],
            [[220, 175, 120, 16], [620, 125, 240, 16], [1080, 95, 180, 16], [1510, 160, 150, 16]],
            [[410, 110, 260, 16], [930, 165, 150, 16], [1350, 115, 250, 16]],
            [[280, 135, 140, 16], [730, 160, 170, 16], [1130, 120, 230, 16], [1580, 145, 120, 16]]
        ])
        platforms.extend(upper)
        spikes, saws, lasers = [], [], []
        for station_index, x in enumerate(stations):
            base_kind = base_kinds[station_index]
            kind = base_kind if world_index == 0 else kind_order[(kind_order.index(base_kind) + 1) % len(kind_order)]
            # The threat type differs between realities, but its station is aligned
            # so one deliberate jump input must protect both avatars.
            if kind in ("spike", "double-spike"):
                width = rng.randint(42, 54) if kind == "spike" else rng.randint(58, 64)
                spikes.append({"x": x + rng.randint(-5, 5), "y": GROUND_Y - 22, "w": width, "h": 22})
            if kind == "saw":
                saws.append({"x": x + rng.randint(-5, 5), "y": GROUND_Y - 28,
                             "w": 30, "h": 26, "axis": "x",
                             "range": rng.randint(12, 20),
                             "speed": round(rng.uniform(1.0, 1.7), 3),
                             "phase": round(rng.uniform(0, 6.28), 3)})
            if kind == "laser":
                lasers.append({"x": x + rng.randint(-5, 5), "y": GROUND_Y - 30,
                               "w": 28, "h": 30,
                               "period": round(rng.uniform(2.2, 3.6), 2),
                               "activeFor": round(rng.uniform(1.1, 1.8), 2),
                               "phase": round(rng.uniform(0, 6.28), 3)})
        worlds.append({
            "spawn": {"x": 40, "y": GROUND_Y - PLAYER_H},
            "platforms": platforms,
            "spikes": spikes,
            "portals": [],
            "bouncePads": [],
            "movingHazards": saws,
            "laserGates": lasers,
            "gaps": gaps,
            "exit": {"x": WORLD_W - 50, "y": GROUND_Y - 60, "w": 34, "h": 60}
        })
    features = [rng.choice(THEMES), "FRACTURED FLOOR ×3", "SUSPENDED CATWALKS"]
    if any(w["spikes"] for w in worlds): features.append("SPIKE TRAPS")
    if any(w["movingHazards"] for w in worlds): features.append("PATROLLING SAWS")
    if any(w["laserGates"] for w in worlds): features.append("PULSE GATES")
    return {
        "id": f"DAILY-v4-{day.isoformat()}",
        "name": rng.choice(NAMES),
        "targetTime": 28,
        "worldW": WORLD_W,
        "worldH": WORLD_H,
        "isDaily": True,
        "dailyDate": day.isoformat(),
        "features": features,
        "p1": worlds[0],
        "p2": worlds[1]
    }

def fingerprint(level):
    playable = {k: v for k, v in level.items() if k not in ("id", "name", "dailyDate", "targetTime")}
    return hashlib.sha256(json.dumps(playable, sort_keys=True, separators=(",", ":")).encode()).hexdigest()

def main():
    day = dt.datetime.now(dt.timezone.utc).date()
    history = json.loads(HISTORY.read_text()) if HISTORY.exists() else []
    if OUTPUT.exists():
        current = json.loads(OUTPUT.read_text())
        if (current.get("date") == day.isoformat()
                and current.get("generatorVersion") == 4
                and current.get("level", {}).get("id") == f"DAILY-v4-{day.isoformat()}"):
            ok, _ = simulate(current["level"])
            if ok:
                print("Daily challenge already generated and validated:", current["level"]["name"])
                return
    recent = {row["hash"] for row in history[-90:]}
    for attempt in range(500):
        level = build(day, attempt)
        ok, reason = simulate(level)
        signature = fingerprint(level)
        if ok and signature not in recent:
            OUTPUT.write_text(json.dumps({
                "date": day.isoformat(),
                "generatorVersion": 4,
                "level": level,
                "validation": {
                    "passed": True,
                    "method": "240 Hz two-reality shared-input physics simulation",
                    "result": reason
                }
            }, indent=2) + "\n", encoding="utf-8")
            history.append({"date": day.isoformat(), "hash": signature,
                            "name": level["name"], "features": level["features"]})
            HISTORY.write_text(json.dumps(history[-365:], indent=2) + "\n", encoding="utf-8")
            print("Generated and validated:", level["id"], level["name"], "|", ", ".join(level["features"]))
            return
    raise RuntimeError("Could not generate a unique beatable daily level after 500 attempts")

if __name__ == "__main__":
    main()
