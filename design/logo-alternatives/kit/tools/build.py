import re, math, pathlib
BASE = pathlib.Path("/home/arya/Projects/Private/Laravel/point-of-sales/design")
KIT  = BASE / "logo-alternatives" / "kit"
SRC  = (BASE / "logo" / "src" / "dikasir-wordmark.svg").read_text()
WM_PATH = re.search(r'transform="translate\(4,104\) scale\(1\.12\)" d="([^"]+)"', SRC).group(1)
WM = dict(x0=8.16, x1=353.6, y0=18.85, y1=105.25); WM["w"]=WM["x1"]-WM["x0"]; WM["h"]=WM["y1"]-WM["y0"]
INDIGO="#4F46E5"; CYAN="#06B6D4"; INK="#111827"; BLACK="#000000"; WHITE="#FFFFFF"

def rr(x,y,w,h,r):
    x,y,w,h,r = (float(v) for v in (x,y,w,h,r))
    return (f"M{x+r:g} {y:g}H{x+w-r:g}A{r:g} {r:g} 0 0 1 {x+w:g} {y+r:g}V{y+h-r:g}"
            f"A{r:g} {r:g} 0 0 1 {x+w-r:g} {y+h:g}H{x+r:g}A{r:g} {r:g} 0 0 1 {x:g} {y+h-r:g}"
            f"V{y+r:g}A{r:g} {r:g} 0 0 1 {x+r:g} {y:g}Z")

SMALL = dict(tile=(24,24,208,208,56), lid=(50,72,156,24,12), handle=(90,148,76,24,12))
STD   = dict(tile=(24,24,208,208,56), lid=(48,76,160,16,8),  handle=(96,152,64,16,8))

def peti(g, fill, lid=None, handle=None):
    """filled tile with knockout lid + optional coloured handle"""
    t,l,h = g["tile"],g["lid"],g["handle"]
    out=[f'<path fill="{fill}" fill-rule="evenodd" d="{rr(*t)}{rr(*l)}{rr(*h)}"/>']
    if handle: out.append(f'<rect x="{h[0]}" y="{h[1]}" width="{h[2]}" height="{h[3]}" rx="{h[4]}" fill="{handle}"/>')
    return "".join(out)

def icon(size=512, bg=INDIGO, fg=WHITE, fg2=None, inner=384):
    s = inner/208.0; off=(size-inner)/2.0
    t=(0,0,size,size,size*0.2246)
    lid=(off+26*s, off+48*s, 156*s, 24*s, 12*s)
    hnd=(off+66*s, off+124*s, 76*s, 24*s, 12*s)
    out=[f'<path fill="{bg}" d="{rr(*t)}"/>']
    out.append(f'<rect x="{lid[0]:.2f}" y="{lid[1]:.2f}" width="{lid[2]:.2f}" height="{lid[3]:.2f}" rx="{lid[4]:.2f}" fill="{fg}"/>')
    out.append(f'<rect x="{hnd[0]:.2f}" y="{hnd[1]:.2f}" width="{hnd[2]:.2f}" height="{hnd[3]:.2f}" rx="{hnd[4]:.2f}" fill="{fg2 or fg}"/>')
    return "".join(out)

def svg(body,w,h,title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {math.ceil(w)} {math.ceil(h)}" role="img" aria-label="{title}">'
            f'<title>{title}</title>{body}</svg>\n')
def wm(tx,ty,s,fill):
    return (f'<g transform="translate({tx:.2f} {ty:.2f}) scale({s:.4f})">'
            f'<path fill="{fill}" transform="translate(4 104) scale(1.12)" d="{WM_PATH}"/></g>')

def horizontal(sym, ink=BLACK, ink_h=176, cap=84, gap=48):
    s1=ink_h/208; sw=208*s1; s2=cap/WM["h"]; ww=WM["w"]*s2
    W=sw+gap+ww
    body=(f'<g transform="translate({-24*s1:.2f} {128-ink_h/2-24*s1:.2f}) scale({s1:.4f})">{sym}</g>'
          f'{wm(sw+gap-s2*WM["x0"],128-s2*(WM["y0"]+WM["y1"])/2,s2,ink)}')
    return svg(body,W,256,"Dikasir")
def stacked(sym, ink=BLACK, ink_h=160, cap=60, gap=26):
    s1=ink_h/208; sw=208*s1; s2=cap/WM["h"]; ww=WM["w"]*s2
    total=ink_h+gap+cap; top=(256-total)/2; W=max(sw,ww)
    body=(f'<g transform="translate({(W-sw)/2-24*s1:.2f} {top-24*s1:.2f}) scale({s1:.4f})">{sym}</g>'
          f'{wm((W-ww)/2-s2*WM["x0"],top+ink_h+gap-s2*WM["y0"],s2,ink)}')
    return svg(body,W,256,"Dikasir")

mono_std   = peti(STD, BLACK)
color_std  = peti(STD, INDIGO, handle=CYAN)
mono_small = peti(SMALL, BLACK)
color_small= peti(SMALL, INDIGO, handle=CYAN)
INKDK = INK
files = {
 "src/dikasir-symbol.svg":            svg(mono_std,256,256,"Dikasir"),
 "src/dikasir-symbol-color.svg":      svg(color_std,256,256,"Dikasir"),
 "src/dikasir-symbol-small.svg":      svg(mono_small,256,256,"Dikasir"),
 "src/dikasir-symbol-small-color.svg":svg(color_small,256,256,"Dikasir"),
 "src/dikasir-lockup-horizontal.svg": horizontal(mono_std),
 "src/dikasir-lockup-horizontal-color.svg": horizontal(color_std, INKDK),
 "src/dikasir-lockup-stacked.svg":    stacked(mono_std),
 "src/dikasir-lockup-stacked-color.svg": stacked(color_std, INKDK),
 "src/dikasir-icon.svg":              svg(icon(512),512,512,"Dikasir"),
 "src/dikasir-icon-black.svg":        svg(icon(512,BLACK,WHITE),512,512,"Dikasir"),
}
for p,b in files.items(): (KIT/p).write_text(b)
(KIT/"src/dikasir-wordmark.svg").write_text(SRC)
for p in sorted(files): print(p, len(files[p]))
