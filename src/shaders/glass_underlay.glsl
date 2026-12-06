#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform vec3 uTint;
uniform float uFlow;
void main(){
  vec2 p=vUv-.5;
  float wave=sin(p.x*8.0+uTime*.22)*cos(p.y*7.0-uTime*.18);
  float halo=exp(-dot(p,p)*5.5);
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  vec3 color=mix(vec3(.035,.035,.05),uTint,.12+halo*.16+wave*.018*uFlow);
  color+=vec3((grain-.5)*.012);
  outColor=vec4(color,1.0);
}