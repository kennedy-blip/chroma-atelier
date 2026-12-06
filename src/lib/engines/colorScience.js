const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mod = (v, n) => ((v % n) + n) % n;

export function hexToRgb(hex) {
  const clean = String(hex).trim().replace(/^#/, '');
  const expanded = clean.length === 3 ? [...clean].map(x => x + x).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) throw new Error('Expected a 3- or 6-digit hex color');
  return [0, 2, 4].map(i => parseInt(expanded.slice(i, i + 2), 16) / 255);
}
export function rgbToHex(rgb) {
  return '#' + rgb.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}
export function srgbToLinear(v) {
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}
export function linearToSrgb(v) {
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055;
}
export function rgbToXyz(rgb) {
  const [r, g, b] = rgb.map(srgbToLinear);
  return [
    0.4124564*r + 0.3575761*g + 0.1804375*b,
    0.2126729*r + 0.7151522*g + 0.0721750*b,
    0.0193339*r + 0.1191920*g + 0.9503041*b
  ];
}
export function xyzToLab([x, y, z]) {
  const f = t => t > 216/24389 ? Math.cbrt(t) : (24389/27*t + 16)/116;
  const fx=f(x/0.95047), fy=f(y), fz=f(z/1.08883);
  return [116*fy-16, 500*(fx-fy), 200*(fy-fz)];
}
export function rgbToOklab([r0,g0,b0]) {
  const r=srgbToLinear(r0), g=srgbToLinear(g0), b=srgbToLinear(b0);
  const l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b);
  const m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b);
  const s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);
  return [
    0.2104542553*l+0.793617785*m-0.0040720468*s,
    1.9779984951*l-2.428592205*m+0.4505937099*s,
    0.0259040371*l+0.7827717662*m-0.808675766*s
  ];
}
export function oklabToRgb([L,a,b]) {
  const l=(L+0.3963377774*a+0.2158037573*b)**3;
  const m=(L-0.1055613458*a-0.0638541728*b)**3;
  const s=(L-0.0894841775*a-1.291485548*b)**3;
  const rgb=[
    4.0767416621*l-3.3077115913*m+0.2309699292*s,
    -1.2684380046*l+2.6097574011*m-0.3413193965*s,
    -0.0041960863*l-0.7034186147*m+1.707614701*s
  ].map(linearToSrgb);
  return rgb;
}
export function rgbToOklch(rgb) {
  const [L,a,b]=rgbToOklab(rgb);
  return [L, Math.hypot(a,b), mod(Math.atan2(b,a)*180/Math.PI,360)];
}
export function oklchToRgb([L,C,h]) {
  const rad=h*Math.PI/180;
  return oklabToRgb([L,C*Math.cos(rad),C*Math.sin(rad)]);
}
export function oklchToHex(lch) { return rgbToHex(gamutMapOklch(lch)); }
export function gamutMapOklch([L,C,h]) {
  let rgb=oklchToRgb([L,C,h]);
  if (rgb.every(v=>v>=0 && v<=1)) return rgb;
  let lo=0, hi=C;
  for(let i=0;i<16;i++){
    const mid=(lo+hi)/2, test=oklchToRgb([L,mid,h]);
    if(test.every(v=>v>=0 && v<=1)){lo=mid;rgb=test;} else hi=mid;
  }
  return rgb.map(v=>clamp(v));
}
export function rgbToHsl([r,g,b]) {
  const max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min;
  let h=0; const l=(max+min)/2;
  const s=d===0?0:d/(1-Math.abs(2*l-1));
  if(d!==0){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;}
  return [mod(h,360),s,l];
}
export function luminance(rgb) {
  const [r,g,b]=rgb.map(srgbToLinear);
  return 0.2126*r+0.7152*g+0.0722*b;
}
export function contrastRatio(a,b) {
  const x=luminance(hexToRgb(a)), y=luminance(hexToRgb(b));
  return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);
}
export function deltaE76(a,b) {
  const x=xyzToLab(rgbToXyz(hexToRgb(a))), y=xyzToLab(rgbToXyz(hexToRgb(b)));
  return Math.hypot(...x.map((v,i)=>v-y[i]));
}
export function apcaLc(textHex, bgHex) {
  const Yt=luminance(hexToRgb(textHex)), Yb=luminance(hexToRgb(bgHex));
  const normBG=Math.pow(Yb,0.56), normTXT=Math.pow(Yt,0.57);
  const revBG=Math.pow(Yb,0.65), revTXT=Math.pow(Yt,0.62);
  let sapc;
  if(Math.abs(Yb-Yt)<0.0005) return 0;
  if(Yb>Yt) sapc=(normBG-normTXT)*1.14;
  else sapc=(revBG-revTXT)*1.14;
  const offset=Math.abs(sapc)<0.1?0:(sapc>0?sapc-0.027:sapc+0.027);
  return offset*100;
}
export function harmony(h, mode='analogous', spread=30) {
  const offsets={complementary:[0,180],split:[0,150,210],analogous:[-spread,0,spread],triadic:[0,120,240],tetradic:[0,90,180,270],square:[0,90,180,270]};
  return (offsets[mode]||offsets.analogous).map(x=>mod(h+x,360));
}
export function colorFromOklch(L,C,h) { return oklchToHex([clamp(L),Math.max(0,C),h]); }
