#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uImage;
uniform int uMode;
uniform float uSeverity;
void main(){
  vec3 c=texture(uImage,vUv).rgb;
  mat3 p=mat3(.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998);
  mat3 d=mat3(.367322,.860646,-.227968,.280085,.672501,.047413,-.011820,.042940,.968881);
  mat3 t=mat3(1.255528,-.076749,-.178779,-.078411,.930809,.147602,.004733,.691367,.303900);
  vec3 simulated=uMode==0?p*c:(uMode==1?d*c:t*c);
  outColor=vec4(mix(c,clamp(simulated,0.0,1.0),uSeverity),1.0);
}