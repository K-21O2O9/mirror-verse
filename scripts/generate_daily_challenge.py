#!/usr/bin/env python3
"""Create a fresh Mirror-Verse daily level and verify both realities before publishing."""
import datetime as dt
import hashlib
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'daily-challenge.json'
HISTORY = ROOT / 'daily-challenge-history.json'
WORLD_W, GROUND_Y, WORLD_H = 1800, 350, 400
PW, PH = 24, 28
GRAVITY, JUMP, ACCEL, MAX_SPEED = 2200.0, -680.0, 3000.0, 260.0
NAMES = ['Portal Postcard', 'Rift Runner', 'Sawtooth Skyline', 'Laser Lagoon', 'The Folding Track', 'Quantum Switchyard', 'Neon Detour', 'Twin Gate Tango', 'The Shifting Exit', 'Afterimage Arcade', 'Rift Relay', 'Pulsework Passage', 'Chromatic Shortcut', 'The Unstable Shortcut', 'Orbit Breaker', 'Prism Freightline']

def overlap(a, b):
    return a[0] < b[0] + b[2] and a[0] + a[2] > b[0] and a[1] < b[1] + b[3] and a[1] + a[3] > b[1]

def hazard_x(h, t):
    return h['x'] + (math.sin(t * h['speed'] + h['phase']) * h['range'] if h['axis'] == 'x' else 0)

def validate(level):
    """Simulate the actual shared-right/shared-jump idea against both worlds."""
    worlds = [level['p1'], level['p2']]
    states = []
    for w in worlds:
        states.append({'x': float(w['spawn']['x']), 'y': float(w['spawn']['y']), 'vx': 0.0, 'vy': 0.0,
                       'ground': False, 'portal_cd': 0.0, 'bounce_cd': 0.0, 'dead': False})
    dt_step = 1 / 240
    t = 0.0
    max_steps = 240 * 18
    for _ in range(max_steps):
        # Both worlds receive the same right and jump input. Jump when the first
        # avatar reaches the next authored obstacle; coyote/jump buffering is
        # intentionally not needed by this conservative generated route.
        obstacle_edges = []
        for w in worlds:
            edges = [s['x'] for s in w['spikes']]
            edges += [h['x'] - h['range'] for h in w.get('movingHazards', [])]
            edges += [g['x'] for g in w.get('laserGates', [])]
            obstacle_edges.extend(x for x in edges if x > min(st['x'] for st in states) + 5)
        next_edge = min(obstacle_edges) if obstacle_edges else WORLD_W
        should_jump = any(st['ground'] and st['x'] >= next_edge - 76 for st in states)
        for idx, (st, w) in enumerate(zip(states, worlds)):
            st['vx'] = min(MAX_SPEED, st['vx'] + ACCEL * dt_step)
            if should_jump and st['ground']:
                st['vy'] = JUMP
                st['ground'] = False
            st['vy'] = min(1400.0, st['vy'] + GRAVITY * dt_step)
            st['x'] += st['vx'] * dt_step
            st['y'] += st['vy'] * dt_step
            if st['y'] + PH >= GROUND_Y:
                st['y'] = GROUND_Y - PH
                st['vy'] = 0.0
                st['ground'] = True
            st['bounce_cd'] = max(0.0, st['bounce_cd'] - dt_step)
            rect = (st['x'], st['y'], PW, PH)
            for pad in w.get('bouncePads', []):
                if st['bounce_cd'] <= 0 and st['vy'] >= 0 and overlap(rect, (pad['x'], pad['y'], pad['w'], pad['h'])):
                    st['y'] = pad['y'] - PH
                    st['vy'] = pad['boost']
                    st['ground'] = False
                    st['bounce_cd'] = 0.7
                    rect = (st['x'], st['y'], PW, PH)
                    break
            for s in w['spikes']:
                if overlap(rect, (s['x'] + 3, s['y'] + 4, s['w'] - 6, s['h'] - 4)):
                    return False, f"spike collision in reality {idx + 1} at t={t:.2f}"
            for h in w.get('movingHazards', []):
                hx = hazard_x(h, t)
                if overlap(rect, (hx, h['y'], h['w'], h['h'])):
                    return False, f"moving saw collision in reality {idx + 1} at t={t:.2f}"
            for g in w.get('laserGates', []):
                phase = (t + g['phase']) % g['period']
                if phase < g['activeFor'] and overlap(rect, (g['x'], g['y'], g['w'], g['h'])):
                    return False, f"active laser collision in reality {idx + 1} at t={t:.2f}"
            st['portal_cd'] = max(0.0, st['portal_cd'] - dt_step)
            if st['portal_cd'] <= 0:
                for portal in w.get('portals', []):
                    if overlap(rect, (portal['x'], portal['y'], portal['w'], portal['h'])):
                        st['x'], st['y'], st['vy'] = float(portal['toX']), float(portal['toY']), 0.0
                        st['ground'] = False
                        st['portal_cd'] = 0.55
                        break
            if st['y'] > WORLD_H + 140:
                return False, f"fell out of reality {idx + 1}"
        t += dt_step
        if all(st['x'] >= WORLD_W - 65 for st in states):
            return True, 'both realities reached the exit'
    return False, 'simulation timed out'

def build(day, attempt=0):
    rng = random.Random(f'{day.isoformat()}:{attempt}:mirror-verse-v3')
    portal_x = rng.randint(390, 455)
    portal_to = rng.randint(640, 710)
    # A safe landing runway follows the portal; hazard stations are spaced so a
    # full jump arc can finish before the next shared jump is requested.
    stations = [250, rng.randint(850, 900), rng.randint(1130, 1190), rng.randint(1480, 1540)]
    obstacle_kinds = [rng.choice(['spike', 'saw', 'bounce']), rng.choice(['saw', 'laser', 'spike']), rng.choice(['spike', 'laser', 'bounce']), rng.choice(['saw', 'spike', 'laser'])]
    namesuffix = rng.choice(['', ' // Twin Realities', ' // After Hours', ' // Rift Edition'])
    worlds = []
    for world_index in range(2):
        jitter = lambda: rng.randint(-4, 4) if world_index else 0
        spikes, saws, lasers, pads = [], [], [], []
        for station, kind in zip(stations, obstacle_kinds):
            x = station + jitter()
            if kind == 'bounce':
                pads.append({'x': x, 'y': GROUND_Y - 10, 'w': 48, 'h': 10, 'boost': -820.0})
            elif kind == 'spike':
                width = rng.randint(34, 42)
                spikes.append({'x': x, 'y': GROUND_Y - 22, 'w': width, 'h': 22})
            elif kind == 'saw':
                saws.append({'x': x, 'y': GROUND_Y - 25, 'w': 30, 'h': 25,
                             'axis': 'x', 'range': rng.randint(6, 13),
                             'speed': round(rng.uniform(0.75, 1.35), 3),
                             'phase': round(rng.uniform(0, 6.0), 3),
                             'direction': rng.choice([-1, 1])})
            else:
                lasers.append({'x': x, 'y': GROUND_Y - 28, 'w': 28, 'h': 28,
                               'period': round(rng.uniform(2.8, 4.0), 2),
                               'activeFor': round(rng.uniform(1.0, 1.7), 2),
                               'phase': round(rng.uniform(0, 3.0), 2)})
        portal = {'x': portal_x + jitter(), 'y': GROUND_Y - 62, 'w': 38, 'h': 62,
                  'toX': portal_to + jitter(), 'toY': GROUND_Y - PH,
                  'color': '#a56bff' if world_index == 0 else '#35d8ff'}
        worlds.append({'spawn': {'x': 40, 'y': GROUND_Y - PH},
                       'platforms': [[0, GROUND_Y, WORLD_W, 50]],
                       'spikes': spikes, 'portals': [portal], 'bouncePads': pads,
                       'movingHazards': saws, 'laserGates': lasers,
                       'exit': {'x': WORLD_W - 50, 'y': GROUND_Y - 60, 'w': 34, 'h': 60}})
    feature_names = ['PORTAL TRANSIT']
    if any(w['movingHazards'] for w in worlds): feature_names.append('MOVING SAWS')
    if any(w['laserGates'] for w in worlds): feature_names.append('PULSE LASERS')
    if any(w['spikes'] for w in worlds): feature_names.append('SPIKE FIELDS')
    if any(w['bouncePads'] for w in worlds): feature_names.append('SPRING PADS')
    return {'id': f'DAILY-v3-{day.isoformat()}', 'name': rng.choice(NAMES) + namesuffix,
            'targetTime': 22, 'worldW': WORLD_W, 'worldH': WORLD_H,
            'isDaily': True, 'dailyDate': day.isoformat(), 'features': feature_names,
            'p1': worlds[0], 'p2': worlds[1]}

def fingerprint(level):
    # Ignore date/name metadata: compare the actual playable geometry and mechanics.
    playable = {key: value for key, value in level.items() if key not in ('id', 'name', 'dailyDate', 'targetTime')}
    return hashlib.sha256(json.dumps(playable, sort_keys=True, separators=(',', ':')).encode()).hexdigest()

def main():
    day = dt.datetime.now(dt.timezone.utc).date()
    history = json.loads(HISTORY.read_text()) if HISTORY.exists() else []
    # Idempotent reruns on the same UTC day must not reroll a challenge.
    if OUTPUT.exists():
        current = json.loads(OUTPUT.read_text())
        if current.get('date') == day.isoformat() and current.get('generatorVersion') == 3 and current.get('level') and current['level'].get('id') == f'DAILY-v3-{day.isoformat()}' and all('bouncePads' in current['level'][key] for key in ('p1', 'p2')):
            ok, why = validate(current['level'])
            if ok:
                print('Daily challenge already generated and validated:', current['level']['name'])
                return
    recent = {row['hash'] for row in history[-90:]}
    for attempt in range(300):
        level = build(day, attempt)
        ok, why = validate(level)
        if ok and fingerprint(level) not in recent:
            payload = {'date': day.isoformat(), 'generatorVersion': 3, 'level': level,
                       'validation': {'passed': True, 'method': 'two-world shared-input physics simulation', 'result': why}}
            OUTPUT.write_text(json.dumps(payload, indent=2) + '\n', encoding='utf-8')
            history.append({'date': day.isoformat(), 'hash': fingerprint(level), 'name': level['name'], 'features': level['features']})
            HISTORY.write_text(json.dumps(history[-365:], indent=2) + '\n', encoding='utf-8')
            print('Generated and validated:', level['id'], level['name'], '|', ', '.join(level['features']))
            return
    raise RuntimeError('Could not create a unique beatable level after 300 attempts')

if __name__ == '__main__': main()
