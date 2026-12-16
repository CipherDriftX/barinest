import sys, math, re; sys.path.insert(0, sys.argv[1]); out = sys.argv[3]
from outline import load, glyph_d
from fontTools.pens.boundsPen import BoundsPen
F = load(sys.argv[2], 680); cmap = F.getBestCmap(); upm = F['head'].unitsPerEm; gs = F.getGlyphSet()
O, INK = '#c2410c', '#15171a'
ox, oy = 9, 5                     # centre the mark optically on the 256 canvas
t30, t15 = math.tan(math.radians(30)), math.tan(math.radians(15))
def door(dx=0, dy=0, s=1):
    P = [(40, 34-46*t30), (86, 34), (86, 222), (40, 222+46*t15)]
    return "M" + "L".join(f"{(x+ox)*s+dx:.2f} {(y+oy)*s+dy:.2f}" for x,y in P) + "Z"
def frame(dx=0, dy=0, s=1):
    X = lambda x: f"{(x+ox)*s+dx:.2f}"; Y = lambda y: f"{(y+oy)*s+dy:.2f}"
    y0 = 160 - math.sqrt(74**2-32**2)
    return (f"M{X(92)} {Y(y0)}A{74*s:.2f} {74*s:.2f} 0 0 1 {X(198)} {Y(160)}V{Y(222)}H{X(156)}V{Y(160)}"
            f"A{32*s:.2f} {32*s:.2f} 0 0 0 {X(92)} {Y(160)}Z")
def svg(body, w=256, h=256, title="Hamkhooneh"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}"><title>{title}</title>{body}</svg>\n'
def save(n, s): open(f'{out}/{n}.svg','w').write(s)
save('symbol-color', svg(f'<path fill="{O}" d="{door()}"/><path fill="{INK}" d="{frame()}"/>'))
save('symbol-black', svg(f'<path d="{door()} {frame()}"/>'))
save('symbol-white', svg(f'<path fill="#fff" d="{door()} {frame()}"/>'))
# app icon / favicon: ink tile, orange door, white frame; mark at 66% of tile
s = 0.66; d = 128 - 128*s
save('app-icon', svg(f'<rect width="256" height="256" rx="58" fill="{INK}"/><path fill="{O}" d="{door(d,d,s)}"/><path fill="#fff" d="{frame(d,d,s)}"/>'))
# lockup: wordmark x-height = arch top, baseline = frame baseline
bp = BoundsPen(gs); gs[cmap[ord('x')]].draw(bp); xh = bp.bounds[3]
base, archtop = 222+oy, 160-74+oy
bp2 = BoundsPen(gs); gs[cmap[ord('h')]].draw(bp2); asc = bp2.bounds[3]
size = 150 / asc * upm
base = 128 + 150/2 - 4
def word(x, y, size, fill):
    sc = size/upm; parts=[]
    for ch in 'hamkhooneh':
        dd, adv = glyph_d(F, cmap[ord(ch)], x, y, sc); dd = re.sub(r'(\d+\.\d{2})\d+', r'\1', dd); parts.append(dd); x += adv - 0.01*size
    return f'<path fill="{fill}" d="{" ".join(parts)}"/>', x
w, xe = word(256+44, base, size, INK)
W = int(xe + 12)
save('lockup-color', svg(f'<path fill="{O}" d="{door()}"/><path fill="{INK}" d="{frame()}"/>{w}', W))
wb, _ = word(256+44, base, size, '#000')
save('lockup-black', svg(f'<path d="{door()} {frame()}"/>{wb}', W))
ww, _ = word(256+44, base, size, '#fff')
save('lockup-white', svg(f'<path fill="{O}" d="{door()}"/><path fill="#fff" d="{frame()}"/>{ww}', W))
print('wordmark size', round(size,1), 'lockup width', W)
# Wordmark with the open-door h as its first letter, rebuilt on Figtree's own metrics
sc = size/upm
def bounds(ch):
    b = BoundsPen(gs); gs[cmap[ord(ch)]].draw(b); return b.bounds
lx0, _, lx1, A = bounds('l'); S = lx1 - lx0            # stem width, ascender
nx0, _, nx1, T = bounds('n'); Wn = nx1 - nx0           # n width, n top with overshoot
hx0, _, hx1, _ = bounds('h'); hw = gs[cmap[ord('h')]].width
C = Wn - 2*S; R = Wn/2; cy = T - R                     # counter, outer radius, arch centre
Dw, G = 1.1*S, 0.18*S                                  # door width, door-frame gap
J = Dw + G                                             # jamb x
X0, BASE = 24, 200
P = lambda x, y: f"{X0 + (x+hx0)*sc:.2f} {BASE - y*sc:.2f}"
def wdoor():
    return f"M{P(0, A + Dw*t30)}L{P(Dw, A)}L{P(Dw, 0)}L{P(0, -Dw*t15)}Z"
def wframe():
    yi = cy + math.sqrt(R*R - (C/2)**2)
    return (f"M{P(J, yi)}A{R*sc:.2f} {R*sc:.2f} 0 0 1 {P(J+C+S, cy)}L{P(J+C+S, 0)}L{P(J+C, 0)}"
            f"L{P(J+C, cy)}A{C/2*sc:.2f} {C/2*sc:.2f} 0 0 0 {P(J, cy)}Z")
def rest(fill):
    x = X0 + (hx0 + J + C + S)*sc + (hw - hx1)*sc - 0.01*size; parts=[]
    for ch in 'amkhooneh':
        dd, adv = glyph_d(F, cmap[ord(ch)], x, BASE, sc); dd = re.sub(r'(\d+\.\d{2})\d+', r'\1', dd); parts.append(dd); x += adv - 0.01*size
    return f'<path fill="{fill}" d="{" ".join(parts)}"/>', x
r, xe = rest(INK); WW = int(xe + 24)
save('wordmark-color', svg(f'<path fill="{O}" d="{wdoor()}"/><path fill="{INK}" d="{wframe()}"/>{r}', WW))
r, _ = rest('#000'); save('wordmark-black', svg(f'<path d="{wdoor()} {wframe()}"/>{r}', WW))
r, _ = rest('#fff'); save('wordmark-white', svg(f'<path fill="{O}" d="{wdoor()}"/><path fill="#fff" d="{wframe()}"/>{r}', WW))
print('wordmark width', WW, 'stem', round(S*sc,1), 'n top', round(T*sc,1))
