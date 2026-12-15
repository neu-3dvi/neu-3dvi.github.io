#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 id;
uniform mat4 joint[35];
uniform vec4 lens;
uniform vec4 shift;
uniform float spread;
out vec3 N;
out float type;
out float tone;
out float height;
out vec3 local;
void main(){
 mat4 M=joint[int(id.x)];
 float a=lens.x, c=cos(a),s=sin(a),b=lens.y;
 mat3 camera=mat3(s,-c*sin(b),c*cos(b), c,s*sin(b),-s*cos(b), 0.,cos(b),sin(b));
 vec3 world=(M*vec4(p/30000.,1.)).xyz;
 N=normalize(camera*mat3(M)*normal);
 vec3 v=camera*(world-vec3(0.,0.,.68));
 v*=lens.z;
 gl_Position=vec4((v.x+shift.x)/lens.w,v.y+shift.y,-v.z*.24,1.);
 type=id.y;
 tone=shift.z;
 height=world.z;
 local=p/30000.;
 float seed=fract(sin(dot(p.xyz,vec3(.00121,.00217,.00318)))*7845.);
 vec3 h=vec3(seed,fract(sin(seed*143.)*1234.),fract(sin(seed*137.)*2392.))-.5;
 gl_Position.xyz*=1.-spread*.35;
 gl_Position.xyz+=h*spread*vec3(1.82/lens.w,1.36,.45);
 gl_PointSize=shift.w*(.6+seed);
}
