#!/usr/bin/env python3
"""Measure the STYLE of real street networks (statistics only) from the baked real Bridgeport data (tools/geo/real_bridgeport.json,
(c) OpenStreetMap contributors, ODbL). The numbers (junction degree mix, edge length, bend angles, road class shares, dead-end share)
are what the invented-world generator (tools/world/world_gen.js) is calibrated against. No geometry is copied: only these summary numbers are used.
usage: python3 tools/world/measure_style.py  ->  writes tools/world/style_stats.json"""
import json, math, os, collections
here = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(here, '..', 'geo', 'real_bridgeport.json')))
raw = d['nodes']
N = [(raw[i], raw[i + 1]) for i in range(0, len(raw), 2)]
E = [(e[0], e[1], e[2]) for e in d['edges']]
adj = collections.defaultdict(list)
for a, b, c in E:
    adj[a].append((b, c)); adj[b].append((a, c))
deg = collections.Counter(len(v) for v in adj.values())
tot = sum(deg.values())
L = [math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]) for a, b, c in E]
L.sort()
cls = collections.Counter(c for a, b, c in E)
# bends at degree-2 nodes (how curvy the streets are)
bend = []
for n, v in adj.items():
    if len(v) == 2:
        (a, _), (b, _) = v
        v1 = (N[a][0] - N[n][0], N[a][1] - N[n][1]); v2 = (N[b][0] - N[n][0], N[b][1] - N[n][1])
        l1 = math.hypot(*v1); l2 = math.hypot(*v2)
        if l1 > 0 and l2 > 0:
            c = max(-1, min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / (l1 * l2)))
            bend.append(180 - math.degrees(math.acos(c)))
bend.sort()
# edge direction histogram (mod 180, 15 degree bins): how grid-like is it
hist = [0] * 12
for a, b, c in E:
    ang = math.degrees(math.atan2(N[b][1] - N[a][1], N[b][0] - N[a][0])) % 180
    hist[int(ang // 15) % 12] += 1
# junction spacing: nearest junction (degree >= 3) distance
J = [n for n, v in adj.items() if len(v) >= 3]
out = {
    'source': 'tools/geo/real_bridgeport.json (statistics only)',
    'nodes': len(adj), 'edges': len(E),
    'degree_share': {str(k): round(v / tot, 3) for k, v in sorted(deg.items())},
    'edge_len_m': {'p10': round(L[len(L) // 10]), 'median': round(L[len(L) // 2]), 'p90': round(L[len(L) * 9 // 10]), 'mean': round(sum(L) / len(L))},
    'class_share': {str(k): round(v / len(E), 3) for k, v in sorted(cls.items())},
    'bend_deg_at_degree2': {'median': round(bend[len(bend) // 2], 1), 'p90': round(bend[len(bend) * 9 // 10], 1)},
    'direction_hist_15deg': [round(h / len(E), 3) for h in hist],
    'junction_share': round(len(J) / len(adj), 3),
    'edges_per_node': round(len(E) / len(adj), 3),
}
json.dump(out, open(os.path.join(here, 'style_stats.json'), 'w'), indent=1)
print(json.dumps(out, indent=1))
