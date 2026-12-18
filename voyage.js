(() => {
  "use strict";
  const canvas=document.getElementById('flight'),ctx=canvas.getContext('2d');
  const motion=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=n=>Math.min(1,Math.max(0,n)),tau=Math.PI*2;
  const stars=Array.from({length:340},()=>({
    a:Math.random()*tau,d:Math.random(),z:Math.random(),x:Math.random(),y:Math.random()
  }));
  let frame=0,epoch=0,mode='',last=0,elapsed=0;
  function stop(){cancelAnimationFrame(frame);frame=0;}
  function title(){
    mode='title';
    window.Voyage.finishScore();
    document.getElementById('haven').className='arrived';
    document.getElementById('begin').disabled=false;
  }
  function scene(name){
    stop();mode=name;
    const box=document.getElementById('haven');
    box.className='';epoch=performance.now();last=0;
    if(name==='battle')return;
    if(name==='intro'){
      document.getElementById('begin').disabled=true;
      if(motion.matches)title();
      else {void box.offsetWidth;box.className='journey';}
    }else box.className='docked';
    if(!motion.matches&&ctx)frame=requestAnimationFrame(draw);
    else if(name==='intro')title();
  }
  function star(x,y,r,alpha,color){
    ctx.globalAlpha=alpha;
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
    if(r>1.35){ctx.fillRect(x-r*3,y-.4,r*6,.8);ctx.fillRect(x-.4,y-r*3,.8,r*6);}
  }
  function fly(t,w,h){
    const speed=t*t*.22+t*.34,scale=Math.max(w,h);
    ctx.save();ctx.translate(w/2,h*(.43-.14*clamp(t/2)));ctx.rotate(.09*t);
    for(const s of stars){
      const depth=1-((s.z+speed)%1),r=(.025+s.d*.155)*scale/(depth+.012);
      const length=r*(.015+.052*t)/(depth+.14);
      const x=Math.cos(s.a),y=Math.sin(s.a);
      ctx.globalAlpha=Math.min(1,(1-depth)*1.6);
      ctx.strokeStyle=s.x<.25?'#ffdd9a':'#b4e7ff';ctx.lineWidth=.4+1.4*(1-depth);
      ctx.beginPath();ctx.moveTo(x*r,y*r);ctx.lineTo(x*(r+length),y*(r+length));ctx.stroke();
    }
    // Concentric brass star charts pass the camera at different depths.
    for(let i=0;i<3;i++){
      const z=1.9-t*.88+i*.36;
      if(z<.02)continue;
      const r=.17*scale/z;
      ctx.save();ctx.rotate((i%2?1:-1)*t*.32);ctx.globalAlpha=.8;
      ctx.strokeStyle=i%2?'#85eaff':'#ffdc92';
      ctx.lineWidth=1.15;
      for(const f of [1,.95]){ctx.beginPath();ctx.arc(0,0,r*f,0,tau);ctx.stroke();}
      ctx.beginPath();
      for(let j=0;j<96;j++){
        ctx.rotate(tau/96);ctx.moveTo(0,r);ctx.lineTo(0,r*(j%8?1.025:1.14));
        if(j%12===0){ctx.moveTo(-r*.04,r);ctx.lineTo(0,r*.82);ctx.lineTo(r*.04,r);}
      }
      ctx.stroke();ctx.restore();
    }
    const bloom=ctx.createRadialGradient(0,0,1,0,0,scale*(.14+.7*t**4/16));
    bloom.addColorStop(0,'#fff9e8');bloom.addColorStop(.15,'#ffe9aca8');bloom.addColorStop(.5,'#6bcfff5c');bloom.addColorStop(1,'#2789ff00');
    ctx.globalAlpha=1;ctx.fillStyle=bloom;ctx.fillRect(-w,-h,2*w,2*h);ctx.restore();
  }
  // Four paths are projected from an inclined orbit. The leading stars reach
  // the gate on the low downbeat, then leave a short expanding ring.
  const hues=['#ffdc80','#cc9dff','#ff8459','#79eaff'];
  function crossing(t,w,h){
    const p=(t-2.38)/3.52;
    if(p<0||p>1.3)return;
    const r=Math.min(w,h*.75),cx=w*.5,cy=h*.365;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(-.32);
    ctx.globalCompositeOperation='lighter';
    function position(i,u){
      const a=tau*(i/4+.58*u-.19),z=.26*Math.sin(a)*(1-u);
      const d=r*(.78-.64*u)*clamp((1-u)*4)/(1+z);
      return [Math.cos(a)*d,Math.sin(a)*d*.69,1/(1+z)];
    }
    if(p<1.15)for(const [i,hue] of hues.entries()){
      ctx.strokeStyle=hue;
      const fade=clamp(p*9)*clamp((1.15-p)*7);
      let [x,y,z]=position(i,p);
      for(let j=1;j<=26;j++){
        const [a,b]=position(i,p-j*.008);
        const f=1-j/27;
        ctx.globalAlpha=fade*f*f*.82;ctx.lineWidth=.35+2.2*f*z;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
        if(j%4===0)star(a+Math.sin(i+j)*4,b+Math.cos(j)*5,.85,fade*f,hue);
        x=a;y=b;
      }
      [x,y,z]=position(i,p);
      const halo=ctx.createRadialGradient(x,y,0,x,y,23*z);
      halo.addColorStop(0,hue);halo.addColorStop(1,hue+'00');
      ctx.fillStyle=halo;ctx.globalAlpha=fade*.7;ctx.fillRect(x-34,y-34,68,68);
      star(x,y,3.1*z,fade,'#fff9db');
    }
    if(p>.98){
      const q=clamp((p-.98)/.32),radius=(.03+.67*(1-(1-q)**2))*r;
      ctx.globalAlpha=(1-q)**2;
      ctx.strokeStyle='#ffe5a8';ctx.lineWidth=1.6;
      for(const k of [.94,1]){ctx.beginPath();ctx.arc(0,0,k*radius,0,tau);ctx.stroke();}
      for(let i=0;i<24;i++){
        ctx.rotate(tau/24);
        star(radius,0,i%3?.93:1.85,(1-q)**2,'#fff4d9');
      }
      star(0,0,12*(1-q),1-q,'#ffeeb8');
    }
    ctx.restore();
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(now-last<(mode==='intro'?22:39))return;
    last=now;elapsed=(now-epoch)/1000;
    const t=elapsed,w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(1.6,devicePixelRatio);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    if(mode==='intro'&&t>7.8)title();
    if(mode==='intro'&&t<2.55){
      ctx.globalAlpha=clamp((2.5-t)*2);
      ctx.fillStyle='#030a1e';ctx.fillRect(0,0,w,h);
      fly(t,w,h);
      if(t>1.8){ctx.fillStyle='#fff5d7';ctx.globalAlpha=clamp(1-Math.abs(t-2.13)*3.1);ctx.fillRect(0,0,w,h);}
      return;
    }
    for(let i=0;i<84;i++){
      const s=stars[i],y=(s.y+1-t*(.008+s.d*.017)%1)%1;
      star(w*s.x+Math.sin(t*.6+s.a)*9,h*y,.45+s.z*1.4,.18+.62*Math.sin(t*1.5+s.a)**2,s.z<.5?'#bafaff':'#ffe49b');
    }
    if(mode==='intro')crossing(t,w,h);
    const p=(t+1.45)%5.6;
    if(p<1.4){
      const x=w*(1.12-.92*p),y=h*(.025+.21*p);
      const g=ctx.createLinearGradient(x,y,x+w*.32,y-h*.073);
      g.addColorStop(0,'#fff8bc');g.addColorStop(.18,'#8cfcff');g.addColorStop(1,'#a0dcff00');
      ctx.globalAlpha=clamp(1.4-p);ctx.strokeStyle=g;ctx.lineWidth=1.8;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w*.32,y-h*.073);ctx.stroke();
      star(x,y,2.4,.95,'#fffcdb');
    }
    ctx.globalAlpha=1;
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();
    else if(mode!=='battle'&&!motion.matches&&!frame)frame=requestAnimationFrame(draw);
  });
  document.getElementById('splash').addEventListener('click',()=>{if(mode==='intro')title();});
  window.Voyage={scene,position:()=>mode==='intro'?(performance.now()-epoch)/1000:null};
})();

// Original score. Schedule against the audio clock to keep the pulse steady on mobile.
(() => {
  let ac,bgm,fx,space,clock,next,step,track='',enabled=false,effects=false;
  const hz=n=>440*2**((n-69)/12);
  function init(){
    if(!window.AudioContext)return false;
    if(!ac){
      ac=new AudioContext();
      const mix=ac.createDynamicsCompressor();mix.connect(ac.destination);
      bgm=ac.createGain();fx=ac.createGain();
      bgm.connect(mix);fx.connect(mix);
      space=ac.createDelay();space.delayTime.value=.37;
      const echo=ac.createGain();echo.gain.value=.19;
      bgm.connect(space);space.connect(echo);echo.connect(space);echo.connect(mix);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)ac.suspend().catch(()=>{});else if(enabled||effects)ac.resume().catch(()=>{});});
    }
    if(ac.state==='suspended'&&!document.hidden)ac.resume().catch(()=>{});
    return true;
  }
  function voice(target,pitch,t,duration,volume,type='sine',attack=.014,end=0){
    const o=ac.createOscillator(),g=ac.createGain();
    o.type=type;o.frequency.setValueAtTime(pitch,t);
    if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.87);
    g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(volume,t+attack);
    g.gain.exponentialRampToValueAtTime(.00001,t+duration);
    o.connect(g);g.connect(target);o.start(t);o.stop(t+duration+.01);
  }
  const port=[[50,57,61,66,69],[45,52,59,61,64],[47,54,57,62,66],[43,50,57,59,62],
              [42,49,57,61,64],[43,50,54,59,62],[40,47,55,59,62],[45,52,57,61,64]];
  const march=[[47,54,59,62,66],[43,50,55,59,62],[50,57,62,66,69],[45,52,57,61,64],
               [47,54,59,62,66],[40,47,55,59,64],[43,50,55,59,62],[42,49,58,61,66]];
  const tune=[
    [78,0,76,74],[73,0,0,69],[71,74,78,81],[79,0,78,0],
    [76,0,73,69],[71,74,0,78],[76,74,71,0],[73,0,69,0],
    [74,78,81,0],[83,0,81,76],[78,74,71,0],[67,69,71,74],
    [73,0,76,78],[79,78,74,0],[71,74,76,79],[76,0,73,0]
  ];
  // Scene cues in seconds from the first flight frame. Unlocking audio mid-flight
  // picks up at the current frame rather than restarting at the star tunnel.
  let cinema,beatIndex;
  const score=[];
  function chord(at,pitches,len,level){
    pitches.forEach((n,i)=>score.push([at+i*.029,n,len,level/(i?1.8:1),'sine',.17]));
  }
  function run(at,pitches,space){
    pitches.forEach((n,i)=>score.push([at+i*space,n,.92,.073,'triangle',.022]));
  }
  chord(0,[35,47,54,62],2.6,.17);
  run(.08,[59,66,71,74,78,81,83,86],.27);
  score.push([.13,42,1.97,.083,'sine',.75,620]);
  chord(2.13,[38,50,57,66,69,76],2.65,.19);
  run(2.18,[86,81,78,74,76],.36);
  chord(4.06,[43,50,59,66,69],2.4,.19);
  run(4.12,[67,71,74,78,81,83],.28);
  // Four bell notes follow the traces, resolving on the star gate.
  [74,78,81,86].forEach((n,i)=>{
    const t=4.8+i*.27;
    score.push([t,n,1.35,.048,'sine',.016],[t,n+12,.68,.023,'sine',.009]);
  });
  chord(5.88,[45,52,57,64,73],1.57,.17);
  run(5.97,[76,81,85,88],.24);
  chord(7.03,[38,50,57,66,74,78],2.6,.21);
  for(const t of [2.15,4.07,5.9,7.05])score.push([t,47,.66,.16,'sine',.016,37]);
  score.sort((a,b)=>a[0]-b[0]);
  function syncScore(){
    const now=Voyage.position();
    if(now===null||ac.state!=='running')return;
    while(beatIndex<score.length&&score[beatIndex][0]<=now+.22){
      const [at,n,len,gain,wave,att,end]=score[beatIndex++],late=Math.max(0,now-at);
      if(late>len*.65)continue;
      voice(cinema,hz(n),ac.currentTime+Math.max(.01,at-now),len-late,gain,wave,Math.min(att,(len-late)*.5),end);
    }
  }
  function schedule(){
    if(!enabled||document.hidden)return;
    if(track==='intro')return syncScore();
    const fight=track==='battle',beat=30/(fight?116:82);
    if(next<ac.currentTime-.1)next=ac.currentTime+.035;
    while(next<ac.currentTime+.36){
      const i=step%8,bar=Math.floor(step/8)%16,chord=(fight?march:port)[bar%8],t=next;
      if(i===0){
        for(const k of [0,2,3,4])voice(bgm,hz(chord[k]),t,beat*10,k?.051:.115,'sine',.33);
      }
      const n=chord[(fight?[0,2,1,3,0,1,4,2]:[1,3,2,4,3,2,4,3])[i]];
      voice(bgm,hz(n+(fight?0:12)),t,beat*3.7,i%2?.031:.052,'triangle');
      if(fight&&(i===0||i===3||i===4||i===6))voice(bgm,132,t,.32,.14,'sine',.006,39);
      if(i%2===0){
        const lead=fight?chord[[2,4,3,bar%2?1:2][i/2]]+12:tune[bar][i/2];
        if(lead){
          voice(bgm,hz(lead),t,beat*5,.08,'sine',.075);
          voice(bgm,hz(lead)*2.002,t,beat*2,.014,'sine',.02);
        }
      }
      step++;next+=beat;
    }
  }
  function set(place,music,sound){
    try{
      if(!init())return;
      const piece=place==='title'&&Voyage.position()!==null?'intro':place==='battle'?'battle':'port';
      const refreshPrompt=()=>{prompt.hidden=!(enabled&&track==='intro'&&ac.state==='suspended');};
      ac.onstatechange=refreshPrompt;
      const change=track!==piece||enabled!==music;
      track=piece;enabled=music;effects=sound;
      refreshPrompt();
      bgm.gain.setTargetAtTime(music?.48:0,ac.currentTime,.045);
      fx.gain.setTargetAtTime(sound?.58:0,ac.currentTime,.015);
      if(change){
        if(cinema){
          cinema.gain.setTargetAtTime(0,ac.currentTime,.12);
          const old=cinema;setTimeout(()=>old.disconnect(),1100);cinema=null;
        }
        if(piece==='intro'){cinema=ac.createGain();cinema.connect(bgm);beatIndex=0;}
        clearInterval(clock);step=0;next=ac.currentTime+.08;
        if(music){schedule();clock=setInterval(schedule,140);}
      }
    }catch{/* Silent play remains available. */}
  }
  function sound(key){
    if(!effects||!ac)return;
    const t=ac.currentTime;
    const ring=(notes,d=.085)=>notes.forEach((n,i)=>voice(fx,hz(n),t+i*d,.72,.105));
    if(key==='hit'||key==='direct'){
      voice(fx,510,t,.18,.09,'triangle',.003,52);
      voice(fx,155,t+.04,.36,.22,'sine',.005,34);
      if(key==='direct')voice(fx,100,t+.16,.5,.19,'triangle',.01,38);
    }else if(key==='step')voice(fx,288,t,.22,.085,'triangle',.02,725);
    else if(key==='heal')ring([71,74,78]);
    else if(key==='moon'){
      voice(fx,hz(50),t,1.45,.085,'sine',.12);
      ring([69,76,81,84,88],.135);
    }
    else if(key==='gate')ring([62,69,76,78,81],.1);
    else if(key==='victory')ring([62,66,69,74,78,81],.115);
    else if(key==='loss')ring([62,59,54,47],.18);
    else if(key==='tap')voice(fx,890,t,.105,.044,'sine',.007,1180);
    else if(key==='skill')ring([69,76,81],.045);
    else if(typeof key==='number')voice(fx,key,t,.31,.08,'sine',.01,key*1.42);
  }
  function finishScore(){
    document.getElementById('unmute').hidden=true;
    if(track==='intro')set('port',enabled,effects);
  }
  const prompt=document.getElementById('unmute');
  prompt.onclick=e=>{e.stopPropagation();init();prompt.hidden=true;};
  Object.assign(window.Voyage,{set,sound,finishScore});
})();
