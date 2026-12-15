const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x)), reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const fill=(el,p)=>el.style.setProperty('--v',100*p+'%')
const icon=(el,v,n)=>{el.querySelector('use').setAttribute('href',v?'#i-pause':'#i-play');el.setAttribute('aria-label',(v?'Pause ':'Play ')+n)}
const rig=$('#rig'),surface=$('#gl'),shadow=$('#shadow'),slider=$('#scrub'),play=$('#run')
let gl=surface.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true}),program,uniforms={},loaded=false,clips=[],current=0,frame=0,angle=0,down=false,prev=0,playing=false,last=0,seq=-1,inStory=false,ask=false,asp=1.5,start=0,total,limits
const markers=document.createElement('canvas');markers.style.pointerEvents='none';rig.append(markers)
const camera=[1.29,.49,.58],stills=[76,52,85]
const request=()=>{if(!ask){ask=true;requestAnimationFrame(render)}}
function stop(){playing=false;icon(play,false,'motion')}
function playMotion(){if(playing){stop();return}playing=true;last=performance.now();icon(play,true,'motion');request()}
function changeTime(f){frame=f;slider.value=Math.round(f);fill(slider,f/slider.max);$('#time').textContent=(f/50).toFixed(2)+' s';request()}
function resetAngle(){angle=0;request()}
const motionTabs=all('.motionTabs button')
function switchMotion(i){
 current=i;slider.max=clips[i].n-1;resetAngle();changeTime(playing?0:stills[i]);last=performance.now()
 motionTabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 surface.setAttribute('aria-label',clips[i].prompt+' Drag or use arrow keys to rotate.')
}
function bind(){
 play.onclick=playMotion;slider.oninput=()=>{stop();changeTime(+slider.value)}
 motionTabs.forEach((btn,i)=>btn.onclick=()=>switchMotion(i));$('#rotate').onclick=resetAngle
 surface.onpointerdown=e=>{if(!inStory){surface.setPointerCapture(e.pointerId);down=true;prev=e.clientX}}
 surface.onpointermove=e=>{if(down){angle+=(e.clientX-prev)*.012;prev=e.clientX;request()}}
 surface.onlostpointercapture=()=>down=false
 surface.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();angle+=e.key==='ArrowRight'?.2:-.2;request()}if(e.key==='Home')resetAngle()}
}
async function initGL(){
 if(!gl)throw Error('WebGL2 unavailable')
 const files=await Promise.all(['robot.vert','robot.frag','media/g1.bin','media/triangles.bin',...clips.map(c=>'media/pose-'+c.id+'.bin')].map(async(path,i)=>{const r=await fetch(path);if(!r.ok)throw Error(path);return i<2?r.text():r.arrayBuffer()}))
 makeCloud(files[2],files[3])
 program=gl.createProgram()
 for(let i=0;i<2;i++){const s=gl.createShader(i?gl.FRAGMENT_SHADER:gl.VERTEX_SHADER);gl.shaderSource(s,files[i]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)}
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 for(let key of ['joint[0]','lens','shift','mode','spread'])uniforms[key]=gl.getUniformLocation(program,key)
 for(let i=0;i<2;i++){const target=i?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,files[2+i],gl.STATIC_DRAW)}
 ;[3,3,2].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.SHORT,false,16,i*6)})
 total=files[3].byteLength/4
 gl.enable(gl.DEPTH_TEST)
 clips.forEach((c,i)=>c.pose=new Float32Array(files[4+i]))
}
function draw(k,t,a,scale,x,y,tone,cloud=0,b=.112){
 const clip=clips[k];t=clamp(Math.round(t),0,clip.n-1)
 if(gl){
 gl.clear(gl.DEPTH_BUFFER_BIT)
 gl.uniformMatrix4fv(uniforms['joint[0]'],false,clip.pose.subarray(560*t,560*t+560))
 gl.uniform4f(uniforms.lens,a,b,scale,asp);gl.uniform4f(uniforms.shift,x,y,tone,Math.max(1.1,shadow.height/540))
 gl.uniform1f(uniforms.mode,cloud>0?1:0);gl.uniform1f(uniforms.spread,cloud)
 if(cloud>0)gl.drawArrays(gl.POINTS,0,143444)
 else gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_INT,0)
 }
 const ctx=shadow.getContext('2d'),h=shadow.height/2
 ctx.setTransform(h,0,0,-h,shadow.width/2,h)
 const shade=(x,y,sx,sy,opacity)=>{ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(17,39,80,'+opacity+')');g.addColorStop(1,'rgba(44,68,128,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 if(cloud>.08)return
 shade(x+.03,y-.68*scale,.62*scale,.091*scale,.14*tone)
 for(let [fx,fy,fz] of clip.feet[t]){
  let px=fx*Math.sin(a)+fy*Math.cos(a),py=(-fx*Math.cos(a)+fy*Math.sin(a))*Math.sin(b)
  shade(x+px*scale,y+scale*(py-.66*Math.cos(b)),.23*scale,.044*scale,.42*tone*clamp(1-fz*4))
 }
 if(!gl&&clip.sheet){
 const tile=Math.min(63,Math.round(63*t/(clip.n-1)))
 ctx.save();ctx.translate(x,y);ctx.scale(scale/1.22,-scale/1.22);ctx.globalAlpha=tone;ctx.drawImage(clip.sheet,(tile%8)*384,Math.floor(tile/8)*384,384,384,-1,-1,2,2);ctx.restore()
 }
}
function render(now){
 ask=false;if(!loaded)return
 const {width:w,height:h}=rig.getBoundingClientRect();if(!h||!w)return
 if(!inStory&&$('#top').getBoundingClientRect().bottom<0)return
 const d=Math.min(2,devicePixelRatio*1.3)
 if(surface.width!==Math.round(w*d)||surface.height!==Math.round(h*d)){
 surface.width=markers.width=shadow.width=Math.round(w*d);surface.height=markers.height=shadow.height=Math.round(h*d);asp=w/h
 if(gl)gl.viewport(0,0,surface.width,surface.height)
 }
 if(gl)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 const overlay=markers.getContext('2d');overlay.resetTransform();overlay.clearRect(0,0,markers.width,markers.height)
 let ctx=shadow.getContext('2d');ctx.resetTransform();ctx.clearRect(0,0,shadow.width,shadow.height)
 if(inStory){
   renderStep(overlay,now)
 }else{
   if(playing&&!document.hidden&&scrollY<innerHeight*1.5){
     const next=frame+clamp(now-last,0,100)*.05
     if(next>=clips[current].n)switchMotion((current+1)%clips.length)
     else{last=now;changeTime(next)}
   }
   const slide=reduced?0:smooth((scrollY/innerHeight)/.85)
   const a=camera[current]+angle+slide*1.18
   const fit=Math.min(1,asp/1.52),gap=Math.min(.82,(asp-.72)*.47)*fit
   for(let i=4;i>=0;i--)draw(current,frame-i*9+slide*28,a,([1.224,1.005,1.235][current]-.069*i)*fit,(2-i)*gap-.055*fit,.02*i-.038,[1,.74,.46,.268,.135][i])
 }
 $('#poster').hidden=true
}
async function boot(){
 clips=await (await fetch('media/clips.json')).json()
 try{await initGL()}catch(e){
  console.warn('3D replay fallback',e.message);gl=null
  $('#rotate').hidden=true;$('#rotate').style.display='none'
  const [geo,tri,pose]=await Promise.all(['media/g1.bin','media/triangles.bin','media/pose-215.bin'].map(async p=>(await fetch(p)).arrayBuffer()))
  makeCloud(geo,tri);clips[0].pose=new Float32Array(pose)
  await Promise.all(clips.map(async c=>{c.sheet=new Image();c.sheet.src='media/strip-'+c.id+'.webp';await c.sheet.decode()}))
 }
 loaded=true;bind()
 if(!reduced)playMotion()
 switchMotion(0)
}
// Sample the surface by triangle area so large, flat limbs remain visible.
let cloudMesh
function makeCloud(buffer,indexBuffer){
 const m=new Int16Array(buffer),tri=new Uint32Array(indexBuffer),cloud=[]
 let seed=914
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const normal=()=>next()+next()+next()-1.5
 const area=new Float64Array(tri.length/3)
 let sum=0
 for(let i=0;i<area.length;i++){
   const a=tri[3*i]*8,b=tri[3*i+1]*8,d=tri[3*i+2]*8
   const bx=m[b]-m[a],by=m[b+1]-m[a+1],bz=m[b+2]-m[a+2]
   const dx=m[d]-m[a],dy=m[d+1]-m[a+1],dz=m[d+2]-m[a+2]
   sum+=Math.sqrt((by*dz-bz*dy)**2+(bz*dx-bx*dz)**2+(bx*dy-by*dx)**2)
   area[i]=sum
 }
 for(let i=0;i<6800;i++){
   let low=0,high=area.length-1
   const value=next()*sum
   while(low<high){
     const mid=(low+high)>>1
     if(value<area[mid])high=mid
     else low=mid+1
   }
   const a=tri[3*low]*8,b=tri[3*low+1]*8,d=tri[3*low+2]*8
   const u=Math.sqrt(next()),v=next()
   const point=k=>((1-u)*m[a+k]+u*((1-v)*m[b+k]+v*m[d+k]))/30000
   cloud.push([point(0),point(1),point(2),m[a+6]*16,normal()*.89,normal()*.7,normal()*.61,next()])
 }
 cloudMesh=cloud
}
function drawCloud(ctx,frame,angle,scale,gather,opacity){
 const H=markers.height/2,M=clips[0].pose,n=frame*560
 const ca=Math.cos(angle),sa=Math.sin(angle)
 ctx.save();ctx.translate(markers.width/2,H)
 const palette=['#1856b9','#3084ee','#598ddd','#75acfd']
 const step=H<170?2:1
 for(let i=0;i<cloudMesh.length;i+=step){
   const [a,b,d,off,nx,ny,nz,weight]=cloudMesh[i],j=n+off
   const x=M[j]*a+M[j+4]*b+M[j+8]*d+M[j+12]
   const y=M[j+1]*a+M[j+5]*b+M[j+9]*d+M[j+13]
   const z=M[j+2]*a+M[j+6]*b+M[j+10]*d+M[j+14]-.68
   const p=smooth(gather*1.25-weight*.25)
   const px=(nx*sa+ny*ca)*(1-p)+(x*sa+y*ca)*scale*p
   const py=nz*(1-p)+(z*.994+(y*sa-x*ca)*.112)*scale*p
   const depth=clamp(.5+((x*ca-y*sa)*p+nx*(1-p))*.9)
   ctx.globalAlpha=(.26+.49*depth+.19*weight)*opacity
   ctx.fillStyle=palette[i%4]
   ctx.beginPath();ctx.arc(px*H,-py*H,Math.max(.82,H*(.0038+weight*.0052)*(1-.25*p)),0,Math.PI*2);ctx.fill()
 }
 ctx.restore()
}
function showTargets(ctx,frame,a,scale,strength){
 const H=markers.height/2,pos=clips[0].pose
 ctx.save();ctx.setTransform(H,0,0,-H,markers.width/2,H*1.025)
 ctx.globalAlpha=strength
 for(const j of [3,5,7,9,11,13,19,22,25,27,30,33]){
  const n=frame*560+16*j+12
  const X=pos[n],Y=pos[n+1],Z=pos[n+2]-.68
  const px=(X*Math.sin(a)+Y*Math.cos(a))*scale,py=((Y*Math.sin(a)-X*Math.cos(a))*Math.sin(.112)+Z*Math.cos(.112))*scale
  ctx.beginPath();ctx.arc(px,py,.041,0,Math.PI*2);ctx.lineWidth=.005;ctx.strokeStyle='#1971dd';ctx.stroke()
  ctx.beginPath();ctx.arc(px,py,.022,0,Math.PI*2);ctx.fillStyle='#075fe5';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()
 }
 ctx.restore()
}
function showSolid(contrast){
 const value=contrast>=.999?'':String(contrast)
 const canvas=gl?surface:shadow
 if(canvas.style.opacity!==value){
   canvas.style.opacity=value
   canvas.style.filter=value?'grayscale(.82) blur(.85px)':''
 }
}
function renderStep(ctx,now){
 const t=reduced?stops[chapter]:storyTime()
 const gather=smooth((t-.52)/.76)
 const beginning=smooth((t-1.68)/.65)
 const finish=smooth((t-4.37)/.68)
 let cycle=clamp((t-3)/1.5)*2
 if(chapter===3&&!reduced){
   const elapsed=clamp((now-loopStart)/4300)
   cycle=Math.min(2,cycle+(2-cycle)*elapsed)
   if(elapsed<1)request()
 }
 if(reduced&&chapter===3)cycle=1.5
 const u=cycle%1,round=Math.floor(cycle)
 const tick=round+smooth((u-.05)/.58)
 const jointLight=beginning*(1-.85*smooth((u-.10)/.48)*smooth((.95-u)/.24))*(1-finish)
 const solid=beginning*(.35+.65*finish)+.55*beginning*(1-finish)*smooth((u-.12)/.47)*smooth((.98-u)/.29)
 const angle=.28+.53*smooth((t-.4)/1.25)-.85*smooth((t-1.6)/1.08)+.42*tick+finish*.49
 const f=Math.round(60+15*smooth(t/2.95)+tick*10+finish*12)
 const zoom=(1.26+.034*beginning)*Math.min(1,asp/1.47)
 const widthFit=Math.min(1,asp/1.72)
 showSolid(solid)
 if(beginning>0){
   for(let i=finish>.01?4:0;i>=0;i--){
     draw(0,f-Math.round(i*9*finish),angle,zoom*(1-.065*i*finish-.06*finish),(.92-.46*i)*finish*widthFit,.028*i*finish-.025,[1,.73,.48,.28,.14][i])
   }
 }
 if(beginning<1)drawCloud(ctx,f,angle,zoom,gather,1-beginning)
 if(jointLight>.02)showTargets(ctx,f,angle,zoom,jointLight)
 lightPath(cycle)
}
const seqBox=$('#sequence'),stages=all('.sceneText article'),route=$('.rollout'),destinations=all('.rollout [data-stop]')
const names=['Noisy motion','Motion features','<strong>Actions · PD targets</strong>','Closed loop','Motion prediction']
const stops=[.24,1.41,2.5,3.03,5.23]
const storyTime=()=>seq*5.55
let chapter=-1,loopStart=0
const parts=['.input','.enter','.transform','.features','.policy','.actionsOut','.dynamics','.returnPath','.exit','.output'].map(q=>route.querySelector(q))
const runner=route.querySelector('.returnPath i')
function lightPath(cycle){
 const u=cycle%1
 const back=chapter===3&&cycle<2
 const selected=[[0,1],[2,3],[4,5],back?(u<.52?[5,6]:u<.81?[6,7]:[4,7]):[4,6,7],[1,2,3,4,5,6,7,8,9]][chapter]
 parts.forEach((e,i)=>e.classList.toggle('on',selected.includes(i)))
 const loc=clamp((u-.52)/.43)
 runner.style.left=(100*(1-clamp((loc-.17)/.66)))+'%'
 runner.style.top=(100*Math.min(1,loc/.17,(1-loc)/.17))+'%'
 runner.style.opacity=back&&!reduced&&loc>0&&loc<1?'1':'0'
}
function animateScene(){
 const r=seqBox.getBoundingClientRect(),header=$('.stickyScene').offsetHeight
 const offset=innerHeight-header
 const visible=r.top<innerHeight&&r.bottom>offset
 if(visible!==inStory){
  inStory=visible
  ;(visible?$('#methodSlot'):$('#heroSlot')).append(rig)
  surface.tabIndex=visible?-1:0
  if(!visible){showSolid(1);surface.setAttribute('aria-label',clips[current]?.prompt||'Simulated motion')}
 }
 if(visible){
  seq=clamp((offset-r.top)/(r.height-header))
  const t=storyTime()
  const i=t<1?0:t<2?1:t<3?2:t<4.5?3:4
  if(i!==chapter){
   chapter=i
   loopStart=performance.now()
   stages.forEach((a,n)=>a.classList.toggle('active',n===i))
   destinations.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stop===i)))
   route.classList.toggle('complete',i===4)
   $('#annotation').innerHTML=names[i]
  }
  surface.setAttribute('aria-label',$('#annotation').textContent+' illustration')
 }
 if(visible||scrollY<innerHeight*1.6)request()
}
destinations.forEach(el=>el.onclick=()=>{
 const scene=$('.stickyScene'),offset=innerHeight-scene.offsetHeight
 if(chapter===3&&el.dataset.stop==='3'){loopStart=performance.now();request()}
 scrollTo({top:scrollY+seqBox.getBoundingClientRect().top-offset+stops[+el.dataset.stop]/5.55*(seqBox.offsetHeight-scene.offsetHeight),behavior:reduced?'instant':'smooth'})
})
addEventListener('scroll',animateScene,{passive:true});addEventListener('resize',animateScene);new ResizeObserver(request).observe(rig)
document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=performance.now();request()}})
animateScene();boot()

