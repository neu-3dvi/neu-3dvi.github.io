// Project the network geometry and the G1 mesh through the same rotating view.
function createMotionView(inset){
const track=$('#architecture'), stage=$('.stage'), host=$('#diagram'), canvas=inset||$('#plan'), c=canvas.getContext('2d'), actor=['superScene','zeroMesh'].includes(inset?.id)?document.createElement('canvas'):$('#actor')
const descriptions=all('.narrative article'), buttons=all('.routeTabs button'), meter=all('.advance i')
const pause=$('#pauseFlow'),reset=$('#turn'),blue='#0069da',ink='#1d1d1f'
let width,height,s,base,wanted=0,shown=0,chapterIndex=-1,visible=false,animating=!reduced,drag=null
let yaw=.34,pitch=.38,targetYaw=yaw,targetPitch=pitch,clock=1.46,raf=0,previous=0,mobile=false
let mesh=null
const sheet=new Image()
async function initRobot(){
 const gpu=actor.getContext('webgl2',{antialias:true,alpha:true})
 if(!gpu)throw Error()
 const [vert,frag,points,triangles,pose]=await Promise.all(['robot.vert','robot.frag','media/g1.bin','media/triangles.bin','media/pose-215.bin'].map(async (url,i)=>{
   const r=await fetch(url);if(!r.ok)throw Error(url);return i<2?r.text():r.arrayBuffer()
 }))
 const p=gpu.createProgram()
 for(const [kind,source] of [[gpu.VERTEX_SHADER,vert],[gpu.FRAGMENT_SHADER,frag]]){
  const a=gpu.createShader(kind);gpu.shaderSource(a,source);gpu.compileShader(a);gpu.attachShader(p,a)
 }
 gpu.linkProgram(p);if(!gpu.getProgramParameter(p,gpu.LINK_STATUS))throw Error()
 gpu.useProgram(p)
 for(const [target,buffer] of [[gpu.ARRAY_BUFFER,points],[gpu.ELEMENT_ARRAY_BUFFER,triangles]]){
  gpu.bindBuffer(target,gpu.createBuffer());gpu.bufferData(target,buffer,gpu.STATIC_DRAW)
 }
 ;[3,3,2].forEach((n,i)=>{gpu.enableVertexAttribArray(i);gpu.vertexAttribPointer(i,n,gpu.SHORT,false,16,i*6)})
 gpu.enable(gpu.DEPTH_TEST)
 const u=k=>gpu.getUniformLocation(p,k)
 const joint=u('joint[0]'),lens=u('lens'),shift=u('shift'),mat=new Float32Array(pose)
 mesh={clear(){gpu.viewport(0,0,actor.width,actor.height);gpu.clear(gpu.COLOR_BUFFER_BIT|gpu.DEPTH_BUFFER_BIT)},
 draw(t,x,y,h,tone){
  gpu.clear(gpu.DEPTH_BUFFER_BIT)
  gpu.uniformMatrix4fv(joint,false,mat.subarray(t*560,t*560+560))
  gpu.uniform4f(lens,1.17+yaw-.34,pitch*.45,h*2/height,width/height)
  gpu.uniform4f(shift,(x-width/2)*2/height,1-y*2/height,tone,1)
  gpu.drawElements(gpu.TRIANGLES,triangles.byteLength/4,gpu.UNSIGNED_INT,0)
 }}
 wake()
}
const actors=()=>initRobot().catch(()=>{sheet.onload=wake;sheet.src='media/strip-215.webp'})
function project(x,y=0,z=0){
 const a=yaw, b=pitch, d=(x-540)*Math.sin(a)+z*Math.cos(a)
 return [width*.5+s*((x-540)*Math.cos(a)-z*Math.sin(a)),base+s*(d*Math.sin(b)*.35-y*Math.cos(b))]
}
function text(str,x,y,sz=17,color=ink,weight=550){
 const fs=Math.max(mobile?(width<360?9.0:10.4):Math.min(14,23*s),sz*s)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font=weight+' '+fs+'px Inter,Arial,sans-serif'
 const lines=str.split('|')
 lines.forEach((l,i)=>c.fillText(l,x,y+(i-(lines.length-1)/2)*fs*1.18))
}
function polygon(a,fill,stroke){
 c.beginPath();a.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()
 c.fillStyle=fill;c.fill();if(stroke){c.lineWidth=Math.max(.55,s*.8);c.strokeStyle=stroke;c.stroke()}
}
function shade(x,y,r){
 c.save();c.translate(x,y);c.scale(1,.23)
 const gr=c.createRadialGradient(0,0,0,0,0,r)
 gr.addColorStop(0,'#1f406e39');gr.addColorStop(1,'#1f406e00');c.fillStyle=gr;c.fillRect(-r,-r,r*2,r*2);c.restore()
}
// All objects use the same camera as the motion samples.
function stroke(points,color,w=1){
 c.beginPath()
 for(const [i,[x,y]] of points.entries())i?c.lineTo(x,y):c.moveTo(x,y)
 c.strokeStyle=color;c.lineWidth=Math.max(.58,s*w);c.stroke()
}
function dot([x,y],r,color){
 c.beginPath();c.arc(x,y,Math.max(.72,s*r),0,2*Math.PI);c.fillStyle=color;c.fill()
}
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
// A local orthographic camera reveals the depth of each network at small sizes.
// Layer counts and activations are schematic, not checkpoint weights.
function modelView(x,y=0,r=1){
 const [cx,cy]=project(x,y)
 const a=.53+(yaw-.34)*.31+.025*Math.sin(clock*1.3)
 const b=.36+(pitch-.38)*.65
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
 return (i,j,k=0)=>{
  const d=i*sa+k*ca
  return [cx+s*r*(i*ca-k*sa),cy+s*r*(sb*d-cb*j)]
 }
}
function bead([cx,cy],rad,lit,front){
 const r=Math.max(.85,rad*s)
 const g=c.createRadialGradient(cx-r*.32,cy-r*.4,r*.06,cx,cy,r)
 g.addColorStop(0,lit?'#caefff':'#f7fcff')
 g.addColorStop(.47,lit?'#3a9bff':front?'#77baff':'#c1dcff')
 g.addColorStop(1,lit?'#0047b2':front?'#1968cc':'#5185c5')
 c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.fillStyle=g;c.fill()
 c.lineWidth=Math.max(.38,.7*s);c.strokeStyle='#f8fcff';c.stroke()
}
function denoiser(x){
 // Parallel token grids. An activation travels across layers in the input-to-output direction.
 const P=modelView(x),phase=(clock*.51%1)*5-1
 shade(...project(x,-73),83*s)
 const compact=s<.53
 const rows=compact?5:7,cols=compact?2:3
 for(let i=0;i<4;i++){
  const u=(i-1.5)*36
  const hot=Math.exp(-2.7*(phase-i)**2)
  const patch=(a,b,d,e)=>[P(u,b,a),P(u,b,d),P(u,e,d),P(u,e,a)]
  const corners=patch(-29,52,29,-52)
  if(i)for(const k of [-27,27])for(const j of [-48,0,48])stroke([P(u-36,j,k),P(u,j,k)],'#3180d85e',1.15)
  polygon(corners,'#e4f1ffb8','#6ba4e8')
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const v=49-j*98/rows,z=-26+k*52/cols
   const f=patch(z,v,z+52/cols-1.9,v-98/rows+1.9)
   const h=.16+.49*rand(j*17+k*13+41*i)+.36*hot
   polygon(f,'rgba(0,100,223,'+h+')')
  }
  stroke([corners[1],corners[2],corners[3]],hot>.38?'#004dbb':'#427ed1',1.65)
  if(hot>.07){
   const j=43-86*clamp((phase-i+.7)/1.4)
   stroke([P(u,j,-26),P(u,j,26)],'#fff',2.7)
  }
 }
}
function network(x,y,r,layers){
 const P=modelView(x,y,r),phase=(clock*.62%1)*(layers.length+1)-1
 const small=s*r<.54
 if(r===1)shade(...project(x,-72),79*s)
 const banks=layers.map(([u,rows,cols,dy,depth,split=0])=>{
   const points=[]
   const num=small?Math.min(2,cols):cols
   for(let k=0;k<num;k++)for(let j=0;j<rows;j++){
     const z=num===1?0:(k/(num-1)-.5)*depth
     const v=(j-(rows-1)/2)*dy+(j<rows/2?-split:split)
     points.push({p:P(u,v,z),j,k})
   }
   return points
 })
 for(let i=0;i<banks.length;i++){
  const curr=banks[i],prev=banks[i-1]
  if(prev){
   for(const {p,j,k} of curr){
    const base=j/(layers[i][1]-1)
    for(const a of prev){
     const similar=Math.abs(base-a.j/(layers[i-1][1]-1))
     if((a.k===k&&similar<=.38)||(a.k!==k&&similar<.17)){
       const lit=Math.abs(phase-i+.5)<.55&&similar<.2&&k===0
       stroke([a.p,p],lit?'#127afadb':k===0?'#367aca66':'#518fda52',r*(lit?2.1:1.22))
     }
    }
   }
  }
  for(const {p,k,j} of curr){
   const lit=Math.abs(phase-i)<.55||i===banks.length-1
   bead(p,(small?6.6:6.05)*r,lit,k>0)
  }
 }
}
function tracker(x,y=0,r=1){
 // Reference and observation inputs converge in the policy network.
 network(x,y,r,[[-57,4,2,17,35,19],[-14,5,2,19,46],[24,4,2,19,38],[62,3,1,17,0]])
}
function head(x){
 network(x,0,1,[[-49,5,3,21,52],[0,4,3,21,52],[51,3,1,19,0]])
}
function world(x){
 // The state passes through a learned transition to the next state.
 network(x,0,1,[[-48,5,2,21,43],[0,3,2,21,38],[48,5,2,21,43]])
}
function signals(x){
 const P=modelView(x),t=(clock*.48)%1
 shade(...project(x,-57),70*s)
 // Stacked joint-target traces are synchronized to the same time cursor.
 const curve=(j,v)=>P(134*(v-.5),(2-j)*13+4.5*Math.sin(v*(9+j)+j*2-clock*2)+1.5*Math.sin(22*v+j-clock),0)
 for(let j=0;j<5;j++){
  stroke([P(-68,(2-j)*13),P(68,(2-j)*13)],'#a3c5e672',1)
  stroke(samples(54,v=>curve(j,v)),['#438fe1','#0755bd','#2994f5','#146acc','#6faff4'][j],2.45)
 }
 stroke([P(134*(t-.5),45),P(134*(t-.5),-45)],'#0954a68f',1.3)
 for(let j=0;j<5;j++)bead(curve(j,t),3.9,true,true)
}
function floorGrid(x){
 for(let i=-3;i<=3;i++){
  stroke([project(x-75,-81,i*22),project(x+75,-81,i*22)],'#b6c2d58c',1)
  stroke([project(x+i*22,-81,-75),project(x+i*22,-81,75)],'#b6c2d58c',1)
 }
}
function robot(x,ghost=false){
 const [tx,ty]=project(x)
 const f=Math.floor(38+((clock*50)%95)),r=ghost?88:113
 shade(tx,ty+s*r*.68,s*r*.69)
 if(mesh)mesh.draw(f,tx,ty,r*s,ghost?.61:1)
 else if(sheet.naturalWidth){
  c.save();c.globalAlpha=ghost?.56:1
  const a=Math.round(f*63/273),b=r*s/1.22
  c.drawImage(sheet,(a%8)*384,Math.floor(a/8)*384,384,384,tx-b,ty-b,b*2,b*2);c.restore()
 }
}
const rand=i=>{const n=Math.sin(i*88.63)*45341.4;return n-Math.floor(n)}
function particles(x,act){
 const [tx,ty]=project(x,-54);shade(tx,ty,68*s)
 for(let i=0;i<292;i++){
  const v=clock*1.25+i*2.71
  const [px,py]=project(x+(rand(i+12)-.5)*102+6*Math.sin(v),(rand(i+571)-.5)*(act?65:108)+6*Math.cos(v),(rand(i)-.5)*100)
  c.fillStyle=i%3===0?'#83bdfe':i%3===1?'#246ed8':'#568bdcc4'
  c.beginPath();c.arc(px,py,Math.max(.65,s*(1+rand(i+131)*1.65)),0,Math.PI*2);c.fill()
 }
}
function flow(a,b,amount,color=blue,dashed=false){
 const [x1,y1]=a,[x2,y2]=b,curve=amount!==0,dy=amount
 const mid=(y1+y2)/2+dy,r=Math.min(19*s,Math.abs(dy)*.34),sign=Math.sign(x2-x1),up=Math.sign(dy)
 const path=new Path2D();path.moveTo(x1,y1)
 if(curve){
  path.lineTo(x1,mid-r*up);path.quadraticCurveTo(x1,mid,x1+sign*r,mid)
  path.lineTo(x2-sign*r,mid);path.quadraticCurveTo(x2,mid,x2,mid-r*up)
 }
 path.lineTo(x2,y2)
 c.save();c.lineWidth=Math.max(1,1.45*s);c.strokeStyle=color;c.globalAlpha*=.68
 if(dashed)c.setLineDash([4,4]);c.stroke(path)
 c.restore()
 c.save();c.translate(x2,y2);c.rotate(curve?-up*Math.PI/2:Math.atan2(y2-y1,x2-x1))
 const h=Math.max(4,8*s);polygon([[0,0],[-h,-h*.55],[-h,h*.55]],color);c.restore()
 c.save();c.strokeStyle=color;c.lineCap='round';c.lineWidth=Math.max(2.7,4*s)
 const length=Math.abs(x2-x1)+(curve?Math.abs(y1-mid)+Math.abs(y2-mid):0)
 c.setLineDash([.5,length*.59]);c.lineDashOffset=-((clock*89)%(length*.59+.5));c.stroke(path);c.restore()
 return mid
}
function paint(){
 const scale=canvas.width/width;c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,width,height)
 if(mesh)mesh.clear()
 const n=chapterIndex;if(n<0)return
 const closed=n===2
 const fold=closed?smooth((shown-.85)/.088):0
 const middle=n===1?[375,665]:closed?[311+229*fold,500+40*fold,777-237*fold]:[320,540,760]
 const col=[101,...middle,979],pos=col.map(x=>project(x))
 const labels=[
 ['Noisy|motion',mobile?'Kinematic|motion|denoiser':'Kinematic motion|denoiser','Planned|motion','Tracking|policy','Physical|simulator'],
 ['Noisy|actions','Action|denoiser','Predicted|actions','Physical|simulator'],
 ['Noisy|motion','Denoising|Transformer','Action|head','World|model','Clean|motion']
 ][n]
 const u=mobile?Math.min(height/420,Math.max(s,.58)):s
 const ly=Math.max(...pos.map(p=>p[1]))+116*u
 const top=Math.min(...pos.map(p=>p[1])), lower=ly+Math.max(mobile?18:22,29*u)
 const colr='#63728a'
 const upper=top-93*u
 if(closed){
  const half=(pos[3][0]-width/2)+Math.max(105*s,mobile?31:54)
  const bottom=lower+(44-44*fold)*u
  c.fillStyle='#eaf3ff';c.strokeStyle='#a3cafa';c.lineWidth=1.2
  c.beginPath();c.roundRect(width/2-half,upper,2*half,bottom-upper,19*u);c.fill();c.stroke()
  text('Composite motion denoiser',width/2,upper-21*u,19,blue,620)
  const ax=(pos[2][0]+pos[3][0])/2,ay=(pos[2][1]+pos[3][1])/2
  const gap=pos[3][0]-pos[2][0],fs=Math.max(mobile?(width<360?9:10.4):Math.min(14,23*s),14*s)
  if(fold<.29){
   c.globalAlpha=1-fold/.29
   const lift=1.65*fs+(1-smooth((gap-7.4*fs-100*s)/(40*s)))*Math.max(40*s,1.45*fs)
   text('Actions learned|implicitly',ax,ay-lift,14,blue,570)
   const row=flow([pos[3][0],lower],[pos[2][0],lower],24*u,blue)
   if(gap>7.5*fs){
    c.fillStyle='#eaf3ff'
    c.fillRect(ax-3.2*fs,row-.61*fs,6.4*fs,1.22*fs)
    text('Closed loop',ax,row,14,blue,560)
   }else text('Closed loop',ax,row-1.05*fs,14,blue,560)
  }
  c.globalAlpha=1
  if(fold>.56){
   c.globalAlpha=(fold-.56)/.44
   const start=project(979,100),end=project(101,81)
   const curveY=Math.max(22*u,upper-69*u)
   flow(start,end,curveY-(start[1]+end[1])/2)
   text('Motion denoising',width/2,curveY-18*u,17,blue,550)
   c.globalAlpha=1
  }
 }else{
  const a=project(n===1?375:540,77),b=project(101,73)
  const m=flow(a,b,top-138*u-(a[1]+b[1])/2)
  text(n===1?'Action denoising':'Motion denoising',(a[0]+b[0])/2,m-19*u,17,blue,550)
  if(n===1){
   const tx=mobile?725:785,ty=top-134*u
   const y=(project(tx)[1]-ty)/s/Math.cos(pitch)
   const ratio=mobile?Math.min(1.1,.47*u/s):.51
   tracker(tx,y,ratio)
   const anchor=project(tx,y)
   text('Tracking policy',anchor[0]+Math.max(120*s,mobile?58:87),ty-11*u,16,ink,580)
   text('Training only',anchor[0]+Math.max(120*s,mobile?58:87),ty+11*u,15,colr,480)
   const dest=project(426,89)
   const source=[anchor[0]-71*ratio*s,ty+4*u]
   const mid=(source[0]+dest[0])/2
   text(mobile?'Demos':'Action demonstrations',mid,(source[1]+dest[1])/2-24*u,15,colr,500)
   flow(source,dest,0,colr,true)
  }else tracker(760)
 }
 for(let j=0;j<col.length-1;j++){
  const internal=closed&&(j===1||j===2)
  if(internal&&fold>.29)continue
  c.globalAlpha=internal?1-fold/.29:1
  const start=project(col[j]+(j===2&&n===0?55:closed&&j===2?62:77))
  const end=project(col[j+1]-(j===col.length-2?60:closed&&j===2?68:78))
  flow(start,end,0,closed||j<2?blue:colr)
 }
 c.globalAlpha=1
 particles(101,n===1)
 denoiser(col[1])
 if(n===0)robot(540,true)
 if(n===1)signals(665)
 if(closed){
  c.globalAlpha=1-fold
  if(fold<.997){head(col[2]);world(col[3])}
  c.globalAlpha=1
 }else floorGrid(979)
 robot(979)
 pos.forEach(([x],j)=>{
  c.globalAlpha=j===0||j===col.length-1?1:1-fold
  text(labels[j],x,ly,17,ink,560)
 })
 c.globalAlpha=1
}
function update(){
 const r=track.getBoundingClientRect()
 wanted=clamp((stage.getBoundingClientRect().top-r.top)/(r.height-stage.offsetHeight))
 const i=Math.min(2,Math.floor(wanted*3))
 if(chapterIndex!==i){
  chapterIndex=i
  buttons.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j);descriptions[j].classList.toggle('active',i===j)})
  if(!reduced&&visible)host.animate([{opacity:.24,transform:'translateY(13px) scale(.978)'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.19,.81,.26,1)'})
 }
 meter.forEach((b,j)=>b.style.setProperty('--p',clamp(wanted*3-j)))
 wake()
}
function size(){
 width=host.clientWidth;height=host.clientHeight;mobile=width<740
 const dpr=Math.min(2,devicePixelRatio*1.3)
 canvas.width=actor.width=Math.round(width*dpr);canvas.height=actor.height=Math.round(height*dpr)
 s=Math.min(width/1080,height/465);base=height*.495;update()
}
function tick(now){
 raf=0;if(!visible)return
 const dt=Math.min(.06,(now-previous)*.001);previous=now
 if(animating)clock+=dt
 const eased=reduced?1:1-Math.exp(-dt*10)
 shown+=(wanted-shown)*eased
 const aim=targetYaw+(reduced?0:Math.sin(shown*6*Math.PI)*.092)
 yaw+=(aim-yaw)*eased;pitch+=(targetPitch-pitch)*eased
 paint()
 if(animating||Math.abs(shown-wanted)+Math.abs(aim-yaw)+Math.abs(targetPitch-pitch)>.001)wake()
}
function wake(){if(visible&&!raf)raf=requestAnimationFrame(tick)}
function dragView(x,y){targetYaw=clamp(targetYaw+x,-.47,.47);targetPitch=clamp(targetPitch+y,.12,.54);wake()}
// Keep motion inputs as articulated G1 meshes. Only encoder outputs use feature bars.
if(inset?.id==='zeroMesh'){
   let tried=false
   const initialCloud=Array.from({length:1100},(_,i)=>{
     const wave=x=>Math.sin(x*i)*.48
     return [wave(34.2)+wave(3.1),wave(8.1)+wave(11.7),wave(93.2)+wave(7.4)]
   })
   return function paintPair(t,noise){
     width=canvas.clientWidth;height=canvas.clientHeight
     if(!width||!height)return
     if(!tried){
       tried=true
       initRobot().then(()=>canvas.dataset.mesh='ready').catch(()=>{
         sheet.onload=()=>canvas.dataset.mesh='fallback'
         sheet.src='media/strip-215.webp'
       })
     }
     const dpr=Math.min(2,Math.max(1.5,devicePixelRatio))
     const W=Math.round(width*dpr),H=Math.round(height*dpr)
     if(canvas.width!==W||canvas.height!==H){
       actor.width=canvas.width=W;actor.height=canvas.height=H
     }
     c.setTransform(W/width,0,0,H/height,0,0);c.clearRect(0,0,width,height)
     const l=width*.155,r=width-l,cy=height*.51,size=Math.min(height*.565,width*.21)
     yaw=.24+.26*Math.sin(t*.72);pitch=.26
     const frame=8+Math.floor(t*36)%251
     const phase=clamp(noise*.97)
     function robot(f,x,tone){
       shade(x,cy+size*.664,size*.46)
       if(mesh)mesh.draw(f,x,cy,size,tone)
       else if(sheet.naturalWidth){
         const tile=Math.round(f*63/273),a=size/1.22
         c.save();c.globalAlpha=tone
         c.drawImage(sheet,(tile%8)*384,Math.floor(tile/8)*384,384,384,x-a,cy-a,a*2,a*2)
         c.restore()
       }
     }
     if(mesh)mesh.clear()
     c.save()
     c.globalAlpha=1-smooth(noise*3.8)
     if(c.globalAlpha>0){
       robot(frame,l,1)
       if(mesh)c.drawImage(actor,0,0,width,height)
     }
     c.restore()
     // Same articulated joint transforms and camera as the solid reference.
     if(noise>0&&cloudMesh&&clips[0]?.pose){
       const m=clips[0].pose,az=1.17+yaw-.34,cs=Math.cos(az),sn=Math.sin(az)
       const b=pitch*.45,cos=Math.cos(b),sin=Math.sin(b)
       const turn=t*.54,ct=Math.cos(turn),st=Math.sin(turn)
       const mix=phase,extent=Math.min(width*.111,height*.38)
       c.save()
       c.fillStyle='#0069d8'
       for(let i=0;i<cloudMesh.length;i+=width<520?5:3){
         const [a,b,d,offset,nx,ny,nz,w]=cloudMesh[i],j=frame*560+offset
         const x=m[j]*a+m[j+4]*b+m[j+8]*d+m[j+12]
         const y=m[j+1]*a+m[j+5]*b+m[j+9]*d+m[j+13]
         const z=m[j+2]*a+m[j+6]*b+m[j+10]*d+m[j+14]-.68
         const dx=size*(x*sn+y*cs),dy=size*((y*sn-x*cs)*sin+z*cos)
         const px=l+dx*(1-mix)+extent*mix*(nx*ct-ny*st)
         const py=cy-dy*(1-mix)-extent*mix*(nz*1.22+.07*Math.cos(t*2+w*18))
         const depth=clamp(.55+(nx*st+ny*ct)*.65)
         c.globalAlpha=(.24+depth*.6)*smooth(noise*10)
         const rad=(.46+w*.55+depth*.42)*clamp(width/680,.6,1.22)
         c.beginPath();c.arc(px,py,rad,0,Math.PI*2);c.fill()
       }
       c.restore()
     }
     if(noise>0&&(!cloudMesh||!clips[0]?.pose)){
       const scale=Math.min(width*.103,height*.36)
       c.save();c.fillStyle='#0071e3';c.globalAlpha=.6*noise
       for(const [x,y,z] of initialCloud)c.fillRect(l+scale*(x*Math.cos(t)+y*Math.sin(t)),cy+scale*z,1.5,1.5)
       c.restore()
     }
     if(mesh)mesh.clear()
     robot(frame,r,1)
     if(mesh)c.drawImage(actor,0,0,width,height)
   }
 }

 if(inset?.id==='superScene'){
   let tried=false
   const font=(label,x,y,color=ink)=>{
     c.font='550 '+Math.max(11,Math.min(16,width*.026))+'px Inter,Arial,sans-serif'
     c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(label,x,y)
   }
   const ramp=(a,b,k)=>a+(b-a)*k
   function extractor(x,y,k,layerTime){
     const saveS=s,saveBase=base
     s=Math.min(width*.22/168,height*.50/164)*k
     base=y
     const t=clock
     clock=layerTime
     c.save();c.translate(x-width*.5,0)
     denoiser(540)
     c.restore();s=saveS;base=saveBase;clock=t
   }
   function vector(x,y,subtle,t,count=11){
     const len=Math.min(115,width*.202),step=len/count
     const amplitude=Math.min(height*.14,38)
     for(let i=0;i<count;i++){
       const f=.5+.5*Math.sin(i*1.73+Math.floor(t)*.8+.4*subtle)
       const d=amplitude*(.4+.6*f)
       c.save()
       c.fillStyle=subtle?'#7589a4':'#1678df'
       c.globalAlpha*=.5+.5*Math.cos(t%1*3-i*.22)**2
       c.beginPath();c.roundRect(x-len/2+i*step,y-d/2,step*.69,d,step*.33);c.fill();c.restore()
     }
   }
   function wire(x1,y1,x2,y2,color,t){
     const r=width<430?3.6:5.4
     c.save()
     c.strokeStyle=color;c.lineWidth=1.25
     c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2)
     const angle=Math.atan2(y2-y1,x2-x1)
     for(const turn of [-.57,.57]){
       c.moveTo(x2,y2)
       c.lineTo(x2-r*1.25*Math.cos(angle+turn),y2-r*1.25*Math.sin(angle+turn))
     }
     c.stroke()
     c.fillStyle=color;c.beginPath()
     c.arc(ramp(x1,x2,t%1),ramp(y1,y2,t%1),r*.58,0,Math.PI*2);c.fill();c.restore()
   }
   return function paintLoss(view,time,poses){
     width=inset.clientWidth;height=inset.clientHeight
     if(!width||!height)return
     if(!tried){tried=true;initRobot().then(()=>inset.dataset.mesh='ready').catch(()=>inset.dataset.mesh='fallback')}
     const dpr=Math.max(1.5,Math.min(2,devicePixelRatio))
     const w=Math.round(width*dpr),h=Math.round(height*dpr)
     if(inset.width!==w||inset.height!==h){
       inset.width=actor.width=w;inset.height=actor.height=h
     }
     c.setTransform(w/width,0,0,h/height,0,0)
     c.clearRect(0,0,width,height)
     clock=time
     const k=smooth(view),textMix=smooth(view-1),trail=1-smooth(k*1.55)
     const details=smooth((k-.44)/.56)
     const frame=58+Math.floor(time*27)%73
     yaw=.36+.15*Math.sin(time*.93);pitch=.25
     const row1=height*.20,row2=height*.685
     const x=width*ramp(.883,.155,k),y=ramp(height*.445,row1,k)
     const size=ramp(Math.min(height*.49,width*.183),Math.min(height*.259,width*.167),k)
     function robotFrame(f,u,v,scale,tone,alpha,reference=false){
       if(alpha<.001)return
       c.save();c.globalAlpha=alpha
       shade(u,v+scale*.678,.44*scale)
       if(mesh){
         mesh.draw(f,u,v,scale,tone)
       }else if(poses.naturalWidth){
         const tile=Math.round(f*63/273),r=scale/1.22
         if(tone<1){c.filter='sepia(1) saturate(4) hue-rotate(180deg)';c.globalAlpha*=tone}
         if(reference)c.filter='grayscale(1)'
         c.drawImage(poses,tile%8*384,Math.floor(tile/8)*384,384,384,u-r,v-r,2*r,2*r)
       }
       c.restore()
     }
     if(mesh)mesh.clear()
     const tints=[1,.73,.48,.28,.14]
     for(let i=4;i>0&&trail>.001;i--){
       const u=x-i*width*.19*(1-k)
       if(u<-width*.13)continue
       robotFrame(frame-i*9,u,y-i*height*.015,size*(1-.05*i),tints[i]*trail,1)
     }
     robotFrame(frame,x,y,size,1,1)
     if(mesh)c.drawImage(actor,0,0,width,height)
     if(trail>.001){
       c.globalAlpha=trail
       font('Predicted and reference motion',width/2,height*.91)
       c.globalAlpha=1
     }
     if(details<=.001)return
     c.save();c.globalAlpha=details
     const centerY=ramp(height*.414,row1,textMix)
     const tx=width*.50,ex=width*.834,t=time*.78
     font('Prediction',width*.155,height*.436)
     if(textMix<1){
       // The gray icon reuses the predicted jog to illustrate the reference input.
       // No paired ground-truth trajectory is included with this site.
       const opacity=details*(1-textMix)
       if(mesh)mesh.clear()
       robotFrame(frame,width*.155,row2,size,1,opacity*.66,true)
       if(mesh){
         c.save();c.globalAlpha=opacity*.66;c.filter='grayscale(1)'
         c.drawImage(actor,0,0,width,height);c.restore()
       }
       c.globalAlpha=opacity
       font('Reference',width*.155,height*.924)
     }
     if(textMix>0){
       c.globalAlpha=details*textMix
       const len=width*.136
       for(let j=0;j<3;j++){
         c.fillStyle=j===1?'#6387b7':'#9bb4d3'
         c.beginPath();c.roundRect(width*.155-len/2,row2+height*(j-1)*.044,len*(1-.14*j),height*.022,3);c.fill()
       }
       font('Text prompt',width*.155,height*.924)
     }
     c.globalAlpha=details
     const topPort=ramp(height*.352,row1,textMix),bottomPort=ramp(height*.51,row2,textMix)
     wire(width*.269,row1,width*.375,topPort,'#197ae0',t)
     wire(width*.283,row2,width*.375,bottomPort,'#8b9cb0',t)
     extractor(tx,centerY,details*(1.13-.32*textMix),t/(5*.51))
     font('TMR motion encoder',tx,centerY+height*(.31-.074*textMix))
     if(textMix>0){
       c.globalAlpha=details*textMix
       extractor(tx,row2,.81*textMix,1.25+t/(5*.51))
       font('TMR text encoder',tx,height*.924)
       c.globalAlpha=details
     }
     wire(width*.625,topPort,width*.718,row1,'#197ae0',t+.54)
     wire(width*.625,bottomPort,width*.718,row2,'#8b9cb0',t+.54)
     vector(ex,row1,false,t);vector(ex,row2,true,t)
     if(textMix>.001){
       c.save();c.globalAlpha=details*textMix
       const gap=Math.min(22,width*.028)
       wire(ex-gap,height*.50,ex-gap,height*.588,'#1874cc',t)
       wire(ex+gap,height*.588,ex+gap,height*.50,'#1874cc',t+.5)
       c.restore()
     }
     const globalLayer=Math.floor(t)%5===4
     font(textMix>.5?'Motion':globalLayer?'Global feature':'Frame features',ex,height*.436)
     font(textMix>.5?'Text':globalLayer?'Global feature':'Frame features',ex,height*.924)
     c.restore()
   }
 }

 // Reuse the architecture camera, lighting and network geometry in each small scene.
 if(inset)return function renderGlyph(kind,time,poses){
   const dpr=Math.min(2.5,Math.max(2,devicePixelRatio))
   width=inset.clientWidth;height=inset.clientHeight
   if(!width||!height)return
   const w=Math.round(width*dpr),h=Math.round(height*dpr)
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height)
   clock=time
   yaw=.32+.28*Math.sin(time*1.25)
   pitch=.37+.085*Math.sin(time*.87)
   base=height*.48
   s=Math.min(width/168,height/164)
   if(kind==='noise')particles(540,false)
   if(kind==='transformer')denoiser(540)
   if(kind==='head')head(540)
   if(kind==='world')world(540)
   if(kind==='composite'){
     s=Math.min(width/355,height/175)
     denoiser(425);head(548);world(660)
   }
   if(kind==='encoders'){
     s=Math.min(width/310,height/175)
     denoiser(465);denoiser(620)
   }
   if(kind==='robot'&&poses.naturalWidth){
     const size=Math.min(height,width*.92)*1.12, f=10+Math.floor(time*11)%23
     shade(width/2,height*.94,size*.45)
     c.drawImage(poses,f%8*384,Math.floor(f/8)*384,384,384,(width-size)*.5,(height-size)*.5,size,size)
   }
   if(kind==='buffer'||kind==='losses'){
     const P=modelView(540,0,1)
     shade(...project(540,-65),76*s)
     for(let j=0;j<3;j++){
       const y=34-j*35,light=(time*.64%1)*3
       const points=[P(-52,y,-39),P(52,y,-39),P(52,y,39),P(-52,y,39)]
       polygon(points,kind==='losses'?'#d4f2ebdf':'#deedffdf',kind==='losses'?'#269886':'#5991d3')
       if(kind==='buffer'){
         for(let i=0;i<5;i++){
           const x=-40+i*17
           polygon([P(x,y,-29),P(x+13,y,-29),P(x+13,y,30),P(x,y,30)],Math.abs(light-j)<.6?'#0067d9':'#6aa8ec')
         }
       }else{
         stroke(samples(36,v=>P(-45+v*90,y,Math.sin(v*(6+j*2)+time*2)*21)),'#087f70',3)
       }
     }
   }
 }

host.onpointerdown=e=>{drag=[e.clientX,e.clientY];host.setPointerCapture(e.pointerId)}
host.onpointermove=e=>{if(!drag)return;dragView((e.clientX-drag[0])*.007,(e.clientY-drag[1])*.004);drag=[e.clientX,e.clientY]}
host.onlostpointercapture=()=>drag=null
host.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();dragView(e.key==='ArrowLeft'?-.12:.12,0)}}
reset.onclick=()=>{targetPitch=.38;targetYaw=.34;wake()}
pause.onclick=()=>{animating=!animating;icon(pause,animating,'diagram');wake()};icon(pause,animating,'diagram')
buttons.forEach((b,i)=>b.onclick=()=>scrollTo({top:scrollY+track.getBoundingClientRect().top-parseFloat(getComputedStyle(stage).top)+(i+.44)/3*(track.offsetHeight-stage.offsetHeight)}))
let didStart=false
new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible){if(!didStart){didStart=true;actors()}size();wake()}}).observe(track)
new ResizeObserver(size).observe(host)
addEventListener('scroll',()=>{if(visible)update()},{passive:true})
size()
}
createMotionView()
