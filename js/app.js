/* Tzu Chi Calm Breath — app logic
   strings.js (T, QI, QUOTES) and orb.js (Orb) load first. */
'use strict';
const PATTERNS={calm:[4,0,6,0],balance:[5,0,5,0],box:[4,4,4,4],easy:[3,0,3,0]};
const MUSIC=['music-lotus','music-temple','music-lake','music-bells'];
const NATURE=['nature-rain','nature-ocean','nature-bamboo','nature-stream','nature-night','bowl'];
const SCENES={dawn:{img:'scene-dawn',video:'dawn',sound:'nature-bamboo'},day:{img:'scene-day',sound:'nature-stream'},dusk:{img:'scene-dusk',sound:'nature-ocean'},night:{img:'scene-night',video:'night',sound:'nature-night'}};
const SC_ORDER=['dawn','day','dusk','night'];
const IMGOF=id=>`assets/img/${id==='bowl'?'nature-bowl':id}.webp`;

/* ---------- storage (safe) ---------- */
const LS={get(k,d){try{const v=localStorage.getItem('tzcalm.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('tzcalm.'+k,JSON.stringify(v))}catch(e){}}};
let lang=LS.get('lang','en'), pat=LS.get('pat','calm'), mins=LS.get('mins',5), tmins=LS.get('tmins',10);
let voiceOn=LS.get('voice',true), chimeOn=LS.get('chime',true), intOn=LS.get('int',false);
let cpAsk=LS.get('cpAsk',true);
let cpData=LS.get('cp',{before:null,after:null,hist:[]});
let bgSel=LS.get('bg','none'), volM=LS.get('volM',70), volN=LS.get('volN',70);
let listenSeg='music';
const L=()=>T[lang];
const fmt=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]);
const $=id=>document.getElementById(id);
const dayKey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData=!!(navigator.connection&&navigator.connection.saveData);

const ICO={
  play:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>',
  voice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'
};
const EQ='<span class="eq"><i></i><i></i><i></i></span>';
const nameOf=id=>MUSIC.includes(id)?L().mu[id]:L().na[id];

/* ---------- scene ---------- */
function autoScene(){const h=new Date().getHours();return h>=5&&h<10?'dawn':h>=10&&h<17?'day':h>=17&&h<20?'dusk':'night'}
let scene=autoScene();
function applyScene(){
  const S=SCENES[scene], img=$('sceneImg'), v=$('sceneVid'), src=`assets/img/${S.img}.webp`;
  if(img.getAttribute('src')!==src) img.src=src;
  if(S.video&&!reduceMotion&&!saveData){
    if(v.dataset.k!==scene){ v.classList.remove('on'); v.dataset.k=scene; v.poster=src; v.src=`assets/video/${S.video}.mp4`;
      v.oncanplay=()=>{v.classList.add('on')}; const p=v.play(); if(p)p.catch(()=>{}); }
  } else if(v.dataset.k){ v.classList.remove('on'); v.dataset.k=''; v.pause(); v.removeAttribute('src') }
}

/* ---------- today's suggestion ---------- */
function rec(){const h=new Date().getHours();
  if(h>=5&&h<11)return{pat:'balance',m:5,k:'morning'};
  if(h>=11&&h<17)return{pat:'box',m:3,k:'day'};
  if(h>=17&&h<21)return{pat:'calm',m:5,k:'evening'};
  return{pat:'calm',m:10,k:'night',bg:'music-lake'}}

/* ---------- render ---------- */
function rhythm(p){const [a,b,c,d]=PATTERNS[p],r=L().r;return [`${r.in} ${a}`,b&&`${r.hold} ${b}`,`${r.out} ${c}`,d&&`${r.hold} ${d}`].filter(Boolean).join(' · ')}
function chState(id){const c=CH[chOf(id)];return c&&c.id===id?(c.loading?'load':'on'):'off'}
function cardHTML(id){const [t,s]=nameOf(id),st=chState(id);
  return `<button class="card" data-play="${id}" aria-pressed="${st!=='off'}"><div class="art"><img src="${IMGOF(id)}" alt="" loading="lazy"><span class="playdot">${st==='load'?'<i class="spin"></i>':st==='on'?EQ:ICO.play}</span></div><b>${t}</b><span>${s}</span></button>`}
function render(){
  const zh=lang==='zh';
  document.documentElement.lang=zh?'zh-Hans':'en';
  document.title=zh?'静心呼吸 · 慈济':'Tzu Chi Calm Breath';
  document.querySelectorAll('[data-i]').forEach(el=>{const v=L()[el.dataset.i]; if(typeof v==='string')el.textContent=v});
  document.querySelectorAll('[data-lv]').forEach(e=>e.textContent=L().lvl[+e.dataset.lv]);
  $('lang-en').setAttribute('aria-pressed',!zh); $('lang-zh').setAttribute('aria-pressed',zh);
  // Today
  const now=new Date(), h=now.getHours();
  $('greet').textContent=h<12&&h>=4?L().gm:h<18&&h>=12?L().ga:L().ge;
  $('dateLine').textContent=now.toLocaleDateString(zh?'zh-CN':'en-SG',{weekday:'long',day:'numeric',month:'long'});
  $('sceneName').textContent=L().sc[scene];
  $('sceneDots').innerHTML=SC_ORDER.map(k=>`<button data-scene="${k}" aria-pressed="${k===scene}" aria-label="${L().sc[k]}"><i></i></button>`).join('');
  const r=rec(); $('featTitle').textContent=L().p[r.pat][0];
  $('featMeta').innerHTML=`<span class="pill">${fmt(L().minsN,{n:r.m})}</span><span class="pill">${rhythm(r.pat)}</span>`+(r.bg?`<span class="pill">♪ ${L().mu[r.bg][0]}</span>`:'');
  $('featWhy').textContent=L().rec[r.k]; $('featImg').src=`assets/img/breath-${r.pat}.webp`;
  $('qSitSub').textContent=fmt(L().minsN,{n:tmins}); $('qSleepSub').textContent=L().mu['music-lake'][0];
  $('railMusic').innerHTML=MUSIC.map(cardHTML).join('');
  $('railNature').innerHTML=NATURE.map(cardHTML).join('');
  const doy=Math.floor((now-new Date(now.getFullYear(),0,0))/864e5), q=QUOTES[doy%QUOTES.length];
  $('thought').innerHTML=`<small>${L().thoughtT} · ${zh?q[3]:q[2]}</small>${qIcon(q[0],'qi')}<blockquote>${zh?q[5]:q[4]}</blockquote>`;
  // Breathe
  $('patterns').innerHTML=Object.keys(PATTERNS).map(p=>`<button class="pcard" data-p="${p}" aria-pressed="${p===pat}"><img src="assets/img/breath-${p}.webp" alt="" loading="lazy"><span class="tick">${ICO.check}</span><span class="tx"><b>${L().p[p][0]}</b><span class="rh">${rhythm(p)}</span><span class="tg">${L().info[p].tags.map(t=>`<i>${t}</i>`).join('')}</span></span></button>`).join('');
  const inf=L().info[pat];
  $('about').innerHTML=`<h3>${fmt(L().about,{x:L().p[pat][0]})}</h3><p style="margin:0;color:var(--ink-2)">${L().p[pat][1]}</p><dl><div><dt>${L().howHelps}</dt><dd>${inf.why}</dd></div><div><dt>${L().whenUse}</dt><dd>${inf.when}</dd></div></dl>${inf.care?`<p class="care">${inf.care}</p>`:''}`;
  $('mins').innerHTML=[3,5,10,15].map(m=>`<button data-m="${m}" aria-pressed="${m===mins}">${m} ${L().min}</button>`).join('');
  $('tmins').innerHTML=[5,10,15,20].map(m=>`<button data-m="${m}" aria-pressed="${m===tmins}">${m}</button>`).join('');
  $('bgpick').innerHTML=`<button data-bg="none" aria-pressed="${bgSel==='none'}"><span class="no">${ICO.voice}</span>${L().bgNone}</button>`+
    [...MUSIC,...NATURE].map(id=>`<button data-bg="${id}" aria-pressed="${bgSel===id}"><img src="${IMGOF(id)}" alt="" loading="lazy">${nameOf(id)[0]}</button>`).join('');
  $('sw-voice').setAttribute('aria-checked',voiceOn); $('sw-chime').setAttribute('aria-checked',chimeOn); $('sw-int').setAttribute('aria-checked',intOn); $('sw-cp').setAttribute('aria-checked',cpAsk);
  // Listen
  $('segMusic').setAttribute('aria-selected',listenSeg==='music'); $('segNature').setAttribute('aria-selected',listenSeg==='nature');
  $('musicList').hidden=listenSeg!=='music'; $('natureGrid').hidden=listenSeg!=='nature';
  $('musicList').innerHTML=MUSIC.map(id=>{const [t,s]=nameOf(id),st=chState(id);return `<button class="mrow" data-play="${id}" aria-pressed="${st!=='off'}"><img src="${IMGOF(id)}" alt="" loading="lazy"><span><b>${t}</b><span>${s}</span></span><span class="pb">${st==='load'?'<i class="spin"></i>':st==='on'?EQ:ICO.play}</span></button>`}).join('');
  $('natureGrid').innerHTML=NATURE.map(cardHTML).join('');
  renderPulse(); renderPlayer();
  $('pause').textContent=sess.paused||timer.paused?L().resume:L().pause;
}
function renderPlay(){ // light re-render of everything that shows play state
  if(!$('railMusic'))return;
  $('railMusic').innerHTML=MUSIC.map(cardHTML).join(''); $('railNature').innerHTML=NATURE.map(cardHTML).join('');
  $('natureGrid').innerHTML=NATURE.map(cardHTML).join('');
  $('musicList').innerHTML=MUSIC.map(id=>{const [t,s]=nameOf(id),st=chState(id);return `<button class="mrow" data-play="${id}" aria-pressed="${st!=='off'}"><img src="${IMGOF(id)}" alt="" loading="lazy"><span><b>${t}</b><span>${s}</span></span><span class="pb">${st==='load'?'<i class="spin"></i>':st==='on'?EQ:ICO.play}</span></button>`}).join('');
  renderPlayer();
}
function renderPlayer(){
  const ids=['music','nature'].map(c=>CH[c]&&CH[c].id).filter(Boolean);
  const on=ids.length>0, inSess=!$('session').hidden||!$('pulse').hidden;
  $('mini').hidden=!on||inSess;
  const sc=SCENES[scene].sound, scOn=CH.nature&&CH.nature.id===sc;
  $('sceneSound').setAttribute('aria-pressed',!!scOn); $('sceneSoundTx').textContent=scOn?L().stopScene:L().hearScene;
  if(on){
    $('miniArt').innerHTML=ids.map(id=>`<img src="${IMGOF(id)}" alt="">`).join('');
    $('miniTitle').textContent=ids.map(id=>nameOf(id)[0]).join(' + ');
    $('miniSub').textContent=sleepEnd?fmt(L().endsIn,{t:mmss((sleepEnd-Date.now())/1000)}):L().nowPlaying;
    const ck=ids.join('|')+lang; if($('psCovers').dataset.k!==ck){ $('psCovers').dataset.k=ck;
      $('psCovers').innerHTML=ids.map(id=>LIVE[id]&&!reduceMotion
        ?`<figure class="live"><div class="lv"><img src="assets/img/aurora-poster.webp" alt=""><video src="${LIVE[id]}" muted loop playsinline preload="auto"></video><canvas></canvas><button class="lvzoom" data-aurora="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>${L().fullView}</button></div><b>${nameOf(id)[0]}</b><span>${nameOf(id)[1]}</span></figure>`
        :`<figure><img src="${IMGOF(id)}" alt=""><b>${nameOf(id)[0]}</b><span>${nameOf(id)[1]}</span></figure>`).join(''); }
  } else $('psCovers').dataset.k='';
  syncLive();
  $('volMusicRow').hidden=!(CH.music&&CH.music.id); $('volNatureRow').hidden=!(CH.nature&&CH.nature.id);
  $('volMusic').value=volM; $('volNature').value=volN;
  const opts=[0,15,30,60]; $('sleepSeg').innerHTML=opts.map(m=>`<button data-sleep="${m}" aria-pressed="${(m===0&&!sleepEnd)||m===sleepMins&&!!sleepEnd}">${m?fmt(L().minsN,{n:m}):L().off}</button>`).join('');
  $('sleepNote').hidden=!sleepEnd; if(sleepEnd)$('sleepNote').textContent=fmt(L().endsIn,{t:mmss((sleepEnd-Date.now())/1000)});
  if(!$('session').hidden){ const bg=sess.bgId&&CH[chOf(sess.bgId)]&&CH[chOf(sess.bgId)].id===sess.bgId; $('sessNow').hidden=!bg; if(bg)$('sessNow').innerHTML=EQ+' '+nameOf(sess.bgId)[0] }
}


/* ---------- living covers: moving aurora + shooting stars ---------- */
const LIVE={'music-lake':'assets/video/aurora.mp4'};
const Stars={list:[],raf:0,
  add(cv,rate){ if(!this.list.some(x=>x.cv===cv)) this.list.push({cv,rate,next:performance.now()+1500+Math.random()*3000,s:[]}); if(!this.raf)this.raf=requestAnimationFrame(t=>this.loop(t)) },
  remove(cv){ this.list=this.list.filter(x=>x.cv!==cv&&x.cv.isConnected) },
  loop(t){
    this.list=this.list.filter(x=>x.cv.isConnected);
    if(!this.list.length){this.raf=0;return}
    for(const x of this.list){
      const cv=x.cv, r=cv.getBoundingClientRect(); if(!r.width)continue;
      const d=Math.min(devicePixelRatio||1,2), W=Math.round(r.width*d), H=Math.round(r.height*d);
      if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
      const g=cv.getContext('2d'); g.clearRect(0,0,W,H);
      if(t>x.next){ // spawn a shooting star somewhere in the upper sky
        const dir=Math.random()<.5?-1:1, ang=(18+Math.random()*22)*Math.PI/180;
        x.s.push({x:W*(dir>0?.05+Math.random()*.55:.4+Math.random()*.55),y:H*(.04+Math.random()*.3),vx:Math.cos(ang)*dir,vy:Math.sin(ang),
          sp:Math.max(W,H)*(.55+Math.random()*.45),len:Math.max(W,H)*(.10+Math.random()*.10),life:.7+Math.random()*.6,t0:t,w:(1+Math.random()*.9)*d});
        if(Math.random()<.12) x.next=t+350+Math.random()*500; // now and then two close together
        else x.next=t+x.rate*(.5+Math.random());
      }
      x.s=x.s.filter(st=>{
        const age=(t-st.t0)/1000; if(age>st.life)return false;
        const k=age/st.life, a=k<.15?k/.15:k>.6?(1-k)/.4:1;
        const hx=st.x+st.vx*st.sp*age, hy=st.y+st.vy*st.sp*age, L=st.len*Math.min(1,age/.18);
        const tx=hx-st.vx*L, ty=hy-st.vy*L;
        const gr=g.createLinearGradient(hx,hy,tx,ty); gr.addColorStop(0,`rgba(255,255,255,${.95*a})`); gr.addColorStop(.25,`rgba(200,235,255,${.45*a})`); gr.addColorStop(1,'rgba(160,220,255,0)');
        g.strokeStyle=gr; g.lineWidth=st.w; g.lineCap='round'; g.beginPath(); g.moveTo(hx,hy); g.lineTo(tx,ty); g.stroke();
        const hg=g.createRadialGradient(hx,hy,0,hx,hy,st.w*5); hg.addColorStop(0,`rgba(255,255,255,${a})`); hg.addColorStop(1,'rgba(200,235,255,0)');
        g.fillStyle=hg; g.beginPath(); g.arc(hx,hy,st.w*5,0,7); g.fill();
        return true });
    }
    this.raf=requestAnimationFrame(t2=>this.loop(t2));
  }};
function syncLive(){
  const open=!$('psheet').hidden;
  $('psCovers').querySelectorAll('.lv').forEach(lv=>{
    const v=lv.querySelector('video'), cv=lv.querySelector('canvas');
    if(open&&$('aurora').hidden){ if(v.paused){const p=v.play(); if(p)p.then(()=>lv.classList.add('on')).catch(()=>{})} Stars.add(cv,9000) }
    else { v.pause(); Stars.remove(cv) }
  });
}
let auId=null;
function openAurora(id){
  auId=id; const a=$('aurora'), v=$('auVid');
  $('auTitle').textContent=nameOf(id)[0]; $('auSub').textContent=nameOf(id)[1];
  a.hidden=false; a.classList.remove('bare'); syncLive();
  if(v.getAttribute('src')!==LIVE[id]){v.src=LIVE[id]; v.poster='assets/img/aurora-poster.webp'}
  const p=v.play(); if(p)p.catch(()=>{});
  if(!reduceMotion)Stars.add($('auStars'),5500);
  wake(true); try{ if(a.requestFullscreen&&!document.fullscreenElement)a.requestFullscreen({navigationUI:'hide'}).catch(()=>{}) }catch(e){}
  clearTimeout(openAurora.t); openAurora.t=setTimeout(()=>a.classList.add('bare'),4000);
}
function closeAurora(){
  const a=$('aurora'); if(a.hidden)return; a.hidden=true; $('auVid').pause(); Stars.remove($('auStars'));
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  if(!sess.on&&!timer.on)wake(false); syncLive();
}

/* ---------- audio core ---------- */
let ctx,master;
function ac(){
  if(!ctx){ try{ if(navigator.audioSession) navigator.audioSession.type='playback' }catch(e){}
    ctx=new (window.AudioContext||window.webkitAudioContext)(); master=ctx.createGain(); master.connect(ctx.destination); setTimeout(loadVO,0) }
  if(ctx.state==='suspended')ctx.resume(); return ctx }
function bell(freq=196,vol=.35,dur=7,when=0){
  const c=ac(),t0=c.currentTime+when; const out=c.createGain(); out.gain.value=1; out.connect(master);
  [[1,1],[1.004,.6],[2.01,.45],[2.76,.32],[4.07,.16],[5.4,.08]].forEach(([r,a],i)=>{
    const o=c.createOscillator(),g=c.createGain(); o.type='sine'; o.frequency.value=freq*r;
    g.gain.setValueAtTime(0.0001,t0); g.gain.exponentialRampToValueAtTime(a*vol,t0+0.012); g.gain.exponentialRampToValueAtTime(0.0001,t0+dur*(1-i*0.11));
    o.connect(g).connect(out); o.start(t0); o.stop(t0+dur+0.1);
  });
}
const chime=up=>{ if(chimeOn) bell(up?523.25:392,.06,3.2) };
/* real singing-bowl strike for the quiet timer (synth bell if not loaded yet) */
function bowl(vol=.9,when=0){
  const b=bufs['bowl-strike']; if(!b){ bell(196,.35,9,when); getBuf('bowl-strike').catch(()=>{}); return }
  const c=ac(), s=c.createBufferSource(), g=c.createGain(); s.buffer=b; g.gain.value=vol; s.connect(g).connect(master); s.start(c.currentTime+when);
}

/* ---------- music + nature mixer ---------- */
const CH={music:null,nature:null};
const bufs={}, bufq=[], inflight={};
function getBuf(id){
  if(bufs[id])return Promise.resolve(bufs[id]); if(inflight[id])return inflight[id];
  return inflight[id]=fetch(`assets/audio/${id}.mp3`).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer()})
    .then(ab=>new Promise((res,rej)=>ac().decodeAudioData(ab,res,rej)))
    .then(b=>{ bufs[id]=b; if(id!=='bowl-strike'){bufq.push(id); while(bufq.length>3){const old=bufq.shift(); if(!Object.values(CH).some(c=>c&&c.file===old))delete bufs[old]}} delete inflight[id]; return b })
    .catch(e=>{delete inflight[id]; throw e});
}
const chOf=id=>MUSIC.includes(id)?'music':'nature';
const inSession=()=>sess.on||timer.on;
function chLevel(ch){const v=(ch==='music'?volM:volN)/100; return Math.max(.0001,v*(ch==='music'?.85:.8)*(inSession()?.5:1))}
async function play(id,force){
  const ch=chOf(id); if(CH[ch]&&CH[ch].id===id){ if(!force)stopCh(ch); return }
  stopCh(ch,true); const file=id==='bowl'?'bowl-strike':id, tok={id,file,loading:true}; CH[ch]=tok; renderPlay();
  let b; try{ b=await getBuf(file) }catch(e){ if(CH[ch]===tok){CH[ch]=null; renderPlay()} return }
  if(CH[ch]!==tok)return;
  const c=ac(), g=c.createGain(); g.gain.value=.0001; g.connect(master); tok.g=g;
  if(id==='bowl'){ const strike=()=>{const s=c.createBufferSource(); s.buffer=b; s.connect(g); s.start()}; strike(); tok.iv=setInterval(strike,20000) }
  else { const s=c.createBufferSource(); s.buffer=b; s.loop=true; s.connect(g); s.start(); tok.src=s }
  g.gain.setTargetAtTime(chLevel(ch),c.currentTime,.7); tok.loading=false; renderPlay();
}
function stopCh(ch,quiet){
  const t=CH[ch]; if(!t)return; CH[ch]=null; if(t.iv)clearInterval(t.iv);
  if(t.g&&ctx){ t.g.gain.cancelScheduledValues(ctx.currentTime); t.g.gain.setTargetAtTime(.0001,ctx.currentTime,.35);
    setTimeout(()=>{ try{t.src&&t.src.stop()}catch(e){} try{t.g.disconnect()}catch(e){} },2200) }
  if(!CH.music&&!CH.nature)sleepSet(0,true);
  if(!quiet)renderPlay();
}
function stopAll(){ stopCh('music',true); stopCh('nature',true); sleepSet(0,true); renderPlay() }
function relevel(){ ['music','nature'].forEach(ch=>{const t=CH[ch]; if(t&&t.g&&ctx)t.g.gain.setTargetAtTime(chLevel(ch),ctx.currentTime,.4)}) }
/* sleep timer */
let sleepEnd=0, sleepMins=0, sleepTo=0, sleepTick=0;
function sleepSet(m,quiet){
  clearTimeout(sleepTo); clearInterval(sleepTick); sleepEnd=0; sleepMins=m;
  if(m){ sleepEnd=Date.now()+m*60e3; sleepTo=setTimeout(()=>{ ['music','nature'].forEach(ch=>{const t=CH[ch]; if(t&&t.g&&ctx)t.g.gain.setTargetAtTime(.0001,ctx.currentTime,6)}); setTimeout(stopAll,20000) },m*60e3);
    sleepTick=setInterval(()=>{ if(!$('mini').hidden||!$('psheet').hidden)renderPlayer() },1000) }
  if(!quiet)renderPlayer();
}

/* ---------- recorded voice (studio clips, played through Web Audio) ---------- */
const VOB={en_intro:'assets/voice/en-intro.mp3',en_cues:'assets/voice/en-cues.mp3',en_out:'assets/voice/en-out.mp3',en_rem:'assets/voice/en-rem.mp3',en_close:'assets/voice/en-close.mp3',en_timer:'assets/voice/en-timer.mp3',zh_intro:'assets/voice/zh-intro.mp3',zh_cues:'assets/voice/zh-cues.mp3',zh_close:'assets/voice/zh-close.mp3',zh_timer:'assets/voice/zh-timer.mp3'};
const VO={
  en:{intro:{f:'en_intro',s:0,subs:[[0,0],[1.2,1],[10.2,2],[16,3]]},
      in:{f:'en_cues',s:0,e:3.25},hold:{f:'en_cues',s:4.3,e:5.5},out:{f:'en_out',s:0},
      r0:{f:'en_rem',s:0,e:1.7},r1:{f:'en_rem',s:5.15,e:13.75},r2:{f:'en_rem',s:16.7,e:18.5},r3:{f:'en_rem',s:22.05,e:26},r4:{f:'en_rem',s:28.6},
      closing:{f:'en_close',s:0,subs:[[0,0],[8,1],[13.2,2],[20.4,3]]},
      tIntro:{f:'en_timer',s:0,e:7.95},tEnd:{f:'en_timer',s:13.55}},
  zh:{intro:{f:'zh_intro',s:.4,subs:[[0,0],[1.6,1],[9.8,2],[15.7,3]]},
      in:{f:'zh_cues',s:0,e:1.8},hold:{f:'zh_cues',s:2.9,e:3.95},out:{f:'zh_cues',s:5.15,e:6.85},
      r0:{f:'zh_cues',s:8.9,e:10.5},r1:{f:'zh_cues',s:11.3,e:18.4},r2:{f:'zh_cues',s:19.75,e:21.25},r3:{f:'zh_cues',s:23.3,e:28.3},r4:{f:'zh_cues',s:30.1},
      closing:{f:'zh_close',s:.35,subs:[[0,0],[5.2,1],[10.7,2],[16.2,3]]},
      tIntro:{f:'zh_timer',s:.4,e:10.5},tEnd:{f:'zh_timer',s:12.6}}
};
const voBuf={}; let voReady=null,voSrc=null,voToken=0;
function loadVO(){ if(voReady)return voReady; const c=ac();
  const bytes=u=>{ if(u.startsWith('data:')){const b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return Promise.resolve(a.buffer)} return fetch(u).then(r=>r.arrayBuffer()) };
  voReady=Promise.all(Object.entries(VOB).map(([k,u])=>bytes(u).then(ab=>new Promise(r=>{try{c.decodeAudioData(ab,buf=>{voBuf[k]=buf;r()},()=>r())}catch(e){r()}})).catch(()=>{}))); return voReady }
const hasVO=k=>!!(VO[lang]&&VO[lang][k]);
const humanLang=()=>!!VO[lang];
function stopVO(){voToken++; if(voSrc){try{voSrc.stop()}catch(e){} voSrc=null}}
function playVO(k,onend,onsub){
  const tok=++voToken, clip=VO[lang][k];
  loadVO().then(()=>{ if(tok!==voToken)return; const buf=voBuf[clip.f];
    if(!buf){ const t=onsub?null:0; return fallbackSpeak(k,onend) }
    const c=ac(), src=c.createBufferSource(), g=c.createGain(); src.buffer=buf; g.gain.value=1.15; src.connect(g).connect(master);
    const end=clip.e??buf.duration; src.start(0,clip.s,Math.max(.1,end-clip.s)); voSrc=src;
    (clip.subs||[]).forEach(([t,i])=>setTimeout(()=>{if(tok===voToken&&onsub)onsub(i)},t*1000));
    src.onended=()=>{ if(tok!==voToken)return; voSrc=null; setTimeout(()=>{if(tok===voToken&&onend)onend()},500) };
  });
}
function fallbackSpeak(k,onend){ onend&&onend() }
function subsOnly(lines,show){ lines.forEach((t,i)=>setTimeout(()=>show(t),i*4500)) }
/* guide(): recorded clip if we have it; text-only (no robot voice) for missing clips in a recorded language; phone voice otherwise */
function guide(k,text,onend,onsub){
  if(!voiceOn){onend&&onend();return}
  if(hasVO(k))return playVO(k,onend,onsub);
  if(humanLang()){ if(onend)setTimeout(onend,1200); return }
  if(onend)setTimeout(onend,1200);
}
function silence(){stopVO();try{speechSynthesis.cancel()}catch(e){}}


/* ---------- wake lock ---------- */
let lock=null; async function wake(on){try{if(on&&'wakeLock' in navigator)lock=await navigator.wakeLock.request('screen');else if(lock){await lock.release();lock=null}}catch(e){}}

/* ---------- breathing session (immersive) ---------- */
let sessStart=new Date(); const sess={on:false,paused:false,mode:'breath'}; const timer={on:false,paused:false};
let iv=null,lastT=0;
function openOverlay(){
  $('session').hidden=false; $('stage').hidden=false; $('ctrls').hidden=false; document.querySelector('.done')?.remove(); wake(true);
  const v=$('sessVid'); if(!reduceMotion&&!saveData){ if(!v.getAttribute('src'))v.src='assets/video/night.mp4'; const p=v.play(); if(p)p.catch(()=>{}) }
  if(Orb.ok){ $('orb').hidden=true; Orb.start() }
  $('sceneVid').pause();
  sess.bgId=null; sess.bgStarted=false;
  if(bgSel!=='none'){ sess.bgId=bgSel; const c=CH[chOf(bgSel)]; sess.bgStarted=!(c&&c.id===bgSel); if(sess.bgStarted)play(bgSel,true) }
  setTimeout(relevel,60); renderPlayer();
}
function closeOverlay(){
  $('session').hidden=true; wake(false); Orb.stop(); $('sessVid').pause();
  if(sess.bgStarted&&sess.bgId)stopCh(chOf(sess.bgId),true); sess.bgStarted=false; sess.bgId=null;
  relevel(); const v=$('sceneVid'); if(v.dataset.k){const p=v.play(); if(p)p.catch(()=>{})} renderPlay();
}
function setOrb(scale,secs,hold){const o=$('orb');o.style.transitionDuration=secs+'s';o.style.transform=`scale(${scale})`;o.classList.toggle('hold',!!hold); Orb.to((scale-.5)/.5,secs); Orb.hold(!!hold)}
function startBreath(){
  ac(); sessStart=new Date(); Object.assign(sess,{on:true,paused:false,mode:'breath',total:mins*60,elapsed:0,phase:-1,pElapsed:0,cycle:0,started:false,remindAt:0,halfDone:false});
  openOverlay(); $('phaseName').textContent=L().ready; $('phaseCount').textContent=''; $('subline').textContent=''; $('left').textContent=fmt(L().left,{t:mmss(sess.total)});
  $('pause').textContent=L().pause; setOrb(.62,3,true);
  const begin=()=>{ if(!sess.on||sess.started)return; sess.started=true; lastT=performance.now(); nextPhase(); iv=setInterval(tick,100) };
  if(voiceOn&&hasVO('intro')){ guide('intro',L().intro,begin,i=>{if(sess.on&&!sess.started)$('subline').textContent=L().intro[i]}) }
  else if(voiceOn){ L().intro.forEach((s,i)=>setTimeout(()=>{if(sess.on&&!sess.started)$('subline').textContent=s},i*4200)); setTimeout(begin,L().intro.length*4200) }
  else { let n=3; $('phaseCount').textContent=n; const c=setInterval(()=>{n--; if(!sess.on){clearInterval(c);return} if(n<=0){clearInterval(c);begin()} else $('phaseCount').textContent=n},1000) }
}
function nextPhase(){
  const P=PATTERNS[pat]; let p=sess.phase;
  do{ p=(p+1)%4; if(p===0&&sess.phase!==-1)sess.cycle++ }while(P[p]===0);
  if(p===0&&sess.elapsed>=sess.total){ return finishBreath(true) }
  sess.phase=p; sess.pElapsed=0; const d=P[p];
  const name=[L().in,L().hold,L().out,L().hold][p]; $('phaseName').textContent=name; $('subline').textContent='';
  if(p===0)setOrb(1,d,false); else if(p===2)setOrb(.5,d,false); else setOrb(p===1?1:.5,.4,true);
  if(p===0||p===2)chime(p===0);
  const early=sess.cycle<2;
  if(voiceOn&&early) guide(['in','hold','out','hold'][p],name);
  else if(voiceOn&&p===2&&sess.cycle>=3){
    if(!sess.halfDone&&sess.elapsed>=sess.total/2){sess.halfDone=true; const t=L().remind[2]; guide('r2',t); $('subline').textContent=t}
    else if(sess.cycle%5===0&&sess.cycle!==sess.remindAt){sess.remindAt=sess.cycle; const r=L().remind, ri=(sess.cycle/5)%r.length|0, t=r[ri]; guide('r'+ri,t); $('subline').textContent=t}
  }
}
function tick(){
  const now=performance.now(), dt=(now-lastT)/1000; lastT=now; if(sess.paused)return;
  sess.elapsed+=dt; sess.pElapsed+=dt; const d=PATTERNS[pat][sess.phase];
  $('phaseCount').textContent=Math.max(1,Math.ceil(d-sess.pElapsed));
  $('left').textContent=fmt(L().left,{t:mmss(sess.total-sess.elapsed)});
  if(sess.pElapsed>=d)nextPhase();
}
function finishBreath(full){
  clearInterval(iv); iv=null; if(!sess.on)return; sess.on=false; setOrb(.62,4,false); relevel();
  showDone(sess.elapsed);
  const show=t=>{$('subline').textContent=t};
  if(voiceOn&&hasVO('closing')) guide('closing',L().closing,null,i=>show(L().closing[i]));
  else if(voiceOn) subsOnly(L().closing,show);
}

/* ---------- quiet sitting ---------- */
function startTimer(){
  ac(); sessStart=new Date(); Object.assign(timer,{on:true,paused:false,total:tmins*60,elapsed:0,nextInt:300}); Object.assign(sess,{mode:'timer'});
  openOverlay(); $('phaseName').textContent=L().sitting; $('subline').textContent=''; $('pause').textContent=L().pause; setOrb(.7,6,true);
  getBuf('bowl-strike').then(()=>{ if(timer.on){ bowl(.9); setTimeout(()=>{if(timer.on)bowl(.7)},3500) } }).catch(()=>{ bell(196,.4,9); setTimeout(()=>bell(196,.32,9),3500) });
  if(voiceOn)setTimeout(()=>{if(!timer.on)return; $('subline').textContent=L().tIntro[0]; guide('tIntro',L().tIntro)},1800);
  lastT=performance.now(); iv=setInterval(()=>{
    const now=performance.now(),dt=(now-lastT)/1000; lastT=now; if(timer.paused)return; timer.elapsed+=dt;
    const left=timer.total-timer.elapsed; $('phaseCount').textContent=mmss(left); $('left').textContent='';
    if(intOn&&timer.elapsed>=timer.nextInt&&left>20){timer.nextInt+=300;bowl(.45)}
    if(left<=0)finishTimer(true)},250);
}
function finishTimer(full){
  clearInterval(iv); iv=null; if(!timer.on)return; timer.on=false; relevel();
  bowl(.9); bowl(.75,3.2); bowl(.6,6.4);
  if(voiceOn)setTimeout(()=>guide('tEnd',L().tEnd),full?7000:1500);
  showDone(timer.elapsed); if(voiceOn&&humanLang())$('subline').textContent=L().tEnd[0];
}

/* ---------- done card: holistic quote + calendar ---------- */
const qIcon=(k,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${QI[k]}</svg>`;
const ICO_CAL='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9 14.5l2 2 4-4"/></svg>';
const ICO_HEART='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
const ICO_CHECK='<svg class="ok" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#E3BE73"/><path d="M19 33l9 9 17-19" fill="none" stroke="#021A2E" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
let lastDone=null;
const durText=sec=>sec>=60?fmt(L().doneMinutes,{n:Math.round(sec/60)}):fmt(L().doneSec,{n:Math.round(sec)});
const modeName=d=>d.mode==='timer'?L().modeTimer:L().p[d.pat][0];
function sessReadings(){ // Calm Pulse readings that belong to the session just finished
  if(!lastDone)return {};
  const st=lastDone.start.getTime(), b=cpData.before, a=cpData.after;
  const B=b&&b.at>=st-20*60e3&&b.at<=st+60e3?b:null, A=a&&a.at>=st?a:null;
  return {B,A};
}
function showDone(sec){
  $('stage').hidden=true; $('ctrls').hidden=true; $('subline').textContent=''; $('left').textContent='';
  const planned=sess.mode==='timer'?timer.total:sess.total;
  lastDone={mode:sess.mode,pat,start:sessStart,sec:Math.round(sec),planned:Math.round(planned||0),q:Math.floor(Math.random()*QUOTES.length)};
  const el=document.createElement('div'); el.className='done'; el.id='doneCard';
  el.innerHTML=doneHTML(); $('session').insertBefore(el,$('subline'));
}
function refreshDone(){ const dc=$('doneCard'); if(dc&&lastDone)dc.innerHTML=doneHTML() }
function doneHTML(){
  const d=lastDone, ok=d.sec>=10, q=QUOTES[d.q], zh=lang==='zh', {B,A}=sessReadings();
  const partial=d.planned&&d.sec<d.planned-5;
  const line=ok?fmt(partial?L().doneLineP:L().doneLine2,{m:durText(d.sec),x:modeName(d),p:durText(d.planned)}):L().tooShort;
  let res='';
  if(B&&A) res=`<div class="d-res"><div><span>${L().cpBefore}</span><b>${B.score}</b></div><span class="arr">→</span><div><span>${L().cpAfter}</span><b>${A.score}</b></div><p>${cmpSentence(B,A)}</p></div>`;
  else if(A) res=`<div class="d-res"><div><span>${L().cpTitle}</span><b>${A.score}</b></div><p>${cpLevel(A.score)} · ${Math.round(A.hr)} bpm</p></div>`;
  return `${ICO_CHECK}<h3>${L().doneT}</h3><p class="d-line">${line}</p>${res}
    <figure class="d-quote">${qIcon(q[0],'qi')}<figcaption>${zh?q[3]:q[2]}</figcaption><blockquote>${zh?q[5]:q[4]}</blockquote></figure>
    <div class="acts">`+
    (B&&!A?`<button class="d-go" id="doneAfter">${ICO_HEART}<span>${L().measureAfter}</span></button>`:'')+
    (ok?`<button class="d-cal" id="calI">${ICO_CAL}<span>${L().doneCal}</span></button><small class="hint">${L().calHint}</small><button class="d-alt" id="calG"><span>${L().calG}</span></button>`:'')+
    (!B&&!A&&ok?`<button class="d-alt" id="doneAfter">${ICO_HEART}<span>${L().measureCalm}</span></button>`:'')+
    `<button class="d-link" id="doneClose">${ok?L().closeNoCal:L().close}</button></div>`;
}
/* ---- calendar payloads ---- */
const utc=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function calSession(){
  const d=lastDone, q=QUOTES[d.q], zh=lang==='zh', x=modeName(d), m=durText(d.sec), {B,A}=sessReadings();
  const partial=d.planned&&d.sec<d.planned-5;
  let desc=L().appName2+' \u{1FAB7}\n\n'+fmt(partial?L().calDoneP:L().calDone,{x,m,p:durText(d.planned)});
  if(B&&A) desc+='\n\n'+fmt(L().calCalm,{a:B.score,b:A.score})+'\n'+cmpSentence(B,A)+'\n'+fmt(L().calVitals,{h1:Math.round(B.hr),h2:Math.round(A.hr),v1:Math.round(B.rmssd),v2:Math.round(A.rmssd)});
  else if(A) desc+='\n\n'+fmt(L().calOne,{s:A.score,l:cpLevel(A.score),h:Math.round(A.hr),v:Math.round(A.rmssd)});
  desc+='\n\n'+q[1]+' '+(zh?q[3]:q[2])+'\n\u201c'+(zh?q[5]:q[4])+'\u201d';
  const st=d.start, en=new Date(st.getTime()+Math.max(60,d.sec)*1000);
  return {title:fmt(L().calTitle,{x,m}),desc,st,en};
}
function calReading(r){
  const b=cpData.before, zh=lang==='zh', q=QUOTES[Math.floor(Math.random()*QUOTES.length)];
  let desc=L().appName2+' \u{1FAB7}\n\n'+fmt(L().calOne,{s:r.score,l:cpLevel(r.score),h:Math.round(r.hr),v:Math.round(r.rmssd)});
  if(CP.kind==='after'&&b&&b.at<r.at) desc+='\n'+fmt(L().calCalm,{a:b.score,b:r.score})+'\n'+cmpSentence(b,r);
  desc+='\n\n'+q[1]+' \u201c'+(zh?q[5]:q[4])+'\u201d';
  const st=new Date(r.at-60e3), en=new Date(r.at);
  return {title:fmt(L().calTitleR,{s:r.score}),desc,st,en};
}
function icsText(p){
  const esc=t=>t.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tzu Chi Singapore//Calm Breath//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
    'UID:'+p.st.getTime()+'-calmbreath@tzuchi-singapore','DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(p.st),'DTEND:'+utc(p.en),
    'SUMMARY:'+esc(p.title),'DESCRIPTION:'+esc(p.desc),'TRANSP:TRANSPARENT','END:VEVENT','END:VCALENDAR'].join('\r\n');
}
const gcalURL=p=>'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(p.title)+'&dates='+utc(p.st)+'/'+utc(p.en)+'&details='+encodeURIComponent(p.desc);
function openGoogleCal(p){ const w=window.open(gcalURL(p),'_blank'); if(w){try{w.opener=null}catch(e){}} else location.href=gcalURL(p) }
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isAndroid=()=>/Android/i.test(navigator.userAgent);
function addPhoneCal(p){
  if(isAndroid()){ // opens the phone's own calendar app on a new, pre-filled event
    const e=encodeURIComponent;
    location.href='intent:#Intent;action=android.intent.action.INSERT;type=vnd.android.cursor.item/event;S.title='+e(p.title)+';S.description='+e(p.desc)+';l.beginTime='+p.st.getTime()+';l.endTime='+p.en.getTime()+';S.browser_fallback_url='+e(gcalURL(p))+';end';
    return }
  if(isIOS()){ location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(icsText(p)); return } // Apple "Add to Calendar" sheet
  const blob=new Blob([icsText(p)],{type:'text/calendar;charset=utf-8'}), url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download='meditation-'+dayKey(p.st)+'.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),4000);
}

/* ---------- Calm Pulse: analysis (per spec, reproduced exactly) ---------- */
function cpAnalyze(ts,vals){
  const N=ts.length; if(N<2||ts[N-1]-ts[0]<6) return null;
  const fs=30, t0=ts[0], n=Math.floor((ts[N-1]-t0)*fs)+1, x=new Float64Array(n);
  for(let i=0,j=0;i<n;i++){ const t=t0+i/fs; while(j<N-2&&ts[j+1]<=t)j++; const ta=ts[j],tb=ts[j+1], u=tb>ta?Math.min(1,Math.max(0,(t-ta)/(tb-ta))):0; x[i]=vals[j]+(vals[j+1]-vals[j])*u }
  const cma=(a,w)=>{ const h=w>>1, o=new Float64Array(a.length), p=new Float64Array(a.length+1); for(let i=0;i<a.length;i++)p[i+1]=p[i]+a[i];
    for(let i=0;i<a.length;i++){const lo=Math.max(0,i-h), hi=Math.min(a.length-1,i+h); o[i]=(p[hi+1]-p[lo])/(hi-lo+1)} return o };
  const base=cma(x,45), d=new Float64Array(n); for(let i=0;i<n;i++)d[i]=base[i]-x[i];
  const y=cma(d,5), W=8, peaks=[];
  for(let i=1;i<n-1;i++){ if(y[i]<=0)continue; let ok=true;
    for(let k=Math.max(0,i-W);k<=Math.min(n-1,i+W)&&ok;k++){ if(k===i)continue; if(k<i? y[k]>=y[i] : y[k]>y[i]) ok=false }
    if(!ok)continue; const y0=y[i-1],y1=y[i],y2=y[i+1], den=y0-2*y1+y2; let off=den!==0?0.5*(y0-y2)/den:0; off=Math.max(-0.5,Math.min(0.5,off));
    peaks.push(t0+(i+off)/fs) }
  const ibi=[]; for(let i=1;i<peaks.length;i++)ibi.push((peaks[i]-peaks[i-1])*1000);
  const inR=ibi.filter(v=>v>=330&&v<=1500); if(!inR.length) return {peaks:peaks.length,beats:0,total:ibi.length,hr:null,rmssd:null,rej:1,quality:'poor'};
  const srt=[...inR].sort((a,b)=>a-b), med=srt.length%2?srt[srt.length>>1]:(srt[srt.length/2-1]+srt[srt.length/2])/2;
  const valid=ibi.map(v=>v>=330&&v<=1500&&v>=0.75*med&&v<=1.25*med), vv=ibi.filter((v,i)=>valid[i]);
  const hr=vv.length?60000/(vv.reduce((a,b)=>a+b,0)/vv.length):null;
  let sq=0,c=0; for(let i=0;i<ibi.length-1;i++) if(valid[i]&&valid[i+1]){sq+=(ibi[i+1]-ibi[i])**2;c++}
  const rmssd=c?Math.sqrt(sq/c):null, rej=ibi.length?1-vv.length/ibi.length:1;
  const quality=(vv.length>=30&&rej<=.15)?'good':(vv.length>=20&&rej<=.30)?'fair':'poor';
  return {peaks:peaks.length,beats:vv.length,total:ibi.length,hr,rmssd,rej,quality};
}
const cpScore=r=>Math.max(0,Math.min(100,Math.round(20*Math.log(r))));
const cpLevel=sc=>L().lvl[sc>=70?0:sc>=55?1:sc>=40?2:3];
function cmpSentence(b,a){
  const ds=a.score-b.score, dh=Math.round(a.hr-b.hr);
  let t=Math.abs(ds)<3?L().same:fmt(ds>0?L().calmer:L().tenser,{n:Math.abs(ds)});
  if(Math.abs(dh)>=2) t+=fmt(dh<0?L().hrDown:L().hrUp,{n:Math.abs(dh)});
  return t;
}

/* ---------- Calm Pulse: tab ---------- */
const fmtWhen=t=>{const d=new Date(t);return d.toLocaleDateString(lang==='zh'?'zh-CN':'en-SG',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString(lang==='zh'?'zh-CN':'en-SG',{hour:'numeric',minute:'2-digit'})};
function cpCard(lab,r,ex){
  if(!r) return `<div class="cp-card empty"><span class="lab">${lab}</span><span class="sc">–</span><span class="mt">${L().cpNotYet}</span></div>`;
  return `<div class="cp-card"><span class="lab">${lab}</span><span class="sc">${r.score}<small>/100</small></span><span class="lv">${cpLevel(r.score)}</span><span class="mt">${Math.round(r.hr)} bpm · HRV ${Math.round(r.rmssd)} ms</span>${ex?'':`<span class="mt">${fmtWhen(r.at)}</span>`}</div>`;
}
const ICO_SPARK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>';
function renderPulse(){
  const b=cpData.before, a=cpData.after, ex=!b&&!a;
  const B=ex?{score:48,hr:78,rmssd:11}:b, A=ex?{score:63,hr:71,rmssd:23}:a;
  let html=(ex?`<span class="cp-ex">${L().cpExample}</span>`:'')+cpCard(L().cpBefore,B,ex)+cpCard(L().cpAfter,A,ex);
  if(B&&A&&(ex||A.at>B.at)) html+=`<div class="cp-sum">${ICO_SPARK}<span>${cmpSentence(B,A)}</span></div>`;
  $('cpCompare').innerHTML=html;
  const h=cpData.hist||[]; $('cpHistWrap').hidden=!h.length;
  $('cpHist').innerHTML=h.slice().reverse().map(p=>{const d=p.a-p.b;return `<div><span>${fmtWhen(p.at)}</span><b>${p.b} → ${p.a} <span class="${d>=0?'up':'dn'}">${d>=0?'+':''}${d}</span></b></div>`}).join('');
}

/* ---------- Calm Pulse: measurement ---------- */
const CP={kind:null,demo:false,then:null,stream:null,track:null,cv:null,cx:null,run:false,state:'idle',ts:[],rv:[],gv:[],t0:0,miss:0,seen:0,lastLive:0,timer:0,raf:0,demoT:0,demoBeats:[]};
function cpOpen(kind,then,thenLabel){
  CP.kind=kind; CP.then=then||null; CP.thenLabel=thenLabel||null; CP.demo=kind==='demo';
  $('pulse').hidden=false; $('plIntro').hidden=false; $('plMeasure').hidden=true; $('plResult').hidden=true; $('plErr').hidden=true;
  $('plTitle').textContent=CP.demo?L().plDemoT:kind==='before'?L().plBefore:L().plAfter;
  $('plDemo').hidden=CP.demo; $('pulse').scrollTop=0; $('plCancel').textContent=then?L().skip:L().cancel;
  if(CP.demo) cpBegin();
}
function cpClose(){ cpStop(); $('pulse').hidden=true; renderPulse(); }
function cpErr(msg){ cpStop(); $('plIntro').hidden=false; $('plMeasure').hidden=true; const e=$('plErr'); e.textContent=msg; e.hidden=false; }
function cpReset(){ CP.ts=[];CP.rv=[];CP.gv=[];CP.t0=0;CP.miss=0;CP.lastLive=0;CP.state='wait'; $('plHr').textContent='–'; $('plSec').textContent='60'; $('plArc').style.strokeDashoffset=326.7 }
async function cpMainBackCamera(){
  try{
    const devs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId);
    if(devs.length<2)return null;
    const saved=LS.get('camId',null); if(saved&&devs.some(d=>d.deviceId===saved))return saved;
    const lab=d=>(d.label||'').toLowerCase().trim();
    const back=devs.filter(d=>/back|rear|environment|后置|後置|背面/.test(lab(d))); if(!back.length)return null;
    return (back.find(d=>/^back camera$|^后置相机$|^後置相機$|^後置鏡頭$/.test(lab(d)))          // iPhone: the plain wide lens
         || back.find(d=>/camera2 0\b|camera 0\b/.test(lab(d)))                                  // Android: main lens with the flash
         || back.find(d=>!/ultra|wide|tele|macro|dual|triple|depth|超广|廣角|长焦|長焦|微距|双|三/.test(lab(d)))
         || back[0]).deviceId;
  }catch(e){return null}
}
async function cpBegin(){
  $('plIntro').hidden=true; $('plMeasure').hidden=false; $('plTip').hidden=true; cpReset(); CP.run=true; wake(true);
  $('plFake').hidden=!CP.demo; $('plVideo').hidden=CP.demo;
  if(CP.demo){ $('plStatus').textContent=L().stDemo; $('plCam').classList.add('on'); CP.state='measure'; cpDemoStart(); return }
  $('plStatus').textContent=L().stStarting; $('plCam').classList.remove('on');
  if(!window.isSecureContext||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia) return cpErr(L().errInsecure);
  try{
    const VID={width:{ideal:320},height:{ideal:240},frameRate:{ideal:30}};
    let st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},...VID}});
    if(!CP.run){st.getTracks().forEach(t=>t.stop());return}
    // Phones with several back lenses can hand us a "virtual" camera that hops between lenses
    // when a finger is close. Re-open the single main back lens (the one beside the flash).
    const want=await cpMainBackCamera(), cur=(st.getVideoTracks()[0].getSettings?st.getVideoTracks()[0].getSettings().deviceId:null);
    if(want&&want!==cur){ try{ const s2=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:{exact:want},...VID}}); st.getTracks().forEach(t=>t.stop()); st=s2 }catch(e){} }
    if(!CP.run){st.getTracks().forEach(t=>t.stop());return}
    CP.stream=st; CP.track=st.getVideoTracks()[0]; CP.camId=CP.track.getSettings?CP.track.getSettings().deviceId:null;
    const v=$('plVideo'); v.srcObject=st; v.muted=true; v.setAttribute('playsinline',''); await v.play().catch(()=>{});
    let torch=false; try{ const cap=CP.track.getCapabilities?CP.track.getCapabilities():{}; if(cap&&cap.torch){ await CP.track.applyConstraints({advanced:[{torch:true}]}); torch=true } }catch(e){}
    if(!torch){ $('plTip').textContent=L().tipTorch; $('plTip').hidden=false }
    // stop focus/white-balance hunting once the light has settled (where the phone allows it)
    setTimeout(()=>{ try{ const c=CP.track&&CP.track.getCapabilities?CP.track.getCapabilities():{}, adv={};
      if(c.focusMode&&c.focusMode.includes('manual'))adv.focusMode='manual';
      if(c.whiteBalanceMode&&c.whiteBalanceMode.includes('manual'))adv.whiteBalanceMode='manual';
      if(CP.track&&Object.keys(adv).length)CP.track.applyConstraints({advanced:[adv]}).catch(()=>{}) }catch(e){} },1200);
    if(!CP.cv){ CP.cv=document.createElement('canvas'); CP.cv.width=40; CP.cv.height=40; CP.cx=CP.cv.getContext('2d',{willReadFrequently:true}) }
    $('plStatus').textContent=L().stWait; cpLoop();
  }catch(e){
    const n=e&&e.name; cpErr(n==='NotAllowedError'||n==='SecurityError'?L().errDenied:n==='NotReadableError'||n==='TrackStartError'?L().errBusy:L().errOther);
  }
}
function cpLoop(){
  if(!CP.run)return; const v=$('plVideo');
  const next=()=>{ if(!CP.run)return; if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(()=>{cpFrame();next()}); else CP.raf=requestAnimationFrame(()=>{cpFrame();next()}) };
  next();
}
function cpFrame(){
  const v=$('plVideo'), vw=v.videoWidth, vh=v.videoHeight; if(!vw||!vh)return;
  CP.cx.drawImage(v,vw*.25,vh*.25,vw*.5,vh*.5,0,0,40,40);
  const px=CP.cx.getImageData(0,0,40,40).data; let r=0,g=0,b=0; for(let i=0;i<px.length;i+=4){r+=px[i];g+=px[i+1];b+=px[i+2]} const k=px.length/4; r/=k;g/=k;b/=k;
  cpSample(performance.now()/1000,r,g,b);
}
function cpSample(t,r,g,b){
  const finger=r>60&&r>1.5*g&&r>1.5*b;
  $('plCam').classList.toggle('on',finger);
  if(CP.state==='wait'){
    if(finger){ CP.state='measure'; CP.t0=t; CP.miss=0; $('plStatus').textContent=L().stSettle } else return;
  }
  if(!finger&&!CP.demo){ if(++CP.miss>12){ cpReset(); $('plStatus').textContent=L().stLost; } return }
  CP.miss=0;
  const el=t-CP.t0;
  if(el>=5){ CP.ts.push(t); CP.rv.push(r); CP.gv.push(g); if($('plStatus').textContent===L().stSettle) $('plStatus').textContent=L().stHold }
  const left=Math.max(0,60-el); $('plSec').textContent=Math.ceil(left); $('plArc').style.strokeDashoffset=326.7*(1-el/60);
  cpWave();
  if(el>=13&&t-CP.lastLive>=1&&CP.ts.length){ CP.lastLive=t; const i0=Math.max(0,CP.ts.findIndex(x=>x>=t-10)), ch=cpCh(i0); const res=cpAnalyze(CP.ts.slice(i0),ch.slice(i0)); if(res&&res.peaks>=6&&res.hr) $('plHr').textContent=Math.round(res.hr) }
  if(el>=60) cpFinish();
}
function cpCh(i0=0){ const rs=CP.rv.slice(i0), mr=rs.reduce((a,b)=>a+b,0)/Math.max(1,rs.length); return mr>245?CP.gv:CP.rv }
function cpWave(){
  const c=$('plWave'), x=c.getContext('2d'), W=c.width, H=c.height; x.clearRect(0,0,W,H);
  const v=cpCh(Math.max(0,CP.rv.length-200)), n=Math.min(150,v.length); if(n<20)return;
  const seg=v.slice(v.length-n-45>0?v.length-n-45:0), off=seg.length-n, d=[];
  for(let i=off;i<seg.length;i++){ let s=0,c2=0; for(let k=Math.max(0,i-22);k<=Math.min(seg.length-1,i+22);k++){s+=seg[k];c2++} d.push(s/c2-seg[i]) }
  let mn=Math.min(...d), mx=Math.max(...d); if(mx-mn<1e-6)return;
  x.strokeStyle='#8FDCF8'; x.lineWidth=5; x.lineJoin='round'; x.beginPath();
  d.forEach((y,i)=>{const px=i/(n-1)*W, py=H-12-(y-mn)/(mx-mn)*(H-24); i?x.lineTo(px,py):x.moveTo(px,py)}); x.stroke();
}
function cpDemoStart(){
  let t=0, nextBeat=0.3; CP.demoBeats=[]; CP.state='measure'; CP.t0=0;
  const pulse=tt=>{let p=0; for(const bt of CP.demoBeats){const dt=tt-bt; if(dt>=0&&dt<1)p+=Math.exp(-((dt-0.12)**2)/0.004)+0.35*Math.exp(-((dt-0.42)**2)/0.008)} return p};
  CP.timer=setInterval(()=>{ if(!CP.run)return;
    for(let k=0;k<4;k++){ t+=1/30;
      while(nextBeat<=t+1){ CP.demoBeats.push(nextBeat); nextBeat+=0.86+0.05*Math.sin(2*Math.PI*nextBeat/5)+(Math.random()-.5)*0.03 }
      if(CP.demoBeats.length>8) CP.demoBeats.splice(0,CP.demoBeats.length-8);
      const r=200+3*Math.sin(t/7)-6*pulse(t)+(Math.random()-.5)*0.6;
      cpSample(t,r,40,30); if(!CP.run)break; }
  },1000/30);
}
function cpStop(){
  CP.run=false; clearInterval(CP.timer); cancelAnimationFrame(CP.raf);
  if(CP.stream){ try{CP.track&&CP.track.applyConstraints({advanced:[{torch:false}]}).catch(()=>{})}catch(e){} CP.stream.getTracks().forEach(t=>t.stop()); CP.stream=null; CP.track=null }
  const v=$('plVideo'); if(v) v.srcObject=null;
  if(!sess.on&&!timer.on) wake(false);
}
function cpFinish(){
  const ts=CP.ts.slice(), vals=cpCh().slice(); cpStop(); CP.state='idle';
  const res=cpAnalyze(ts,vals), box=$('plResult'); $('plMeasure').hidden=true; box.hidden=false; $('pulse').scrollTop=0;
  if(!res||res.quality==='poor'||!res.rmssd||!res.hr){
    box.innerHTML=`<p class="pl-err">${L().poor}</p><p class="pl-note">${L().poorDoc}</p><div class="pl-acts"><button class="pl-btn" id="plRetry">${L().tryAgain}</button><button class="pl-btn2" id="plDone">${CP.then?(CP.kind==='before'?L().offerSkip:L().cont):L().done}</button></div>`; return }
  const r={score:cpScore(res.rmssd),hr:res.hr,rmssd:res.rmssd,at:Date.now()}; CP.last=r;
  if(!CP.demo&&CP.camId) LS.set('camId',CP.camId);
  let saved=L().demoNote, cmp='';
  if(!CP.demo){
    if(CP.kind==='before'){ cpData.before=r; cpData.after=null; sessBeforeAt=r.at; saved=L().savedBefore }
    else { cpData.after=r; saved=L().savedAfter;
      if(cpData.before&&cpData.before.at<r.at){ cmp=cmpSentence(cpData.before,r); cpData.hist=(cpData.hist||[]).concat([{b:cpData.before.score,a:r.score,at:r.at}]).slice(-10) } }
    LS.set('cp',cpData);
  }
  box.innerHTML=`<div class="pl-score">${r.score}<small>/100</small></div><p class="pl-level">${cpLevel(r.score)}</p>
    <span class="pl-q ${res.quality}">${res.quality==='good'?L().qGood:L().qFair}</span>
    <div class="pl-stats"><div><b>${Math.round(r.hr)}<small> bpm</small></b><span>${L().rHr}</span></div><div><b>${Math.round(r.rmssd)}<small> ms</small></b><span>${L().rHrv}</span></div><div><b>${res.beats}</b><span>${L().rBeats}</span></div></div>
    ${cmp?`<p class="pl-cmp">${cmp}</p>`:''}${!CP.demo&&(r.hr>=120||r.hr<=45)?`<p class="pl-note">${r.hr>=120?L().hrFast:L().hrSlow}</p>`:''}<p class="pl-saved">${saved}</p>
    <div class="pl-acts">${CP.then?`<button class="pl-btn" id="plGo">${CP.thenLabel||L().beginNow}</button>`:
      (CP.demo?`<button class="pl-btn" id="plDone">${L().done}</button>`:`<button class="pl-btn" id="plCal">${ICO_CAL}<span>${L().calI}</span></button><button class="pl-btn2" id="plDone">${L().done}</button>`)}</div>`;
}
let sessBeforeAt=0;
function withOffer(fn){ if(!cpAsk){fn();return} offerThen=fn; $('offer').hidden=false }
let offerThen=null;

/* ---------- navigation ---------- */
let manualScene=false;
function goTab(k){
  document.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-selected',b.dataset.go===k));
  document.querySelectorAll('section[data-tab]').forEach(s=>s.hidden=s.dataset.tab!==k);
  $('scene').classList.toggle('dim',k!=='today'); window.scrollTo(0,0); LS.set('tab',k);
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t)return;
  if(t.dataset.lang){lang=t.dataset.lang;LS.set('lang',lang);render();refreshDone();return}
  if(t.dataset.p){pat=t.dataset.p;LS.set('pat',pat);render();return}
  if(t.dataset.m&&t.closest('#mins')){mins=+t.dataset.m;LS.set('mins',mins);render();return}
  if(t.dataset.m&&t.closest('#tmins')){tmins=+t.dataset.m;LS.set('tmins',tmins);render();return}
  if(t.dataset.play){ac();play(t.dataset.play);return}
  if(t.dataset.bg){bgSel=t.dataset.bg;LS.set('bg',bgSel);render();if(bgSel!=='none'){ac();getBuf(bgSel==='bowl'?'bowl-strike':bgSel).catch(()=>{})}return}
  if(t.dataset.scene){scene=t.dataset.scene;manualScene=true;applyScene();render();return}
  if(t.dataset.sleep!=null&&t.closest('#sleepSeg')){sleepSet(+t.dataset.sleep);return}
  if(t.dataset.go){goTab(t.dataset.go);return}
  if(t.dataset.aurora){openAurora(t.dataset.aurora);return}
  switch(t.id){
    case 'featGo':{const r=rec(); pat=r.pat; mins=r.m; LS.set('pat',pat); LS.set('mins',mins); if(r.bg&&bgSel==='none'){bgSel=r.bg;LS.set('bg',bgSel)} render(); withOffer(startBreath); break}
    case 'qSit':withOffer(startTimer);break;
    case 'qSleep':ac();play('music-lake',true);sleepSet(30);$('psheet').hidden=false;renderPlayer();break;
    case 'qPulse':goTab('pulse');break;
    case 'sceneSound':ac();play(SCENES[scene].sound);break;
    case 'segMusic':listenSeg='music';render();break;
    case 'segNature':listenSeg='nature';render();break;
    case 'miniOpen':$('psheet').hidden=false;renderPlayer();break;
    case 'miniStop':closeAurora();stopAll();break;
    case 'stopAll':closeAurora();stopAll();$('psheet').hidden=true;syncLive();break;
    case 'psClose':$('psheet').hidden=true;syncLive();break;
    case 'auClose':e.stopPropagation();closeAurora();break;
    case 'sw-voice':voiceOn=!voiceOn;LS.set('voice',voiceOn);if(!voiceOn)silence();render();break;
    case 'sw-chime':chimeOn=!chimeOn;LS.set('chime',chimeOn);if(chimeOn)chime(true);render();break;
    case 'sw-int':intOn=!intOn;LS.set('int',intOn);render();break;
    case 'begin':withOffer(startBreath);break;
    case 'tstart':withOffer(startTimer);break;
    case 'sw-cp':cpAsk=!cpAsk;LS.set('cpAsk',cpAsk);render();break;
    case 'offerSkip':$('offer').hidden=true;{const f=offerThen;offerThen=null;f&&f()}break;
    case 'offerMeasure':$('offer').hidden=true;cpOpen('before',offerThen);offerThen=null;break;
    case 'cpBefore':cpOpen('before');break;
    case 'cpAfter':cpOpen('after');break;
    case 'cpDemo':cpOpen('demo');break;
    case 'plDemo':cpStop();cpOpen('demo',CP.then);break;
    case 'plStart':cpBegin();break;
    case 'plRetry':cpOpen(CP.kind,CP.then);break;
    case 'plCancel':{const f=CP.then;cpClose();if(f)f();}break;
    case 'plDone':{const f=CP.then;cpClose();if(f)f();}break;
    case 'plGo':{const f=CP.then;cpClose();if(f)f();}break;
    case 'calG':openGoogleCal(calSession());break;
    case 'calI':addPhoneCal(calSession());break;
    case 'plCal':if(CP.last)addPhoneCal(calReading(CP.last));break;
    case 'doneAfter':cpOpen('after',refreshDone,L().cont);break;
    case 'doneClose':silence();closeOverlay();render();break;
    case 'pause':{const s=sess.mode==='timer'?timer:sess; s.paused=!s.paused; t.textContent=s.paused?L().resume:L().pause; if(s.paused){silence();$('orb').style.transitionDuration='0s';Orb.freeze()}; break}
    case 'finish':silence(); sess.mode==='timer'?finishTimer(false):(sess.started?finishBreath(false):(sess.on=false,relevel(),closeOverlay())); break;
  }
});
$('psheet').addEventListener('click',e=>{if(e.target.id==='psheet'){$('psheet').hidden=true;syncLive()}});
$('aurora').addEventListener('click',e=>{ if(e.target.closest('button'))return; const a=$('aurora'); clearTimeout(openAurora.t); a.classList.toggle('bare'); if(!a.classList.contains('bare'))openAurora.t=setTimeout(()=>a.classList.add('bare'),5000) });
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&!$('aurora').hidden)closeAurora() });
document.addEventListener('keydown',e=>{ if(e.key==='Escape')closeAurora() });
$('volMusic').addEventListener('input',e=>{volM=+e.target.value;LS.set('volM',volM);relevel()});
$('volNature').addEventListener('input',e=>{volN=+e.target.value;LS.set('volN',volN);relevel()});
addEventListener('scroll',()=>$('topbar').classList.toggle('solid',scrollY>30),{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&CP.run&&!CP.demo){ cpErr(L().errHidden); return }
  if(!document.hidden){ if(sess.on||timer.on)wake(true); if(ctx&&ctx.state==='suspended'&&(CH.music||CH.nature||sess.on||timer.on))ctx.resume() }
});

/* ---------- start ---------- */
if(!Orb.init($('orbGL'))) $('orbGL').hidden=true;
applyScene(); render(); goTab(LS.get('tab','today')==='pulse'?'pulse':'today');
setInterval(()=>{ if(manualScene)return; const s=autoScene(); if(s!==scene){scene=s;applyScene();render()} },60000);
if('serviceWorker' in navigator&&location.protocol==='https:') addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
