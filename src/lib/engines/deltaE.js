import { hexToRgb, rgbToXyz, xyzToLab } from './colorScience.js';

const rad = d => d * Math.PI / 180;
const deg = r => r * 180 / Math.PI;
export function deltaE2000(hex1, hex2) {
  const [L1,a1,b1]=xyzToLab(rgbToXyz(hexToRgb(hex1)));
  const [L2,a2,b2]=xyzToLab(rgbToXyz(hexToRgb(hex2)));
  const C1=Math.hypot(a1,b1), C2=Math.hypot(a2,b2), Cbar=(C1+C2)/2;
  const G=0.5*(1-Math.sqrt(Cbar**7/(Cbar**7+25**7)));
  const ap1=(1+G)*a1, ap2=(1+G)*a2;
  const cp1=Math.hypot(ap1,b1), cp2=Math.hypot(ap2,b2);
  const hp=(a,b)=>{if(a===0&&b===0)return 0;const h=deg(Math.atan2(b,a));return (h+360)%360;};
  const h1=hp(ap1,b1), h2=hp(ap2,b2);
  const dL=L2-L1, dC=cp2-cp1;
  let dh=0;
  if(cp1*cp2!==0){if(Math.abs(h2-h1)<=180)dh=h2-h1;else if(h2<=h1)dh=h2-h1+360;else dh=h2-h1-360;}
  const dH=2*Math.sqrt(cp1*cp2)*Math.sin(rad(dh/2));
  const Lbar=(L1+L2)/2, CbarP=(cp1+cp2)/2;
  let hbar=h1+h2;
  if(cp1*cp2===0)hbar=h1+h2;
  else if(Math.abs(h1-h2)<=180)hbar=(h1+h2)/2;
  else if(h1+h2<360)hbar=(h1+h2+360)/2;
  else hbar=(h1+h2-360)/2;
  const T=1-0.17*Math.cos(rad(hbar-30))+0.24*Math.cos(rad(2*hbar))+0.32*Math.cos(rad(3*hbar+6))-0.20*Math.cos(rad(4*hbar-63));
  const dTheta=30*Math.exp(-(((hbar-275)/25)**2));
  const Rc=2*Math.sqrt(CbarP**7/(CbarP**7+25**7));
  const Sl=1+0.015*((Lbar-50)**2)/Math.sqrt(20+(Lbar-50)**2);
  const Sc=1+0.045*CbarP, Sh=1+0.015*CbarP*T;
  const Rt=-Math.sin(rad(2*dTheta))*Rc;
  const x=dL/Sl, y=dC/Sc, z=dH/Sh;
  return Math.sqrt(x*x+y*y+z*z+Rt*y*z);
}
