"""Reference color conversions mirrored by src/lib/engines/colorScience.js."""
import math

def clamp(v, lo=0.0, hi=1.0): return min(hi, max(lo, v))
def srgb_to_linear(v): return v/12.92 if v <= 0.04045 else ((v+0.055)/1.055)**2.4
def linear_to_srgb(v): return 12.92*v if v <= 0.0031308 else 1.055*max(0.0,v)**(1/2.4)-0.055
def hex_to_rgb(value):
    s=value.strip().lstrip('#')
    if len(s)==3: s=''.join(c*2 for c in s)
    if len(s)!=6: raise ValueError('Expected a 3- or 6-digit hex color')
    return [int(s[i:i+2],16)/255 for i in (0,2,4)]
def rgb_to_hex(rgb): return '#'+''.join(f'{round(clamp(v)*255):02X}' for v in rgb)
def rgb_to_xyz(rgb):
    r,g,b=map(srgb_to_linear,rgb)
    return [0.4124564*r+0.3575761*g+0.1804375*b,0.2126729*r+0.7151522*g+0.0721750*b,0.0193339*r+0.1191920*g+0.9503041*b]
def xyz_to_lab(xyz):
    def f(t): return t**(1/3) if t>216/24389 else (24389/27*t+16)/116
    x,y,z=xyz; fx,fy,fz=f(x/0.95047),f(y),f(z/1.08883)
    return [116*fy-16,500*(fx-fy),200*(fy-fz)]
def rgb_to_oklab(rgb):
    r,g,b=map(srgb_to_linear,rgb)
    l=(0.4122214708*r+0.5363325363*g+0.0514459929*b)**(1/3)
    m=(0.2119034982*r+0.6806995451*g+0.1073969566*b)**(1/3)
    s=(0.0883024619*r+0.2817188376*g+0.6299787005*b)**(1/3)
    return [0.2104542553*l+0.793617785*m-0.0040720468*s,1.9779984951*l-2.428592205*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.808675766*s]
def oklab_to_rgb(lab):
    L,a,b=lab; l=(L+0.3963377774*a+0.2158037573*b)**3; m=(L-0.1055613458*a-0.0638541728*b)**3; s=(L-0.0894841775*a-1.291485548*b)**3
    return [linear_to_srgb(4.0767416621*l-3.3077115913*m+0.2309699292*s),linear_to_srgb(-1.2684380046*l+2.6097574011*m-0.3413193965*s),linear_to_srgb(-0.0041960863*l-0.7034186147*m+1.707614701*s)]
def rgb_to_oklch(rgb):
    L,a,b=rgb_to_oklab(rgb); return [L,math.hypot(a,b),math.degrees(math.atan2(b,a))%360]
def oklch_to_rgb(lch):
    L,C,h=lch; h=math.radians(h); return oklab_to_rgb([L,C*math.cos(h),C*math.sin(h)])
def gamut_map_oklch(lch):
    L,C,h=lch; rgb=oklch_to_rgb(lch)
    if all(0<=v<=1 for v in rgb): return rgb
    lo,hi=0.0,C
    for _ in range(16):
        mid=(lo+hi)/2; test=oklch_to_rgb([L,mid,h])
        if all(0<=v<=1 for v in test): lo,rgb=mid,test
        else: hi=mid
    return [clamp(v) for v in rgb]
def contrast_ratio(a,b):
    def lum(c):
        r,g,bl=map(srgb_to_linear,hex_to_rgb(c)); return .2126*r+.7152*g+.0722*bl
    x,y=lum(a),lum(b); return (max(x,y)+.05)/(min(x,y)+.05)
def apca_lc(text,bg):
    def lum(c):
        r,g,b=map(srgb_to_linear,hex_to_rgb(c)); return .2126*r+.7152*g+.0722*b
    yt,yb=lum(text),lum(bg)
    if abs(yb-yt)<.0005: return 0.0
    sapc=((yb**.56-yt**.57) if yb>yt else (yb**.65-yt**.62))*1.14
    return (sapc-(.027 if sapc>0 else -.027) if abs(sapc)>=.1 else 0)*100
