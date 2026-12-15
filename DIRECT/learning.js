// One scroll position and one set of keyboard-accessible controls per figure.
;(() => {
 const sheet = new Image()
 const superScene=$('#superScene'),renderLoss=createMotionView(superScene)
 let view=0,sceneTime=0
 let opened=false
 function paintSupervision(){if(opened)renderLoss(view,sceneTime,sheet)}
 new MutationObserver(paintSupervision).observe(superScene,{attributes:true,attributeFilter:['data-mesh']})
 sheet.onload=paintSupervision
 new ResizeObserver(paintSupervision).observe(superScene)
 sheet.src='media/strip-215.webp'

 // Illustrations of frame errors, layer features and bidirectional retrieval.
 const cells=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('')
 const rawLines=all('#rawPair > path'), rawDots=all('#rawPair circle'), errorBar=$('#rawPair g path')
 const ordinate=(x,j)=>40+23*Math.cos((x-6)*.068-j*.33)+j*12-5
 rawLines.forEach((line,j)=>line.setAttribute('d',cells(133,k=>(k?'L':'M')+(k+6)+' '+ordinate(k+6,j).toFixed(2))))
 $('#featurePairs').innerHTML=cells(2,j=>cells(12,i=>{
   const h=9+21*Math.abs(Math.sin(i*.82+.6+j*.15))
   return '<rect x="'+(7+i*11)+'" y="'+(j?45:37-h)+'" width="7" height="'+h+'" rx="2.5" fill="'+(j?'currentColor':'#a7afbc')+'"/>'
 }))
 $('#textPairs').innerHTML=cells(25,i=>{
   const x=i%5,y=Math.floor(i/5)
   return '<rect x="'+(34+x*16)+'" y="'+(3+y*16)+'" width="13" height="13" rx="3" fill="currentColor" opacity="'+(x===y?1:.08+.18*Math.sin(i*7)**2)+'"/>'
 })
 const losses=all('.lossChoices button')
 const bars=all('#featurePairs rect'), pairs=all('#textPairs rect')
 let chosen=0, lossTime=0
 function illustrate(i,t){
   if(i===0){
     const x=6+132*(t%3.4)/3.4
     errorBar.setAttribute('d','M'+x+' '+ordinate(x,0)+'V'+ordinate(x,1))
     rawDots.forEach((dot,j)=>{dot.setAttribute('cx',x);dot.setAttribute('cy',ordinate(x,j))})
   }else if(i===1){
     const phase=t*.78,layer=Math.floor(phase),blend=smooth((phase%1)*2)
     bars.forEach((bar,k)=>{
       const j=k>=12?1:0, x=k%12
       const height=l=>7+24*Math.abs(Math.sin(.77*x+.91*l+j*.25+.32*Math.cos(l+x)))
       const h=height(layer-1)*(1-blend)+height(layer)*blend
       bar.setAttribute('height',h)
       if(!j)bar.setAttribute('y',37-h)
       bar.setAttribute('opacity',.48+.52*Math.exp(-.16*(x-13*(phase%1))**2))
     })
   }else{
     // Scan the row (motion to text), then the column (text to motion).
     const phase=t*.75,base=Math.floor(phase)%5,local=phase%1
     pairs.forEach((cell,n)=>{
       const x=n%5,y=Math.floor(n/5),diag=x===y
       const scan=local<.5?y===base:x===base
       const opacity=diag?(x===base?1:.5):scan?.25+.56*Math.exp(-1.7*((local*2%1)*5-(local<.5?x:y))**2):.095
       cell.setAttribute('opacity',opacity)
       cell.setAttribute('fill',diag||scan?'currentColor':'#8699ad')
     })
   }
 }
 illustrate(0,1.1)
 function reveal(section,i) {
   all(section+' article').forEach((el,n)=>{
     el.classList.toggle('live',n===i)
     el.setAttribute('aria-hidden',n!==i)
   })
 }
 function loss(i){
   reveal('#objectives',i)
   chosen=i;lossTime=0
   superScene.setAttribute('aria-label',[
     'Predicted G1 jogging motion with a blue motion trail',
     'Prediction and reference pass through the same TMR motion encoder. The gray reference icon illustrates the input using the same jog replay.',
     'Separate TMR motion and text encoders produce embeddings for alignment'
   ][i])
   superScene.title=i===1?'The gray robot illustrates the reference input using the same jog replay.':''
   if(reduced){view=i;paintSupervision()}
   $('.lossFigure').dataset.view=i
   active(losses,i)
 }
 const modes=all('.inferenceTabs button'), execution=$('.execution'), track=$('.samplingTrack')
 let mode=-1, step=-1, geometry
 function inference(n){
   // 0..8 are virtual rollouts, 9 is the physical step, 10 is one-step inference.
   const single=n===10, physical=n>=9, index=single?0:n
   if(step===n)return
   if((step>=9)!==physical)geometry=null
   step=n
   if(mode!==Number(single)){
     mode=Number(single)
     reveal('#sampling',mode)
     active(modes,mode)
     execution.dataset.mode=single?'single':'multi'
     track.replaceChildren()
     for(let i=0;i<(single?1:10);i++){
       const b=document.createElement('button')
       b.setAttribute('aria-label','Step '+(i+1)+(single||i===9?' · Physical execution':' · World model rollout'))
       b.title=b.getAttribute('aria-label')
       b.onclick=()=>{sampler.go(single?10:i);inference(single?10:i);elapsed=0;setPlaying(!reduced&&(single||i===9))}
       track.append(b)
     }
   }
   Array.from(track.children).forEach((b,i)=>{
     b.setAttribute('aria-pressed',i===index)
     b.classList.toggle('done',i<index)
   })
   execution.classList.toggle('physical',physical)
   $('.stepNote').textContent='Step '+(index+1)+' of '+(single?1:10)+(physical?' · Physical execution':' · World model rollout')
   $('.sampleInput').textContent=index?'Text + noisy motion':'Text + noise'
   if(!reduced&&geometry===null&&execution.getBoundingClientRect().bottom>0){
     $('.environment b').animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:500})
   }
   $('.environment b').innerHTML=physical?'Simulator<br>or robot':'World<br>model'
   elapsed=0
   drawModels(execution,0)
   if(!running)clearFlow()
   $('.execution figcaption').textContent=single?'One Transformer pass. No world model. The action head runs at 50 Hz.':physical?'After nine world model rollouts, the action head switches to physical observations.':'The simulator has not advanced. The next rollout starts from the same initial state.'
 }
 function story(id,stops,draw){
   const box=$(id), pin=box.querySelector('.lessonPin')
   let shown=-1
   const position=()=>{
     const distance=box.offsetHeight-pin.offsetHeight
     const offset=box.getBoundingClientRect().top-parseFloat(getComputedStyle(pin).top||0)
     return {distance,offset}
   }
   function show(n){if(shown!==n){draw(n,shown);shown=n}}
   function update(){
     const {distance,offset}=position()
     if(distance<=0)return
     const t=clamp(-offset/distance)
     let i=0
     while(i+1<stops.length && t>=(stops[i]+stops[i+1])/2)i++
     show(i)
   }
   function go(i){
     const {distance,offset}=position()
     if(distance>0)scrollTo({top:scrollY+offset+distance*stops[i],behavior:'instant'})
     show(i)
   }
   show(0)
   return {update,go}
 }
 const renderers=new WeakMap()
 function drawModels(root,t){
   for(const canvas of root.querySelectorAll('canvas[data-object]')){
     if(!renderers.has(canvas))renderers.set(canvas,createMotionView(canvas))
     renderers.get(canvas)(canvas.dataset.object,t,sheet)
   }
 }
 const nodes=all('.pipelineRow > span'),dot=$('.flowDot'),playButton=$('#playSteps')
 let running=!reduced,elapsed=0,visibleLoss=false,visibleExecution=false,visibleModels=false,modelTime=0
 const sequenceModels=$('#sequence .composite')
 new ResizeObserver(()=>{if(visibleModels)drawModels(sequenceModels,modelTime)}).observe(sequenceModels)
 const training=story('#objectives',[.10,.5,.90],loss)
 const sampler=story('#sampling',[.04,.09,.14,.19,.24,.29,.34,.39,.44,.57,.87],(n,previous)=>{
   // Forward scrolling never rewinds a rollout that has advanced on its own.
   if(n>previous && n<step)return
   inference(n)
 })
 losses.forEach((b,i)=>b.onclick=()=>training.go(i))
 modes.forEach((b,i)=>b.onclick=()=>{
   const n=i?10:0
   sampler.go(n);inference(n);elapsed=0;setPlaying(!reduced)
 })

 // The Transformer runs once per diffusion step. Only the action/observation
 // path repeats inside that step. The diagram uses a slowed schematic clock.
 function clearFlow(){
   dot.style.display='none'
   nodes.forEach(node=>node.classList.remove('lit'))
 }
 const machine=$('.machine'),feedback=$('.noiseLoop')
 function measure(){
   const m=machine.getBoundingClientRect()
   const [a,b,c]=nodes.map(node=>{
     const r=node.getBoundingClientRect()
     return {x:r.x+r.width/2-m.x,l:r.left-m.left,r:r.right-m.left,y:r.y+node.querySelector("canvas").offsetHeight/2-m.y,top:r.top-m.top,bottom:r.bottom-m.top}
   })
   const f=feedback.getBoundingClientRect()
   geometry={a,b,c,bottom:m.height-1,top:f.y-m.y+1,left:f.left-m.left}
 }
 new ResizeObserver(()=>{geometry=null}).observe(machine)
 function signal(t){
   if(!geometry)measure()
   const {a,b,c,bottom,top,left}=geometry
   let x,y,lit=-1
   if(t<.18)lit=0
   else if(t<.39){
     x=a.r+(b.l-a.r)*(t-.18)/.21;y=a.y
   }else if(step<9&&t>=3.39){
     const p=(t-3.39)/.75
     if(p<.24){x=c.x;y=c.top+(top-c.top)*p/.24}
     else{x=c.x+(left-c.x)*(p-.24)/.76;y=top}
   }else{
     const p=step>=9?((t-.39)%1.45)/1.45:((t-.39)%1)
     if(p<.12)lit=1
     else if(p<.32){x=b.r+(c.l-b.r)*(p-.12)/.2;y=b.y}
     else if(p<.47)lit=2
     else if(p<.59){x=c.x;y=c.bottom+(bottom-c.bottom)*(p-.47)/.12}
     else if(p<.88){x=c.x+(b.x-c.x)*(p-.59)/.29;y=bottom}
     else{x=b.x;y=bottom+(b.bottom-bottom)*(p-.88)/.12}
   }
   nodes.forEach((node,n)=>node.classList.toggle('lit',n===lit))
   dot.style.display=lit===-1?'block':'none'
   if(lit===-1){dot.style.left=x+'px';dot.style.top=y+'px'}
 }
 let next=0,prevTime=0
 function schedule(){
   if(!next&&!document.hidden&&(((visibleModels||visibleLoss)&&!reduced)||(visibleExecution&&running)))next=requestAnimationFrame(tick)
 }
 function tick(time){
   next=0
   const dt=Math.min((time-prevTime)/1000,.062)
   if(dt>=.025){
     prevTime=time
     if(visibleModels&&!reduced)drawModels(sequenceModels,modelTime+=dt)
     if(visibleLoss&&!reduced){
       const diff=chosen-view
       view=Math.abs(diff)<.002?chosen:view+Math.sign(diff)*Math.min(Math.abs(diff),dt*1.24)
       sceneTime+=dt
       paintSupervision()
       illustrate(chosen,lossTime+=dt)
     }
     if(visibleExecution&&running){
       elapsed+=dt
       if(step<9&&elapsed>=4.14)inference(step+1)
       // At step ten, keep the physical feedback loop playing until navigation.
       signal(elapsed)
       drawModels(execution,elapsed)
     }
   }
   schedule()
 }
 function setPlaying(v){
   running=v
   icon(playButton,v,'inference animation')
   schedule()
 }
 playButton.onclick=()=>setPlaying(!running)
 setPlaying(running)
 const observe=new IntersectionObserver(entries=>{
   for(const e of entries){
     if(e.target===execution)visibleExecution=e.intersectionRatio>=.45
     else if(e.target===sequenceModels){visibleModels=e.isIntersecting;if(visibleModels)drawModels(sequenceModels,modelTime)}
     else {visibleLoss=e.isIntersecting;if(visibleLoss){opened=true;paintSupervision()}}
   }
   schedule()
 },{threshold:[0,.45]})
 observe.observe(execution)
 observe.observe(sequenceModels)
 observe.observe($('.lossFigure'))
 document.addEventListener('visibilitychange',schedule)

 function update(){
   training.update()
   updateStory.update()
   sampler.update()
 }
 // Scrolling selects the update. Its model and gradient animation plays independently.
 const alternator=$('#alternator'), lane=$('.modelLane'), toggles=all('.updateTabs button')
 const routes=[
   [['robot','Physics<br>simulator'],['buffer','Replay<br>buffer'],['world','World<br>model','trained'],['losses','World model<br>loss']],
   [['transformer','Denoising<br>Transformer','trained'],['head','Action<br>head','trained'],['world','World<br>model','fixed'],['losses','Motion<br>losses']]
 ]
 function setUpdate(i){
   const world=lane.querySelector('canvas[data-object="world"]')?.parentElement
   const animate=world&&!reduced&&alternator.getBoundingClientRect().bottom>0&&alternator.getBoundingClientRect().top<innerHeight
   const forward=i===1, direction=forward?1:-1
   const easing='cubic-bezier(.23,.81,.22,1)'
   const old=lane.parentElement.querySelector('.departing')
   old?.remove()
   if(animate){
     const departing=document.createElement('div')
     departing.className='modelLane departing'
     departing.setAttribute('aria-hidden','true')
     const previous=Array.from(lane.children)
     for(const index of [0,2]){
       const node=previous[index]
       node.style.gridColumn=String(index+1)
       departing.append(node)
     }
     lane.after(departing)
     const out=departing.animate([{opacity:1,transform:'none'},
       {opacity:0,transform:'translate3d('+(-direction*8)+'%,-10%,0) scale(.87)'}],
       {duration:250,easing:'ease-out',fill:'forwards'})
     out.onfinish=()=>departing.remove()
   }
   active(toggles,i)
   alternator.dataset.phase=i
   all('.updateCopy article').forEach((el,k)=>{el.setAttribute('aria-hidden',i!==k)})
   const blocks=routes[i].map(([type,label,role])=>{
     if(type==='world'&&world){world.className=role;return world}
     const node=document.createElement('div')
     node.className=role||''
     node.innerHTML='<canvas data-object="'+type+'"></canvas>'+label
     return node
   })
   lane.replaceChildren(...blocks.flatMap((node,k)=>k?[document.createElement('i'),node]:[node]))
   if(animate){
     blocks.forEach((node,k)=>{
       node.getAnimations().filter(a=>a.id==='shiftWorld').forEach(a=>a.cancel())
       if(k===2){
         node.animate([{transform:'none'},{transform:'translateX('+direction*9+'%) scale(1.07)',offset:.38},{transform:'none'}],{id:"shiftWorld",duration:810,easing})
       }else{
         const distance=k===3?0:direction*(k===0?54:30)
         node.animate([{opacity:0,transform:'translate3d('+distance+'%,12%,0) scale(.84)'},{opacity:1,transform:'none'}],
           {duration:630,delay:k===3?120:165+(forward?1-k:k)*95,easing,fill:'backwards'})
       }
     })
     lane.querySelectorAll('i').forEach(edge=>edge.animate([{opacity:0},{opacity:1}],{duration:340,delay:320,fill:'backwards'}))
   }
   $('.backEdge span').textContent=i?'Gradients through the frozen world model':'Gradient'
   drawModels(lane,1)
 }
 const updateStory=story('#updateStory',[.18,.82],setUpdate)
 function automatic(host,button,name,draw){
   let playing=!reduced,seen=false,stamp=0,handle=0,seconds=0
   const resume=()=>{if(!handle&&seen&&playing&&!document.hidden)handle=requestAnimationFrame(frame)}
   function frame(now){
     handle=0
     if(!playing||!seen||document.hidden)return
     const dt=(now-stamp)/1000
     if(dt>=1/30){seconds+=Math.min(dt,.08);stamp=now;draw(seconds)}
     resume()
   }
   function run(value){
     playing=value
     icon(button,value,name)
     host.classList.toggle('paused',!value)
     resume()
   }
   run(playing)
   button.onclick=()=>run(!playing)
   new IntersectionObserver(([entry])=>{
     seen=entry.isIntersecting
     if(seen){draw(seconds);resume()}
   }).observe(host)
   new ResizeObserver(()=>{if(seen)draw(seconds)}).observe(host)
   document.addEventListener('visibilitychange',resume)
 }
 automatic(alternator,$('#playUpdates'),'training animation',t=>{
   drawModels(lane,t)
   alternator.style.setProperty('--travel',clamp((t%4/4-.61)/.36))
 })
 toggles.forEach((button,i)=>button.onclick=()=>updateStory.go(i))

 // A schematic projection of two populations. No point in one population
 // is paired with a specific point in the other.
 const cloud=$('#clouds'), context=cloud.getContext('2d')
 let seed=73
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const samples=Array.from({length:628},(_,i)=>{
   const a=random()*Math.PI*2,r=Math.min(2.65,Math.sqrt(-2*Math.log(1-random())))
   return {x:r*Math.cos(a),y:r*Math.sin(a),z:random()-.5,j:i%3,ref:i%2===1}
 })
 function clouds(t){
   const w=cloud.clientWidth,h=cloud.clientHeight,dpr=Math.max(1.5,Math.min(devicePixelRatio,2))
   if(!w||!h)return
   if(cloud.width!==Math.round(w*dpr)||cloud.height!==Math.round(h*dpr)){
     cloud.width=Math.round(w*dpr);cloud.height=Math.round(h*dpr)
   }
   const c=context
   c.setTransform(w*dpr/600,0,0,h*dpr/258,0,0);c.clearRect(0,0,600,258)
   const u=t%9, progress=reduced?.68:smooth((u-.65)/6.3)
   const opacity=Math.min(1,Math.min(u,9-u)*2.7)
   const points=[]
   for(const {x,y,z,j,ref} of samples){
     const f=ref?1:progress
     const [tx,ty,theta]=[[228,103,-.45],[351,169,.24],[436,80,-.46]][j]
     const [sx,sy,turn]=[[102,169,.47],[178,80,-.4],[331,106,.75]][j]
     const a=theta*f+turn*(1-f), dx=x*(36+8*j),dy=y*(20+3*j)
     const cx=sx+(tx-sx)*f,cy=sy+(ty-sy)*f
     // Orbit both embedding populations with the same shallow perspective.
     const angle=.23*Math.sin(t*.72),tilt=.17*Math.cos(.59*t)
     const px=cx-300+dx*Math.cos(a)-dy*Math.sin(a)
     const py=cy-129+dy*Math.cos(a)+dx*Math.sin(a)
     const pz=z*115+(j-1)*26
     const depth=(pz*Math.cos(angle)-px*Math.sin(angle))*Math.cos(tilt)+py*Math.sin(tilt)
     const perspective=980/(980-depth)
     const X=300+.892*(px*Math.cos(angle)+pz*Math.sin(angle))*perspective
     const Y=129+.74*(py*Math.cos(tilt)-pz*Math.sin(tilt))*perspective
     points.push({X,Y,z:clamp(depth/154,-.62,.62),ref})
   }
   points.sort((a,b)=>a.z-b.z)
   // Smooth density contours are derived from the same samples as the dots.
   for(const ref of [true,false]){
     const field=new Float32Array(101*44)
     for(const p of points)if(p.ref===ref){
       const px=p.X/6,py=p.Y/6
       for(let j=Math.max(0,Math.floor(py)-9);j<=Math.min(43,Math.ceil(py)+9);j++)
         for(let i=Math.max(0,Math.floor(px)-9);i<=Math.min(100,Math.ceil(px)+9);i++)
           field[j*101+i]+=Math.exp(-((i-px)**2+(j-py)**2)/20)
     }
     c.strokeStyle=ref?'#74869e':'#0071e3'
     c.lineWidth=1.35
     for(const level of [3.4,11,21]){
       c.globalAlpha=(ref?1:opacity)*(level===3.4?.42:.27)
       c.beginPath()
       for(let j=0;j<43;j++)for(let i=0;i<100;i++){
         const k=j*101+i,A=field[k],B=field[k+1],C=field[k+102],D=field[k+101]
         if(Math.min(A,B,C,D)>level||Math.max(A,B,C,D)<level)continue
         let start=true
         const edge=(x,y)=>{if(start)c.moveTo(6*(i+x),6*(j+y));else c.lineTo(6*(i+x),6*(j+y));start=!start}
         if((A>level)!==(B>level))edge((level-A)/(B-A),0)
         if((B>level)!==(C>level))edge(1,(level-B)/(C-B))
         if((C>level)!==(D>level))edge((level-D)/(C-D),1)
         if((D>level)!==(A>level))edge(0,(level-A)/(D-A))
       }
       c.stroke()
     }
     c.fillStyle=ref?'#64758e':'#0071e3'
     for(const {X,Y,z,ref:isTarget} of points)if(ref===isTarget){
       c.globalAlpha=(ref?.77:opacity)*clamp(.65+.78*z)
       c.beginPath();c.arc(X,Y,(w<450?2.65:2.15)+2.15*z,0,2*Math.PI);c.fill()
     }
   }
   c.globalAlpha=1
 }
 const rdmPairs=$('#rdmPairs')
 rdmPairs.innerHTML=cells(25,i=>'<rect x="'+(3+16*(i%5))+'" y="'+(3+16*Math.floor(i/5))+'" width="13" height="13" rx="3" fill="#0071e3"/>')
 const tiles=Array.from(rdmPairs.children)
 automatic($('.distribution'),$('#playClouds'),'distribution animation',t=>{
   drawModels($('.distribution'),t)
   clouds(t+.52)
   const cursor=t*5/9, row=Math.floor(cursor)%5
   tiles.forEach((cell,i)=>{
     const x=i%5,y=Math.floor(i/5),paired=x===y
     const scan=cursor%1<.5?y===row:x===row
     cell.setAttribute('opacity',paired?(x===row?1:.64):scan?.28:.07)
   })
 })

 update()
 addEventListener('scroll',update,{passive:true})
 addEventListener('resize',update)
 addEventListener('pageshow',update)
})()
