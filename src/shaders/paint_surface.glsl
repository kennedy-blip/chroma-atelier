#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uPaper;
uniform sampler2D uPaint;
uniform float uOpacity;
void main(){
  vec4 paper=texture(uPaper,vUv);
  vec4 paint=texture(uPaint,vUv);
  float tooth=paper.r;
  vec3 pigment=mix(paper.rgb,paint.rgb,paint.a*uOpacity*(.88+.12*tooth));
  outColor=vec4(pigment,1.0);
}