const attachReplays = (() => {
const ctxs = new WeakMap()
const surface = document.createElement('canvas')
const path = 'media/comparisons/'
let shared,somaFiles
const somaSurface=document.createElement('canvas')
async function read(url){
 const result=await fetch(url.startsWith(path)?url+'?v=34':url)
 if(!result.ok)throw Error(url)
 return url.endsWith('.bin')?result.arrayBuffer():result.text()
}
const gridVert=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`
const gridFrag=`#version 300 es
precision highp float;
uniform vec3 soles[8];
uniform vec4 size;uniform vec4 eye;out vec4 color;
void main(){
vec2 q=(gl_FragCoord.xy/size.xy*2.-1.)*vec2(size.x/size.y,1.)/size.z;
float h=(q.y+size.w*cos(eye.y))/sin(eye.y);
vec2 u=mat2(sin(eye.x),cos(eye.x),-cos(eye.x),sin(eye.x))*vec2(q.x,h);
vec2 grid=(u+eye.zw)*2.;
vec2 e=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.00001));
float line=1.-smoothstep(.0,1.,min(e.x,e.y));
float shade=exp(-dot(u,u)*6.);
float contact=0.;
for(int j=0;j<4;j+=2){
 vec3 a=soles[j], b=soles[j+1];
 vec2 v=b.xy-a.xy;
 float t=clamp(dot(u-a.xy,v)/max(dot(v,v),.000001),0.,1.);
 vec3 pt=mix(a,b,t);
 float z=max(pt.z,0.);
 vec2 delta=u-pt.xy;
 float radius=.043+.20*z;
 contact+=exp(-dot(delta,delta)/(radius*radius)-z*16.);
}
for(int j=4;j<8;j++){
 vec3 p=soles[j];
 float z=max(p.z,0.);
 vec2 v=u-p.xy;
 float r=(j<6?.07:.14)+.16*z;
 contact+=.72*exp(-dot(v,v)/(r*r)-z*12.);
}
float f=exp(-abs(h)*.48);
color=vec4(vec3(.965,.972,.984)-f*(.033+line*.10)-shade*.115-min(contact,1.)*.28,1.);
}`
function init(c,files,kind){
 let r=ctxs.get(c)
 if(r?.kind===kind)return r
 const g=c.getContext('webgl2',{antialias:true,alpha:false})
 if(!g)throw Error('WebGL2')
 if(r){g.deleteBuffer(r.v);g.deleteBuffer(r.i);g.deleteProgram(r.p);g.deleteProgram(r.plane)}
 function program(v,f){const p=g.createProgram();[v,f].forEach((s,i)=>{let sh=g.createShader(i?g.FRAGMENT_SHADER:g.VERTEX_SHADER);g.shaderSource(sh,s);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));g.attachShader(p,sh);g.deleteShader(sh)});g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p}
 const vs=files[0].replace(',.68)',kind==='soma'?',.87)':',.75)')
 const fs=kind==='soma'?files[1].replace('color=vec4(base,1.);',`
  vec3 slate=mix(vec3(.09852,.15786,.22348),vec3(.3924,.5892,.7483),smoothstep(-.05,1.12,light));
  color=vec4(slate+.28*high+.08*rim,1.);`):files[1]
 const p=program(vs,fs.replace('vec3(.03,.16,.63),vec3(.22,.57,1.)','vec3(.035,.29,.61),vec3(.37,.75,1.)')),plane=program(gridVert,gridFrag)
 const buffer=(target,data)=>{const b=g.createBuffer();g.bindBuffer(target,b);g.bufferData(target,data,g.STATIC_DRAW);return b}
 const v=buffer(g.ARRAY_BUFFER,files[2]),i=buffer(g.ELEMENT_ARRAY_BUFFER,files[3])
 ;[3,3,2].forEach((n,j)=>{g.enableVertexAttribArray(j);g.vertexAttribPointer(j,n,g.SHORT,false,16,j*6)})
 const u={}
 for(const name of ['joint[0]','lens','shift','mode'])u[name]=g.getUniformLocation(p,name)
 r={kind,g,p,plane,v,i,u,sole:g.getUniformLocation(plane,'soles[0]'),shadow:new Float32Array(24),size:g.getUniformLocation(plane,'size'),eye:g.getUniformLocation(plane,'eye'),n:files[3].byteLength/4}
 ctxs.set(c,r);return r
}
function draw(item,t,az,tilt,zoom){
 const {c,pose,stride,ctx}=item,{g,p,plane,u,n,kind}=ctx
 const ratio=Math.min(3,Math.max(2.5,devicePixelRatio*1.4),1920/Math.max(1,item.output.clientWidth))
 let w=16*Math.round(item.output.clientWidth*ratio/16),h=16*Math.round(item.output.clientHeight*ratio/16)
 if(!w||!h)return
 if(w!==c.width||h!==c.height){c.width=w;c.height=h;g.viewport(0,0,w,h)}
 const step=Math.min(Math.floor(t*50),pose.length/stride-1),o=step*stride
 
 
 const {track}=item
 const dx=track?(track[o]-pose[o])/2:0,dy=track?(track[o+1]-pose[o+1])/2:0
 const som=kind==='soma',scale=(som?.865:track?1.045:1.11)*zoom*Math.min(1,w/h*1.26)
 g.disable(g.DEPTH_TEST);g.useProgram(plane)
 if(som)ctx.shadow.fill(5);else {
 for(let j=0;j<4;j++){
  const b=o+2+(j<2?7:13)*16, x=j%2?.107:-.032
  for(let k=0;k<3;k++)ctx.shadow[3*j+k]=pose[b+12+k]-(k===0?dx:k===1?dy:0)+x*pose[b+k]-.0354*pose[b+8+k]
 }
 for(let j=4;j<8;j++){
  const b=o+2+(j===4?26:j===5?34:j===6?16:18)*16
  for(let k=0;k<3;k++)ctx.shadow[3*j+k]=pose[b+12+k]-(k===0?dx:k===1?dy:0)+(j<6?.065*pose[b+k]:(j===6?.16:.455)*pose[b+8+k])-(k===2?(j<6?.032:.075):0)
 }
 }
 g.uniform3fv(ctx.sole,ctx.shadow)
 g.uniform4f(ctx.size,w,h,scale,som?.87:.75);g.uniform4f(ctx.eye,az,tilt,pose[o]+dx,pose[o+1]+dy);g.drawArrays(g.TRIANGLES,0,3)
 g.enable(g.DEPTH_TEST);g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(p)
 function matrices(src,sign){
  const part=src.subarray(o+2,o+stride)
  if(!track)return part
  const m=item.offsetBuffer??=new Float32Array(stride-2)
  m.set(part)
  for(let i=12;i<m.length;i+=16){m[i]+=sign*dx;m[i+1]+=sign*dy}
  return m
 }
 g.uniformMatrix4fv(u['joint[0]'],false,matrices(pose,-1))
 g.uniform4f(u.lens,az,tilt,scale,w/h);g.uniform4f(u.shift,0,0,1,1)
 g.uniform1f(u.mode,0)
 g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,0)
 if(track){
  g.uniformMatrix4fv(u['joint[0]'],false,matrices(track,1))
  g.uniform4f(u.shift,0,0,1,1)
  g.uniform1f(u.mode,1)
  g.colorMask(false,false,false,false)
  g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,0)
  g.colorMask(true,true,true,true)
  g.depthFunc(g.EQUAL)
  g.enable(g.BLEND)
  g.blendColor(0,0,0,0.63)
  g.blendFunc(g.CONSTANT_ALPHA,g.ONE_MINUS_CONSTANT_ALPHA)
  g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,0)
  g.disable(g.BLEND)
  g.depthFunc(g.LESS)
  g.uniform1f(u.mode,0)
 }
 const output=item.output
 if(output.width!==w || output.height!==h){output.width=w;output.height=h}
 output.getContext('2d').drawImage(c,0,0)
}
const live = new Set()
let raf = 0
function tick(now){
 for(const player of live) player(now)
 raf = live.size ? requestAnimationFrame(tick) : 0
}
function setup(row, example){
 const figures = [...row.querySelectorAll('figure')]
 const buttons = document.createElement('div')
 buttons.className = 'replayTools'
 buttons.innerHTML = '<button type="button">Pause</button><input aria-label="Motion playback position" type="range" min="0" max="1000" value="0"><button type="button">Reset view</button>'
 row.append(buttons)
 const [play,reset] = buttons.querySelectorAll('button')
 const seek = buttons.querySelector('input')
 let az=.7854, tilt=.21, zoom=1, dirty=true, active=false, loaded=false, playing=true
 let time=0, duration=1, previous=0, version=0
 let models=[]
 function run(){
  previous=performance.now()
  play.textContent=playing?'Pause':'Play'
 }
 function move(value){
  time=value
  dirty=true
 }
 function frame(now){
  if(!loaded || (!playing && !dirty))return
  const lastFrame=Math.floor(time*50)
  if(playing){
   time=(time+Math.max(0,Math.min(.25,(now-previous)/1000)))%duration
  }
  previous=now
  if(!dirty && lastFrame===Math.floor(time*50))return
  seek.value=Math.round(time/duration*1000)
  for(const model of models)draw(model,time,az,tilt,zoom)
  dirty=false
 }
 function rotate(canvas){
  let px,py
  canvas.onpointerdown=e=>{
   canvas.setPointerCapture(e.pointerId)
   px=e.clientX
   py=e.clientY
  }
  canvas.onpointermove=e=>{
   if(!canvas.hasPointerCapture(e.pointerId))return
   az+=(e.clientX-px)*.012
   tilt=Math.max(.045,Math.min(1.3,tilt+(e.clientY-py)*.009))
   px=e.clientX
   py=e.clientY
   dirty=true
  }
 }
 async function load(){
  const current=++version
  loaded=false
  models=[]
  try{
   await Promise.all(example.models.map(async (method,index)=>{
    const box=figures[index].firstElementChild
    box.className='replayScene'
    box.removeAttribute('role')
    box.removeAttribute('aria-label')
    try{
    const file=path+method+'-'+example.id
     const som=method.startsWith('soma_'), surfaceForModel=som?somaSurface:surface
     if(som)somaFiles ??= Promise.all(['robot.vert','robot.frag','media/soma.bin','media/soma-index.bin'].map(read))
     else shared ??= Promise.all(['robot.vert','robot.frag','media/g1.bin','media/triangles.bin'].map(read))
     const [files,buffer,alt]=await Promise.all([som?somaFiles:shared,read(file+'.bin'),example.overlay?read(path+example.overlay+'-'+example.id+'.bin'):null])
     if(alt&&alt.byteLength!==buffer.byteLength)throw Error('Mismatched tracking frames')
     if(current!==version)return
     const output=document.createElement('canvas')
     output.title='Drag to rotate · Double-click to enlarge'
     output.ondblclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else box.requestFullscreen?.().catch(()=>{})}
     new ResizeObserver(()=>dirty=true).observe(output)
     rotate(output)
     box.replaceChildren(output)
     models.push({c:surfaceForModel,output,ctx:init(surfaceForModel,files,som?'soma':'g1'),stride:som?370:562,pose:new Float32Array(buffer),track:alt?new Float32Array(alt):null})
    }catch(e){
     if(current!==version)return
     console.warn(method,example.id,e)
     const retry=document.createElement('button')
     retry.textContent='Retry loading'
     retry.onclick=()=>{shared=somaFiles=null;load()}
     box.replaceChildren(retry)
    }
   }))
   if(current!==version)return
   duration=Math.max(...models.map(m=>m.pose.length/m.stride/50),.01)
   loaded=true
   move(Math.min(time,duration-.01))
   run()
  }catch(error){
   if(current!==version)return
   console.warn(error)
  }
 }
 play.onclick=()=>{playing=!playing;run()}
 seek.oninput=()=>{playing=false;run();move(duration*seek.value/1000)}
 reset.onclick=()=>{az=.7854;tilt=.21;dirty=true}

 new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting
  if(active){
   if(!version)load()
   dirty=true
   live.add(frame)
   if(!raf)raf=requestAnimationFrame(tick)
  }else live.delete(frame)
  run()
 }).observe(row)
}
return (element,examples)=>{
 element.classList.add('motionGallery')
 element.querySelectorAll('.pairRow').forEach((row,i)=>setup(row,examples[i]))
}
})()

;(()=>{
 const grid=document.querySelector('.showcaseGrid')
 const more=grid.nextElementSibling
 const clips=motionExamples.showcase
 for(const [i,clip] of clips.entries()){
  const row=document.createElement('div')
  row.className='pairRow'
  row.hidden=i>=9
  row.innerHTML='<figure><div class="replayScene"></div><figcaption></figcaption></figure>'
  row.querySelector('figcaption').textContent=clip.prompt
  grid.append(row)
 }
 attachReplays(grid,clips)
 let shown=9
 function showGroup(){
  Array.from(grid.children).forEach((row,i)=>row.hidden=i>=shown)
  more.setAttribute('aria-expanded',String(shown>9))
  more.textContent=shown===clips.length?'Show less':'Show more'
 }
 grid.addEventListener('reordered',showGroup)
 more.onclick=()=>{
  shown=shown===clips.length?9:clips.length
  showGroup()
  if(shown===9)more.scrollIntoView({block:'center'})
 }
})()
