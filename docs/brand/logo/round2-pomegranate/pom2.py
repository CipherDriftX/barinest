import math, sys; out = sys.argv[1]
RED = '#a3211f'
# body: ellipse rx 96 ry 88 centred (128,150); crown joins at x 108..148
cx, cy, rx, ry = 128, 152, 96, 86
def ey(x): return cy - ry*math.sqrt(1-((x-cx)/rx)**2)
xl, xr = 106, 150
crown = (f"L{xl} {ey(xl)-10:.1f} Q{xl} 48 {xl-4} 44 Q90 36 78 26 Q100 26 114 36 Q120 26 128 14 Q136 26 142 36 "
         f"Q156 26 178 26 Q166 36 {xr+4} 44 Q{xr} 48 {xr} {ey(xr)-10:.1f}")
def body(): 
    return (f"M{xl} {ey(xl):.1f} {crown} L{xr} {ey(xr):.1f} A{rx} {ry} 0 1 1 {xl} {ey(xl):.1f}Z")
# one aril-shaped highlight: a rounded seed, upper right
seed = "M170 112 Q186 126 180 146 Q166 140 160 124 Q160 114 170 112Z"
def svg(b, bg=None, s=1, t=(0,0)):
    r = f'<rect width="256" height="256" rx="58" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">{r}<g transform="translate({t[0]} {t[1]}) scale({s})">{b}</g></svg>'
V = {'q1': f'<path fill="FILL" d="{body()}"/>', 'q2': f'<path fill="FILL" fill-rule="evenodd" d="{body()} {seed}"/>'}
for k,v in V.items():
    open(f'{out}/{k}.svg','w').write(svg(v.replace('FILL', RED)))
    open(f'{out}/{k}-tile.svg','w').write(svg(v.replace('FILL', '#fff'), RED, .7, (38,34)))
    open(f'{out}/{k}-ink.svg','w').write(svg(v.replace('FILL', RED), '#15171a', .7, (38,34)))
