const navLinks=all('nav a'),links=navLinks.map(a=>$(a.hash)),headerHeight=()=>$('header').offsetHeight
function toggleMenu(open){$('nav').classList.toggle('open',open);$('.menu').setAttribute('aria-expanded',open)}
$('.menu').onclick=()=>toggleMenu(!$('nav').classList.contains('open'))
navLinks.forEach(a=>a.onclick=()=>toggleMenu(false))
function active(buttons,i){buttons.forEach((b,n)=>{b.classList.toggle('active',n===i);b.setAttribute('aria-pressed',n===i)})}
function tabs(selector,fn){
 const buttons=all(selector+' button'),select=i=>{active(buttons,i);fn(i)}
 buttons.forEach((b,i)=>b.onclick=()=>select(i));select(0);return select
}
function progress(){
 const h=innerHeight
 let i=links.reduce((n,el,j)=>el.getBoundingClientRect().top<h*.37?j:n,-1)
 if(scrollY+h>=document.documentElement.scrollHeight-5)i=links.length-1
 navLinks.forEach((a,j)=>a.classList.toggle('here',i===j))
 $('header').classList.toggle('scrolled',scrollY>12)
}
addEventListener('scroll',progress,{passive:true});addEventListener('resize',progress);progress()
const entrances=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){e.target.classList.add('entered');entrances.unobserve(e.target)}
},{rootMargin:'0px 0px -5% 0px'})
if(!reduced)all('.reading>*,.distribution,.heading,.chartBlock,.curveBlock,.showcase,.trackingStats,.citeHead,pre').forEach(el=>{
 el.classList.add('appear');entrances.observe(el)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false)})
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggleMenu(false)})
// Keep score sources separate. G1 uses raw FID, SOMA uses normalized FID.
;(()=>{
 const methods=['KIMODO + SONIC','UniPhys* (state–action)','DIRECT · 10 steps','DIRECT + Motion RDM · 1 step']
 const somatic=['KIMODO + SOMA tracker',...methods.slice(1)]
 const g1Scores=[[[88.3,67.8,88.8,92],[302.7,370.8,297,295.6]],[[86.2,69.4,86.3,87.3],[46.2,52,44.6,47]],[[88.2,66.3,94.7,97.2],[205.4,275.8,159.6,156.6]]]
 function bars(id,names,values,unit=false){
   $(id).innerHTML=values.map((series,j)=>{
     const scale=j?Math.max(...series):100
     return '<div class="metric"><h4>'+(j?(unit?'FID<sub>unit</sub> ↓':'FID ↓'):'R@3 ↑')+'</h4>'+series.map((v,n)=>
       '<div class="score"><span>'+names[n]+'</span><strong>'+v.toFixed(j&&unit?3:1)+(j?'':'%')+'</strong></div><div class="bar"><i style="width:'+100*v/scale+'%"></i></div>'
     ).join('')+'</div>'
   }).join('')
 }
 tabs('.metricTabs',i=>bars('#g1Scores',methods,g1Scores[i]))
 bars('#somaScores',somatic,[[92.9,76.8,93.5,93.7],[.196,.466,.197,.201]],true)

 // Paper Figure 8, 10k through 50k updates.
 const trends=[
   {label:'FID ↓',min:100,max:500,step:100,raw:[492.9,312.9,253.7,221.4,252.9],direct:[252.3,188,163.6,161.2,159.6],end:2,mark:'≈3× faster'},
   {label:'Whole-set R@3 ↑',min:30,max:70,step:10,raw:[29.3,37,37.8,38.5,45.3],direct:[49.5,62.1,63.8,66.9,64.5],end:4,mark:'≥5× faster'}
 ]
 const keys=['raw','direct'],x=i=>48+100*i
 $('#curves').innerHTML=trends.map((t,n)=>{
   const y=v=>24+182*(t.max-v)/(t.max-t.min)
   let svg=''
   for(let v=t.min;v<=t.max;v+=t.step){
     svg+='<path class="rule" d="M48 '+y(v)+'h400"/><text x="35" y="'+(y(v)+5)+'" text-anchor="end">'+v+(n?'%':'')+'</text>'
   }
   svg+='<defs><clipPath id="reveal-'+n+'"><rect class="curveClip" width="56" height="235"/></clipPath></defs><g clip-path="url(#reveal-'+n+')">'
   for(const k of keys){
     svg+='<g class="'+k+'"><polyline points="'+t[k].map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>'
     svg+=t[k].map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3.8" data-index="'+i+'"/>').join('')+'</g>'
   }
   svg+='</g>'
   const mid=(x(0)+x(t.end))/2
   svg+='<g class="speedMark" transform="translate(0 '+y(t.direct[0])+')"><path d="M'+(x(t.end)-11)+' 0H'+(mid+53)+' M'+(mid-53)+' 0H61m6 -4l-6 4 6 4"/><text x="'+mid+'" y="5" text-anchor="middle">'+t.mark+'</text></g>'
   for(let i=0;i<5;i++){
     svg+='<text text-anchor="middle" x="'+x(i)+'" y="239">'+(i+1)*10+'k</text>'
     svg+='<rect data-check="'+i+'" x="'+(x(i)-48)+'" width="98" height="252" fill="transparent"/>'
   }
   return '<figure><h4>'+t.label+'</h4><svg viewBox="0 0 482 250" role="img" aria-label="'+t.label+' by training iteration, raw motion only and DIRECT">'+svg+'</svg><div class="curveValues"></div></figure>'
 }).join('')
 const checks=all('.checkpointTabs button')
 function point(i){
    active(checks,i)
    all('#curves circle').forEach(c=>c.setAttribute('r',Number(c.dataset.index)===i?6:3.8))
    all('.curveValues').forEach((el,j)=>el.innerHTML=keys.map(k=>'<span class="'+k+'">'+(k==='raw'?'Raw':'DIRECT')+' <b>'+trends[j][k][i].toFixed(1)+(j?'%':'')+'</b></span>').join(''))
 }
let checkpoint=0,chartTime=0
 const advanceChart=clockFor($('#curves'),dt=>{
   chartTime+=dt
   const next=Math.min(4,Math.floor(chartTime/1.3))
   if(next!==checkpoint)selectPoint(next)
   if(next===4)advanceChart(false)
 },.32)
 function selectPoint(i){
   checkpoint=i
   point(i)
   all('#curves .curveClip').forEach(r=>r.style.width=(x(i)+8)+'px')
   all('#curves .speedMark').forEach((g,j)=>g.style.opacity=i>=trends[j].end?1:0)
 }
 function manual(i){
   advanceChart(false)
   selectPoint(i)
 }
 checks.forEach((btn,i)=>btn.onclick=()=>manual(i))
 all('[data-check]').forEach(r=>r.onclick=()=>manual(+r.dataset.check))
 $('#replayCurve').onclick=()=>{chartTime=0;selectPoint(0);advanceChart(true)}
 selectPoint(reduced?4:0)
 advanceChart(!reduced)

 const comparisons=[
   {id:'rep',names:['Raw motion supervision only · 10 steps','DIRECT · 10 steps'],fid:[378.3,297],r:[75.2,88.8]},
   {id:'raw',names:['Raw motion supervision only · 1 step','Raw motion + Motion RDM · 1 step'],fid:[824.6,353.6],r:[56.9,82.6]},
   {id:'rdm',names:['DIRECT · 1 step','DIRECT + Motion RDM · 1 step'],fid:[322.3,295.6],r:[91.8,92]}
 ]
// Galleries without selected clips use the same layout.
 const placeholder='<div class="placeholder" role="img" aria-label="Video placeholder"><svg viewBox="0 0 36 28" aria-hidden="true"><rect x="2" y="2" width="32" height="24" rx="5"/><path d="M15 9l8 5-8 5Z"/></svg></div>'
 const grid=names=>'<div class="videoGrid" data-cols="'+names.length+'" style="--cols:'+names.length+'">'+names.map(label=>
   '<figure>'+placeholder+'<figcaption>'+label+'</figcaption></figure>'
 ).join('')+'</div>'
 function gallery(id,labels){
   const el=$('[data-gallery="'+id+'"]')
   const examples = motionExamples[id]
   const rows = Array.from({length:id==='g1'?examples.length:9}, (_, n) => {
     const example = examples?.[n]
     const prompt = example ? (example.emphasis||[]).reduce((text,term)=>text.replace(term,'<strong>'+term+'</strong>'),example.prompt) : 'Prompt '+String(n+1).padStart(2,'0')
     return '<div class="pairRow"><p>'+prompt+'</p>'+grid(labels)+'</div>'
   })
   el.innerHTML=rows.slice(0,3).join('')+'<div hidden id="more-'+id+'">'+rows.slice(3).join('')+'</div><button class="moreClips" aria-expanded="false" aria-controls="more-'+id+'"><span>Show more</span><svg class="icon"><use href="#i-switch"/></svg></button>'
   const btn=el.querySelector('button'),more=el.querySelector('[hidden]')
   if (examples) attachReplays(el, examples)
   btn.onclick=()=>{
     more.hidden=!more.hidden
     btn.setAttribute('aria-expanded',String(!more.hidden))
     btn.querySelector('span').textContent=more.hidden?'Show more':'Show less'
     if(more.hidden)btn.scrollIntoView({block:'center',behavior:'instant'})
   }
 }
 gallery('g1',[methods[0],methods[1],methods[3]])
 gallery('soma',[somatic[0],somatic[1],methods[3]])
 const tracking=$('[data-gallery="tracking"]')
 const tracked=[35,4710,1229].map(id=>({id,models:['g1_reference'],overlay:'g1_track'}))
 tracking.innerHTML='<div class="trackKey">Reference <span>DIRECT tracking</span></div><div class="trackTriplet">'+tracked.map(()=>'<div class="pairRow"><figure><div class="replayScene"></div></figure></div>').join('')+'</div>'
 attachReplays(tracking,tracked)

 
 // A clock runs only while its own section is visible.
 function clockFor(el,onFrame,threshold=.25){
   let visible=false,enabled=false,raf=0,last=0
   function step(now){
     raf=0
     const dt=last?Math.min(.15,(now-last)/1000):0
     last=now
     onFrame(dt)
     sync()
   }
   function sync(){
     if(!visible||!enabled||document.hidden){cancelAnimationFrame(raf);raf=last=0}
     else if(!raf)raf=requestAnimationFrame(step)
   }
   new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=threshold;sync()},{threshold:[0,threshold]}).observe(el)
   document.addEventListener('visibilitychange',sync)
   return on=>{enabled=on;sync()}
 }
 const real=$('[data-gallery="real"]')
 const prompts=[
  ['Cheering','A person is raising their right arm, then cheering by waving their right hand, before lowering it and returning to a balanced stance.'],
  ['Walking','A person walks forward in a steady pace and then comes to a full stop.'],
  ['Dancing','A person performs a dance by shifting their bent knees laterally, twisting and raising their arms before gaining an upright stance.'],
  ['Pointing','The person dances in a hip-hop style, pointing in the left and right directions and standing straight.'],
  ['Squatting','A person maintains a crouched position with their right leg forward, making slight movements with their forearms.'],
  ['Injured Turn','A person with an injured torso slowly turns back over their right shoulder and stands swaying naturally in pain, facing the back diagonal right.'],
  ['Shadowboxing','A person is shadowboxing rapidly before returning to an upright standing stance.']
 ]
 const runs=[[2633, 239], [248, 250], [243, 2638], [241, 2636], [245, 2640], [2642, 2641], [251, 252]]
 real.innerHTML='<div class="trialChoices"><div class="tabs trialTabs" role="group" aria-label="Deployment prompt">'+prompts.map(([title])=>'<button>'+title+'</button>').join('')+'</div><button class="circle trialPlay" type="button"><svg class="icon"><use href="#i-play"/></svg></button></div><p class="trialPrompt"></p><div class="trialStage">'+runs.map((pair,i)=>'<div hidden data-take="'+i+'"><div class="trialPair">'+pair.map((id,j)=>'<video muted playsinline preload="none" aria-label="Run '+(j+1)+'" data-file="media/real/'+String(id).padStart(4,'0')+'.mp4?v=45"></video>').join('')+'</div></div>').join('')+'</div><div class="trialProgress"><i></i></div>'
 const trialGroups=all('[data-take]'),trialButtons=all('.trialTabs button'),playTrials=$('.trialPlay')
 let trial=0,autoplay=!reduced,visible=false
 const current=()=>Array.from(trialGroups[trial].querySelectorAll('video'))
 function sync(){
   const on=visible && autoplay && !document.hidden
   for(const v of current()){
     if(visible&&!v.hasAttribute('src')){v.src=v.dataset.file;v.preload='auto';v.muted=true}
     if(!on)v.pause()
     else if(!v.ended)v.play().catch(e=>{if(e.name==='NotAllowedError')toggleTrials(false)})
   }
   icon(playTrials,autoplay,'deployment carousel')
 }
 function selectTrial(i){
   current().forEach(v=>{v.pause();if(v.readyState)v.currentTime=0})
   trial=i
   active(trialButtons,i)
   trialGroups.forEach((el,j)=>{el.hidden=j!==i})
   $('.trialPrompt').textContent='“'+prompts[i][1]+'”'
   $('.trialProgress i').style.transform='scaleX(0)'
   sync()
 }
 function toggleTrials(on){autoplay=on;sync()}
 all('.trialPair video').forEach(v=>{
   v.ontimeupdate=()=>{
     if(v.closest('[data-take]').hidden)return
     const ratio=Math.min(...current().map(m=>m.currentTime/m.duration||0))
     $('.trialProgress i').style.transform='scaleX('+ratio+')'
   }
   v.onended=()=>{if(autoplay&&current().every(m=>m.ended))selectTrial((trial+1)%prompts.length)}
   v.onclick=()=>toggleTrials(!autoplay)
   v.onerror=()=>{v.controls=true}
 })
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.08}).observe(real)
 document.addEventListener('visibilitychange',sync)
 playTrials.onclick=()=>toggleTrials(!autoplay)
 trialButtons.forEach((btn,i)=>btn.onclick=()=>{autoplay=true;selectTrial(i)})
 selectTrial(0)

// Demonstrate the noise boundary, then keep the synchronized tracking example running.
 const zero=$('.zeroDemo'),level=$('#noiseLevel'),playZero=$('#playZero')
 const drawZero=createMotionView($('#zeroMesh')),drawComposite=createMotionView($('#zeroModel'))
 let zeroTime=0,noiseTime=reduced?7:0,noisy=reduced?0:1,animating=!reduced,manualNoise=false
 function paintZero(){
   const value=Math.round(noisy*100)
   level.value=value
   fill(level,value/100)
   $('#noiseReadout').textContent=(value/100).toFixed(2)
   $('#noiseName').textContent=value===0?'Clean reference':value===100?'Pure noise':'Noisy motion'
   $('#targetName').textContent=value===0?'Tracked motion':'Generated motion'
   drawZero(zeroTime,noisy)
   drawComposite('composite',zeroTime)
 }
 let acc=0
 const runZero=clockFor(zero,dt=>{
   acc+=dt
   if(acc<1/30)return
   zeroTime+=acc;noiseTime+=acc;acc=0
   if(!manualNoise)noisy=1-smooth((noiseTime-1.4)/5.2)
   paintZero()
 })
 function animateZero(on){
   animating=on;icon(playZero,on,'tracking illustration');runZero(on)
 }
 level.oninput=()=>{manualNoise=true;noisy=Number(level.value)/100;paintZero()}
 playZero.onclick=()=>animateZero(!animating)
 $('#replayZero').onclick=()=>{
   manualNoise=false;noiseTime=0;noisy=1
   paintZero();animateZero(true)
 }
 new ResizeObserver(paintZero).observe(zero)
 new MutationObserver(paintZero).observe($('#zeroMesh'),{attributes:true,attributeFilter:['data-mesh']})
 animateZero(animating)

 comparisons.forEach(c=>gallery(c.id,c.names))
 tabs('.studyTabs',i=>{
   const c=comparisons[i]
   comparisons.forEach((v,j)=>$('[data-gallery="'+v.id+'"]').hidden=i!==j)
   const delta=(name,arr,unit='')=>'<div><strong>'+name+'</strong>'+arr[0].toFixed(1)+unit+' <span>→ '+arr[1].toFixed(1)+unit+'</span></div>'
   $('#studyDelta').innerHTML=delta('R@3 ↑',c.r,'%')+delta('FID ↓',c.fid)
 })
})()

$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#bib').textContent);$('#copy').textContent='Copied'}catch{window.getSelection().selectAllChildren($('#bib'));$('#copy').textContent='Text selected'}setTimeout(()=>$('#copy').textContent='Copy BibTeX',2000)}

;(()=>{
 const index=document.getElementById('readingIndex')
 const links=Array.from(index.querySelectorAll('a'))
 const targets=links.map(a=>document.querySelector(a.hash))
 let active=-1,queued=false
 function update(){
   queued=false
   if(!index.offsetWidth)return
   let n=0
   targets.forEach((el,i)=>{if(el.getBoundingClientRect().top<=innerHeight*.34)n=i})
   if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)n=links.length-1
   if(active===n)return
   links[active]?.removeAttribute('aria-current')
   links[n].setAttribute('aria-current','location')
   index.querySelector('span').textContent=String(n+1).padStart(2,'0')
   active=n
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update)}}
 addEventListener('scroll',schedule,{passive:true})
 addEventListener('resize',schedule)
 addEventListener('load',schedule)
 update()
})()
