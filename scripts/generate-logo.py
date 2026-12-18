# Regenerates docs/bench-mark.svg. Run: python3 scripts/generate-logo.py
# 2:1 isometric grid: one x/y unit = (±2, +1) px, one z unit = 2 px up. All vertices land on whole pixels.
TOP, FRONT, SIDE = '#A7F3D0', '#6EE7B7', '#10B981'
L, D = 13, 6                      # slab length (x) and depth (y), in grid units
boxes = [                         # (x0, y0, z0, dx, dy, dz), drawn back-to-front
    (1, 1, 0, 2, 4, 8),           # left leg
    (3, 2, 2, 7, 2, 1),           # crossbar, spans the gap between legs
    (10, 1, 0, 2, 4, 8),          # right leg
    (0, 0, 8, L, D, 2),           # tabletop slab, drawn last so it caps the legs
]
def iso(x, y, z): return (2 * (x - y), (x + y) - 2 * z)
pts = [iso(x + a, y + b, z + c) for x, y, z, dx, dy, dz in boxes for a in (0, dx) for b in (0, dy) for c in (0, dz)]
minx = min(p[0] for p in pts); maxx = max(p[0] for p in pts)
miny = min(p[1] for p in pts); maxy = max(p[1] for p in pts)
ox = 32 - (minx + maxx) / 2; oy = 32 - (miny + maxy) / 2
ox, oy = int(ox), int(oy)  # snap to whole pixels (37px-tall mark sits 0.5px high, visually centered)
P = lambda x, y, z: (lambda s: f"{s[0] + ox:g} {s[1] + oy:g}")(iso(x, y, z))
def path(fill, *v): return f'<path fill="{fill}" d="M{"L".join(v)}Z"/>'
parts = []
for x, y, z, dx, dy, dz in boxes:
    X, Y, Z = x + dx, y + dy, z + dz
    # Silhouette in the shadow tone first: it becomes the right face and backs every seam, so no hairline gaps.
    parts.append(path(SIDE, P(x, y, Z), P(X, y, Z), P(X, y, z), P(X, Y, z), P(x, Y, z), P(x, Y, Z)))
    parts.append(path(TOP, P(x, y, Z), P(X, y, Z), P(X, Y, Z), P(x, Y, Z)))
    parts.append(path(FRONT, P(x, Y, Z), P(X, Y, Z), P(X, Y, z), P(x, Y, z)))
svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
       '<rect width="64" height="64" rx="14" fill="#121214"/>'
       '<rect x=".5" y=".5" width="63" height="63" rx="13.5" fill="none" stroke="#fff" stroke-opacity=".08"/>'
       + ''.join(parts) + '</svg>')
open(__import__('pathlib').Path(__file__).resolve().parent.parent / 'docs' / 'bench-mark.svg', 'w').write(svg + '\n')
print(f"mark: {maxx - minx}x{maxy - miny}px of 64 ({(maxx - minx) / 64:.0%} x {(maxy - miny) / 64:.0%}), offset {ox},{oy}, {len(svg)} bytes")
