#version 300 es
precision highp float;
in vec3 N;
in vec3 local;
in float type;
in float tone;
in float height;
uniform float mode;
out vec4 color;
float gleam(vec3 v,vec3 l,float n){return pow(max(dot(v,normalize(l)),0.),n);}
void main(){
 vec3 n=normalize(N);
 vec3 r=reflect(vec3(0.,0.,-1.),n);
 float key=dot(n,normalize(vec3(-.58,.75,.53)));
 float rim=pow(1.-max(n.z,0.),3.);
 float light=.48+.43*key+.12*n.y;
 float high=gleam(r,vec3(-.8,1.,.4),10.)*.38+gleam(r,vec3(.7,.4,-.85),7.)*.35+gleam(r,vec3(.5,-.6,.1),25.)*.16;
 float band=smoothstep(.88,.99,dot(r,normalize(vec3(-.2,.97,.1))))*.18;
 vec3 steel=mix(vec3(.19,.235,.31),vec3(.935,.949,.972),smoothstep(.10,1.12,light))+high+band;
 vec3 black=vec3(.023,.032,.052)+vec3(.14,.155,.18)*light+high*.87+band;
 if(type>1.5) {
  black=vec3(.012,.021,.033)+vec3(.13,.15,.17)*max(light,.0)+high*.8+band*.76;
  black+=.41*gleam(r,vec3(-.63,.72,.2),55.)+.3*gleam(r,vec3(.7,.23,-.7),82.);
 }
 vec3 base=mix(steel,black,step(.5,type))+.23*rim;
 base*=.75+.25*smoothstep(0.,.12,height);
 base+=local.z*.013;
 float lum=clamp(dot(base,vec3(.2,.67,.13)),0.,1.);
 vec3 ink=mix(vec3(.085,.26,.76),vec3(.72,.835,1.),lum);
 if(tone<.999) base=mix(vec3(.992,.996,1.),ink,tone);
 if(mode>.5) base=mix(vec3(.03,.16,.63),vec3(.22,.57,1.),lum);
 color=vec4(base,1.);
}

