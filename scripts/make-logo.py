import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import sys, os
D = "/tmp/claude-0/logo/"
def text_path(fontfile, text, size, x, y, anchor="middle", tracking=0):
    """Shaped text -> SVG path d. (x,y) = baseline position; anchor start|middle|end. Returns (d, width)."""
    blob = hb.Blob.from_file_path(fontfile); face = hb.Face(blob); font = hb.Font(face)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font, buf, {"kern": True, "liga": True})
    tt = TTFont(fontfile); gs = tt.getGlyphSet(); order = tt.getGlyphOrder(); upm = tt["head"].unitsPerEm
    s = size / upm; track = tracking * upm
    adv = sum(p.x_advance for p in buf.glyph_positions) + track * (len(buf.glyph_positions) - 1)
    width = adv * s
    x0 = x - (width / 2 if anchor == "middle" else width if anchor == "end" else 0)
    pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    cx = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        tp = TransformPen(pen, (s, 0, 0, -s, x0 + (cx + pos.x_offset) * s, y - pos.y_offset * s))
        gs[order[info.codepoint]].draw(tp)
        cx += pos.x_advance + track
    return pen.getCommands(), width

DEVA, JAK = D + "deva.ttf", D + "jak.ttf"
INK, SAF, SAF2, CREAM = "#16161D", "#EA5A0C", "#F7931E", "#FFF7EF"

def toque(cx, top, w):
    """Chef hat: three puffs + crown + band, scaled to width w, top-left anchored at (cx-w/2, top)."""
    k = w / 200
    def X(v): return cx + (v - 100) * k
    def Y(v): return top + v * k
    r = lambda v: v * k
    hat = (f'<g fill="#FFFFFF">'
           f'<circle cx="{X(48):.1f}" cy="{Y(70):.1f}" r="{r(44):.1f}"/>'
           f'<circle cx="{X(100):.1f}" cy="{Y(48):.1f}" r="{r(50):.1f}"/>'
           f'<circle cx="{X(152):.1f}" cy="{Y(70):.1f}" r="{r(44):.1f}"/>'
           f'<path d="M{X(30):.1f} {Y(80):.1f} H{X(170):.1f} L{X(160):.1f} {Y(150):.1f} H{X(40):.1f} Z"/></g>'
           f'<rect x="{X(38):.1f}" y="{Y(152):.1f}" width="{r(124):.1f}" height="{r(34):.1f}" rx="{r(10):.1f}" fill="{SAF}"/>'
           f'<path d="M{X(72):.1f} {Y(110):.1f} V{Y(140):.1f} M{X(100):.1f} {Y(100):.1f} V{Y(140):.1f} M{X(128):.1f} {Y(110):.1f} V{Y(140):.1f}" stroke="{INK}" stroke-opacity=".10" stroke-width="{r(8):.1f}" stroke-linecap="round" fill="none"/>')
    return hat

def mark(size=512, bg=True):
    c = size / 2
    shri, _ = text_path(DEVA, "श्री", size * .33, c + size * .012, size * .815)
    g = f'<defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{SAF2}"/><stop offset="1" stop-color="{SAF}"/></linearGradient></defs>'
    body = ""
    if bg:
        body += f'<circle cx="{c}" cy="{c}" r="{c}" fill="{INK}"/><circle cx="{c}" cy="{c}" r="{c*.9:.1f}" fill="none" stroke="url(#sg)" stroke-width="{size*.022:.1f}"/>'
    body += toque(c, size * .135, size * .36)
    body += f'<path d="{shri}" fill="url(#sg)"/>'
    return g + body

def svg(w, h, inner, title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{title}"><title>{title}</title>{inner}</svg>\n'

T = "Shri Karni Chef Academy"
open(D + "out/logo-mark.svg", "w").write(svg(512, 512, mark(512), T))
# square app icon (rounded square bg so it survives maskable cropping)
icon_inner = f'<rect width="512" height="512" rx="112" fill="{INK}"/>' + f'<g transform="translate(46 46) scale(.82)">{mark(512)}</g>'
open(D + "out/icon.svg", "w").write(svg(512, 512, icon_inner, T))

def lockup(dark=False):
    h = 200; m = mark(h)
    ink = "#FFFFFF" if dark else INK
    name, w1 = text_path(JAK, "Shri Karni", 86, 230, 112, "start", tracking=-0.01)
    sub, w2 = text_path(JAK, "CHEF ACADEMY", 38, 233, 165, "start", tracking=0.16)
    W = int(230 + max(w1, w2) + 20)
    inner = m + f'<path d="{name}" fill="{ink}"/><path d="{sub}" fill="{SAF}"/>'
    return svg(W, h, inner, T)
open(D + "out/logo.svg", "w").write(lockup())
open(D + "out/logo-white.svg", "w").write(lockup(True))
for f in sorted(os.listdir(D + "out")): print(f, os.path.getsize(D + "out/" + f))
