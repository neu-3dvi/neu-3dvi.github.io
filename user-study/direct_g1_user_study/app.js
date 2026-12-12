const SUBMIT_ENDPOINT = "https://script.google.com/macros/s/AKfycbxSHPxHhCnRNK3djlGVhOpDrM6jssZDvR2dnDVmGCUcJy2033W5FLKBzn_WhGwcGXoSYQ/exec";
const app = document.getElementById("app");
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const count = 3;
const labels = ["A","B","C"];
const key = "direct_g1_v2_study";
const session = JSON.parse(localStorage.getItem(key) || "null") || {
  participantId: crypto.randomUUID(), index:0, answers:{}, started:false, complete:false
};
let part, items, study, cancelPlayback = () => {}, rate = 1;
function save(){localStorage.setItem(key,JSON.stringify(session))}
function hashSeed(text) {
  let value = 2166136261;
  for (const char of text) {
    value ^= char.charCodeAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function deterministicShuffle(items, seedText) {
  let seed = hashSeed(seedText);
  const result = items.slice();
  const random = () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}


function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[character]);
}


function intro(){
 cancelPlayback();
 app.innerHTML = `<article class="intro">
 <div class="eyebrow">${items.length} questions &nbsp;·&nbsp; ${count} videos per question</div>
 <h1>Compare humanoid motions</h1>
 <p>Each question shows the same robot performing motions generated from one description. Watch the videos together and choose one for each of the two questions.</p>
 ${part.metrics.map((metric,i)=>`<h2>${i+1}. ${escapeHtml(metric.title)}</h2><p>${escapeHtml(metric.help)}</p>`).join("")}
 <p>You may choose the same video for both questions. You can replay the videos and change your answers before finishing.</p>
 <footer><p class="notes">The order of A, B and C is randomized for each question. Your progress is saved in this browser. When you submit, your choices and a random participant ID will be saved to a private Google Sheet.</p>
 <button class="primary" id="start">${session.started ? "Resume study" : "I consent and want to start"}</button></footer></article>`;
 $("start").onclick=()=>{session.started=true;save();render()};
}
function complete(q){return part.metrics.every(m=>labels.includes(session.answers[q.id]?.[m.key]))}
function render(){
 cancelPlayback();
 const q=items[session.index], num=session.index+1;
 const ans=session.answers[q.id] ||= {};
 app.style.setProperty("--n",count);
 const cards=q.order.map((m,i)=>`<figure class="video-card"><video aria-label="Video ${labels[i]}" src="${escapeHtml(q.videos[m])}" playsinline preload="auto" muted disablepictureinpicture></video><figcaption class="video-label">${labels[i]}</figcaption></figure>`).join("");
 const metrics=part.metrics.map((m,i)=>`<fieldset>
 <legend><span>${i+1}</span> ${escapeHtml(m.title)}</legend><p class="metric-help">${escapeHtml(m.help)}</p>
 <div class="choice-grid">${labels.map(l=>`<label class="choice"><input type="radio" name="${m.key}" value="${l}" aria-label="Video ${l}" ${ans[m.key]===l?"checked":""}><b><span>Video </span>${l}</b></label>`).join("")}</div>
 </fieldset>`).join("");
 app.innerHTML=`<div class="progress"><strong>Question ${num} of ${items.length}</strong><div class="progress-track"><div class="progress-fill" style="width:${100*num/items.length}%"></div></div><span class="muted" id="answered"></span></div>
 <h1 class="prompt"><small>Prompt</small>${escapeHtml(q.prompt)}</h1>
 <div class="video-grid ${count===4?"four":""}">${cards}</div>
 <div class="transport"><button class="primary" id="play">Play all</button><button id="restart">Restart all</button>
 <input type="range" id="seek" aria-label="Playback position" value="0" min="0" max="${q.frames/25}" step="0.04">
 <span class="time" id="time"></span>
 <select id="rate" aria-label="Playback speed"><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1">1×</option></select></div>
 <p id="error" class="error" role="alert"></p>
 <div class="metrics">${metrics}</div>
 <div class="controls"><button id="back" ${num===1?"disabled":""}>Previous</button><p class="notes">Choose one video for each question. Both choices may be the same.</p>
 <button class="primary" id="next" disabled>${num===items.length?"Submit responses":"Next"}</button></div>`;
 const update=()=>{$("answered").textContent=items.filter(complete).length+" answered";$("next").disabled=!complete(q)};
 update();
 for (const radio of app.querySelectorAll('input[type=radio]')) radio.onchange=()=>{
    ans[radio.name]=radio.value;save();update();
 };
 $("back").onclick=()=>{if(session.index>0){session.index--;save();render()}};
 $("next").onclick=()=>{
  if(!complete(q))return;
  if(num===items.length){
   if(!items.every(complete))return;
   submit();return;
  }
  session.index++;save();render()
 };
 window.scrollTo(0,0);
 mountPlayer(q.frames/25);
}
function mountPlayer(duration){
 const vids=[...app.querySelectorAll("video")],lead=vids[0],play=$("play"),seek=$("seek"),time=$("time"),warning=$("error");
 let running=false,frame=0,epoch=0;
 $("rate").value=String(rate);
 const speed=()=>vids.forEach(v=>v.playbackRate=rate);
 $("rate").onchange=()=>{rate=Number($("rate").value);speed()};speed();
 function display(t){time.textContent=t.toFixed(2)+" / "+duration.toFixed(2)+" s";seek.value=t}
 function pause(){epoch++;running=false;cancelAnimationFrame(frame);vids.forEach(v=>v.pause());play.textContent="Play all"}
 function jump(t){vids.forEach(v=>v.currentTime=t);display(t)}
 function tick(){
  if(!running)return;
  if(lead.ended){pause();start(true);return}
  const t=lead.currentTime;
  for(const v of vids.slice(1))if(!v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-t)>.07)v.currentTime=t;
  display(t);frame=requestAnimationFrame(tick);
 }
 async function start(restart=false){
  pause();const current=epoch;
  if(restart||lead.ended||lead.currentTime>=duration-.01)jump(0);
  warning.textContent="";running=true;play.textContent="Pause all";
  try{await Promise.all(vids.map(v=>v.play()));if(current===epoch)tick()}
  catch(e){if(current!==epoch)return;pause();if(e.name!=="NotAllowedError")warning.textContent="One of the videos could not play. Select Restart all to try again."}
 }
 play.onclick=()=>running?pause():start();
 $("restart").onclick=()=>start(true);
 seek.oninput=()=>{pause();jump(+seek.value)};
 vids.forEach(v=>v.onclick=play.onclick);
 const hide=()=>{if(document.hidden)pause()};
 document.addEventListener("visibilitychange",hide);
 cancelPlayback=()=>{pause();document.removeEventListener("visibilitychange",hide);vids.forEach(v=>{v.removeAttribute("src");v.load()})};
 display(0);start();
}
async function submit(){
 if(session.complete || $("next").disabled)return;
 const button=$("next");
 const inputs=[...app.querySelectorAll("input[type=radio],#back,#next")];
 inputs.forEach(x=>x.disabled=true);
 button.textContent="Submitting…";
 $("error").textContent="";
 const payload={study_id:study, participant_id:session.participantId, mode:"study",
  responses:items.map(q=>({id:q.clip_id,order:q.order,text_alignment:session.answers[q.id].text_alignment,motion_quality:session.answers[q.id].motion_quality}))};
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),30000);
 try{
  {
   if(!SUBMIT_ENDPOINT)throw new Error("offline");
   const resp=await fetch(SUBMIT_ENDPOINT,{method:"POST",body:JSON.stringify(payload),credentials:"omit",signal:abort.signal});
   const ack=await resp.json();
   if(!resp.ok || ack.ok!==true || ack.rows!==items.length || ack.participant_id!==session.participantId)throw Error("No confirmation");
  }
  session.complete=true;
  session.answers={};
  save();finish();
 }catch(e){
  inputs.forEach(x=>x.disabled=false);
  button.textContent="Retry submission";
  $("error").textContent=SUBMIT_ENDPOINT?"We could not confirm your submission. Your answers are saved in this browser. Please retry.":"Submission is not connected yet. Your answers are saved in this browser.";
 }finally{clearTimeout(timer)}
}
function finish(){
 cancelPlayback();
 window.scrollTo(0,0);
 app.innerHTML=`<article class="intro done"><div class="checkmark" aria-hidden="true"><svg viewBox="0 0 40 40" width="36" height="36"><path d="M9 20l8 8 15-17" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
 <div class="eyebrow">${items.length} of ${items.length} completed</div>
 <h1>Thank you for participating!</h1>
 <p>Your responses have been submitted. You can close this page.</p></article>`;
}
async function boot(){
 const r=await fetch("manifest.json",{cache:"no-store"});if(!r.ok)throw Error("Cannot load study.");
 const manifest=await r.json();part=manifest.parts[0];study=manifest.study_id+"_"+count;
 items=part.cases.map(c=>({...c,order:deterministicShuffle(part.methods.slice(0,count),session.participantId+":"+study+":"+c.id)}));
 $("status").textContent="Anonymous participant · "+session.participantId.slice(0,8);
 if(params.has("test")||params.has("preview")){
  app.textContent="This link is for local testing only. Please use the study link provided by the researcher.";
  return;
 }
 if(session.complete)finish();else if(session.started)render();else intro();
}
boot().catch(e=>{app.textContent="Could not open the study. "+e.message});



