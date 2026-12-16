"""Outline glyphs/text from a font to SVG path data. Usage as module."""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib.instancer import instantiateVariableFont

def load(path, wght=None):
    f = TTFont(path)
    if wght is not None and 'fvar' in f:
        f = instantiateVariableFont(f, {"wght": wght})
    return f

def glyph_d(font, gname, x, y, scale):
    gs = font.getGlyphSet()
    pen = SVGPathPen(gs)
    tp = TransformPen(pen, (scale, 0, 0, -scale, x, y))
    gs[gname].draw(tp)
    return pen.getCommands(), gs[gname].width * scale

def text_d(font, text, x, y, size, tracking=0.0, kern=None):
    upm = font['head'].unitsPerEm
    s = size / upm
    cmap = font.getBestCmap()
    parts = []
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        d, adv = glyph_d(font, g, x, y, s)
        parts.append(d)
        x += adv + tracking * size + (kern or {}).get(i, 0) * size
    return " ".join(parts), x

if __name__ == "__main__":
    f = TTFont(sys.argv[1])
    cmap = f.getBestCmap()
    for cp in [0xFEEB, 0xFEEC, 0x06BE, 0x0647]:
        print(hex(cp), cmap.get(cp))
