{
const $=id=>document.getElementById(id), D=window.SITE, R=window.RUNS;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SKY='#8fd3ff',PINK='#ff5c8a',FAIL='#5d82a3',LINE='#2c5379',DEEP='#071b30';
const CFG=[['Op-G4','Claude Opus manages','hybrid'],['So-G4','Claude Sonnet manages','hybrid'],['ML-G4','Mistral Large manages','hybrid'],['G4-G4','Local Gemma manages','fully local']];
const by=c=>D.runs.filter(r=>r.cfg===c), beat=r=>r.held>D.olla, name=c=>CFG.find(x=>x[0]===c)[1];
const tip=$('tip');
const show=(e,t)=>{tip.textContent=t;tip.style.display='block';const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(innerWidth-w-8,e.clientX+14))+'px';tip.style.top=(e.clientY+h+24>innerHeight?e.clientY-h-12:e.clientY+16)+'px'};
const hide=()=>tip.style.display='none';
addEventListener('scroll',hide,{passive:true});
document.addEventListener('pointerover',e=>{const m=e.target.closest?.('[data-t]');if(m)show(e,m.dataset.t);else if(e.target.id!=='swarm')hide()});
const pick=(box,items,cur,fn)=>{box.innerHTML=items.map(([k,l])=>`<button data-k="${k}" aria-pressed="${k===cur}">${esc(l)}</button>`).join('');
  box.onclick=e=>{const b=e.target.closest('button');if(!b)return;for(const x of box.children)x.setAttribute('aria-pressed',x===b);fn(b.dataset.k)}};
const onSize=(el,fn)=>{let w=0;const ro=new ResizeObserver(()=>{if(el.clientWidth!==w){w=el.clientWidth;fn()}});ro.observe(el)};
const dot=(x,y,on,t,r=6,o=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${on?PINK:SKY}" stroke="${DEEP}" stroke-width="2" opacity="${o}"/><circle cx="${x}" cy="${y}" r="14" fill="transparent" data-t="${esc(t)}"/>`;

/* swarm */
{
const cv=$('swarm'),cx=cv.getContext('2d');let pts=[],panels=[],W=0,H=0,raf=0;
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const jit=D.runs.map(r=>r.a.map(()=>[rnd(),rnd(),rnd()]));
const lift=s=>Math.pow(Math.min(s,3.15)/3.15,3.2);
const WHY={limit:'Failed: lost too many blocks',crash:'Failed: error or time-out',none:'Failed: no result recorded'};
const layout=()=>{const q=devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;cv.width=W*q;cv.height=H*q;cx.setTransform(q,0,0,q,0,0);
  const cols=W<700?2:4,rows=4/cols,gap=W<700?14:26,left=30,pw=(W-left-gap*(cols-1))/cols,ph=H/rows;pts=[];panels=[];
  CFG.forEach(([c],i)=>{const x=left+(i%cols)*(pw+gap),y=Math.floor(i/cols)*ph,top=y+50,floor=y+ph-(W<700?66:84),pit=y+ph-26,G=c==='G4-G4'?20:10;
    panels.push({c,x,y,pw,top,floor,pit,G,first:i%cols===0});
    D.runs.forEach((r,ri)=>{if(r.cfg!==c)return;let seen=0;const wg=+r.win.slice(3,5),wn=+r.win.slice(6);
      r.a.forEach(([g,st,s],k)=>{const j=jit[ri][k],ok=st==='ok',px=x+(g+.1+.8*j[0])/G*pw;
        pts.push({x:px,y:ok?floor-lift(s)*(floor-top):floor+14+j[1]*(pit-floor-20),ok,win:k===wn&&g===wg,t:(g+j[2])/G,r,g,s,st})})})})};
const draw=T=>{cx.clearRect(0,0,W,H);cx.font='13px "Avenir Next","Segoe UI",system-ui,sans-serif';
  for(const p of panels){cx.textAlign='left';cx.fillStyle='#fff';cx.font='600 15px "Avenir Next","Segoe UI",system-ui,sans-serif';cx.fillText(W<700?name(p.c).replace(' manages','').replace('Claude ',''):name(p.c),p.x,p.y+16);
    cx.font='13px "Avenir Next","Segoe UI",system-ui,sans-serif';cx.fillStyle='#a9c3da';cx.fillText(by(p.c).filter(beat).length+' of 5 beat the classic',p.x,p.y+35);
    cx.strokeStyle=LINE;cx.lineWidth=1;for(const v of[1,2,3]){const y=p.floor-lift(v)*(p.floor-p.top);cx.globalAlpha=.55;cx.beginPath();cx.moveTo(p.x,y);cx.lineTo(p.x+p.pw,y);cx.stroke();cx.globalAlpha=1;if(p.first){cx.textAlign='right';cx.fillText(v,p.x-9,y+4)}}
    cx.beginPath();cx.moveTo(p.x,p.floor+6);cx.lineTo(p.x+p.pw,p.floor+6);cx.stroke();cx.textAlign='left';cx.fillText('Generation 1',p.x,p.pit+20);cx.textAlign='right';cx.fillText(p.G,p.x+p.pw,p.pit+20)}
  for(const pass of[0,1])for(const q of pts){if(q.win!==!!pass)continue;const a=(T-q.t)/.05;if(a<=0)continue;const e=Math.min(1,a),r=(q.ok?2.6:1.8)*(1+2.2*(1-e));
    cx.globalAlpha=q.ok?.72:.6;cx.fillStyle=q.ok?SKY:FAIL;cx.beginPath();cx.arc(q.x,q.y,r,0,7);cx.fill();
    if(pass){cx.globalAlpha=1;cx.strokeStyle='#fff';cx.lineWidth=2;cx.beginPath();cx.arc(q.x,q.y,6.5,0,7);cx.stroke()}}
  cx.globalAlpha=1};
const play=()=>{cancelAnimationFrame(raf);const t0=performance.now();const f=n=>{const T=(n-t0)/7000*1.06;draw(T);if(T<1.06)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)};
onSize(cv,()=>{cancelAnimationFrame(raf);layout();draw(9)});
$('replay').onclick=play;if(calm)$('replay').hidden=true;
const near=e=>{const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let m=null,d=144;for(const q of pts){const v=(q.x-x)**2+(q.y-y)**2-(q.win?20:0);if(v<d){d=v;m=q}}
  if(m)show(e,`${name(m.r.cfg)}, search ${m.r.seed}, generation ${m.g+1}\n${m.ok?'Search score '+m.s.toFixed(3):WHY[m.st]}${m.win?'\nSubmitted. Final test: '+m.r.held.toFixed(3)+(beat(m.r)?', above':', below')+' the classic (3.420)':''}`);else hide()};
cv.onpointermove=near;cv.onpointerdown=near;cv.onpointerleave=hide;
}

/* toy */
{
const N=90,cap=[],err=[];let s=3,z=0;const rnd=()=>(s=(s*48271)%2147483647)/2147483647;
for(let i=0;i<N;i++){cap.push(.55+.2*Math.sin(i/9)+.13*Math.sin(i/3.7+1)+.06*Math.sin(i*1.9));z=.5*z+(rnd()+rnd()+rnd()-1.5)*.13;err.push(z)}
const f=()=>{const m=$('margin').value/100,el=$('toy'),W=el.clientWidth,H=200,w=W/N;let lost=0,got=0,tot=0,o='';
  for(let i=0;i<N;i++){const r=Math.max(.04,cap[i]+err[i]-m),bad=r>cap[i];tot+=cap[i];if(bad)lost++;else got+=r;
    o+=`<rect x="${i*w+.5}" width="${Math.max(1,w-1.5)}" y="${H-r*H}" height="${r*H}" rx="1.5" fill="${bad?PINK:SKY}" opacity="${bad?1:.75}"/>`}
  o+=`<path d="M${cap.map((c,i)=>(i*w+w/2).toFixed(1)+','+(H-c*H).toFixed(1)).join('L')}" fill="none" stroke="#fff" stroke-width="2"/><text x="0" y="14" style="fill:#fff">White line: what the channel can carry</text><text x="${W}" y="14" text-anchor="end" style="fill:${PINK}">Lost</text>`;
  el.innerHTML=o;const L=lost/N*100;$('lost').textContent=Math.round(L)+'%';$('lost').style.color=L>10?PINK:'#fff';$('got').textContent=Math.round(got/tot*100)+'%'};
$('margin').oninput=f;onSize($('toy'),f);
}

/* embodied loop at the edge (concept illustration) */
{
const S=[
['Measure','The base station measures its own radio channels. The records are detailed. They can reveal where users move and how the network performs, so they stay on the site’s own server.',
 'Sending raw measurements to a cloud service would raise privacy and confidentiality questions. Here the cloud never receives them.','With every model on the server, no measurement has a reason to leave the site.'],
['Rehearse','The measurements calibrate the digital twin. New algorithms are tried there first, where they can fail without disturbing anyone.',
 'The twin runs on the edge server, next to the agents. It stays fixed during each generation, so all agents are scored under the same conditions.'],
['Search',['Local agents write programs, run them in the twin and study in detail where they fail. The cloud manager gets only scores and a summary written on site, and sends back new ideas.','Local agents write programs, run them in the twin and study in detail where they fail. The manager sits on the same server, so it can look at the detailed results too.'],
 'The cloud brings a stronger model, the site brings the detailed knowledge. The summary needs checking before it is sent, because notes about a tailored program can give away details of the site.','Nothing leaves the site. In return, the manager has to be a model small enough to run on the server.'],
['Deploy','The winning program goes to work in the base station. It is ordinary source code, not a neural network, so engineers can read it. The old algorithm stays ready as a fallback.',
 'In an O-RAN network, the search would run as an rApp. The program would be deployed as an xApp, or inside the radio node for functions as fast as link adaptation.'],
['Adapt','The surroundings change. A new building blocks the signal, fresh measurements update the twin, and the search starts again for the site as it is now.',
 'The cloud manager learns that scores have dropped and what kind of problem it is, not where the building stands.','The local manager can see in the twin what has changed and steer the search accordingly.']];
let mode='hybrid';let step=0,timer=0;const el=$('scene');
const city=(x,y,k,wire,extra)=>{const f=wire?'none':'#1d4a75',st=wire?`stroke="${SKY}" stroke-width="${1.4/k}"`:'',b=(X,w,h,c=f,q=st)=>{let o=`<rect x="${X}" y="${-h}" width="${w}" height="${h}" fill="${c}" ${q}/>`;
    if(!wire)for(let r=0;r<Math.floor((h-14)/17);r++)for(let i=0;i<Math.floor((w-8)/11);i++)o+=`<rect x="${X+7+i*11}" y="${-h+10+r*17}" width="5" height="8" fill="${(i*5+r*3+X)%4?'#2c6293':'#cfeaff'}"/>`;return o};
  const T=wire?`stroke="${SKY}" stroke-width="${1.6/k}"`:'stroke="#fff" stroke-width="3"';
  return `<g transform="translate(${x},${y}) scale(${k})">`+b(0,46,110)+b(50,40,70)+b(250,50,120)
    +`<path d="M125-205L112 0M125-205L138 0M121-140H129M118-95L134-60M132-95L116-60M115-45L137-12M135-45L113-12" fill="none" ${T}/><path d="M113-206V-176M137-206V-176M125-214V-190" ${T} stroke-linecap="round"/>`
    +(extra?b(165,42,95,wire?'none':PINK,wire?`stroke="${PINK}" stroke-width="${2.4/k}"`:''):'')
    +`<path d="${extra?'M133-190L183-95':'M133-190L226-24'}" stroke="${extra?PINK:'#fff'}" stroke-width="${(wire?1.4:2.5)/(wire?k:1)}" stroke-dasharray="7 6" fill="none"/>`
    +`<rect x="220" y="-22" width="12" height="21" rx="2.5" fill="${wire?'none':'#fff'}" ${st}/></g>`};
const draw=()=>{const W=el.clientWidth,wide=W>=760,H=wide?500:670;el.style.height=H+'px';
  const gy=wide?440:305,ck=wide?Math.min(1.4,W*.4/300):Math.min(1,W*.82/300),cx=2,R=wide?{x:W*.47,y:170,w:W*.53-1,h:270}:{x:1,y:365,w:W-2,h:255};
  const tk=R.w*.46/300,tx=R.x+16,ty=R.y+R.h-22,ax=R.x+R.w*.79,ay=R.y+R.h*.56,cl=wide?[ax,62]:[W-58,48],top=[cx+125*ck,gy-214*ck],twt=[tx+125*tk,ty-225*tk],ex=step===4,hy=mode==='hybrid',my=hy?0:R.y+(wide?44:36);
  const rack=Math.min(150,R.w*.36),lit=i=>step===i,q=wide?1:.8;
  const mx=hy&&!wide?W-23:ax,m0=hy?cl[1]+(wide?36:26):my+22;
  const E=[[[0,4],wide?`M${top[0]+14},${top[1]}Q${(top[0]+twt[0])/2},${top[1]-70} ${twt[0]},${twt[1]}`:`M${top[0]},${gy+4}L${twt[0]},${twt[1]}`],
    [[2],`M${ax-rack/2-6},${ay-9}H${tx+300*tk+6}`,!wide],[[1,2],`M${tx+300*tk+6},${ay+9}H${ax-rack/2-6}`,!wide],
    [[2],`M${mx-7},${m0}V${ay-62}`,!hy],[[2],`M${mx+7},${ay-62}V${m0}`,!hy],
    [[3],wide?`M${ax},${R.y+R.h}V${R.y+R.h+34}H${top[0]}V${gy+4}`:`M${ax},${R.y+R.h}v20H-7V${gy+26}H${top[0]}V${gy+4}`]];
  const tx_=(x,y,t,a='middle',c='#fff',z=14)=>`<text x="${x}" y="${y}" text-anchor="${a}" style="fill:${c};font-size:${z}px;font-weight:600">${t}</text>`;
  let o=`<rect x="0" y="${gy}" width="${wide?R.x-24:W}" height="3" fill="${SKY}" opacity=".5"/>`+city(cx,gy,ck,false,ex)
   +`<rect x="${R.x}" y="${R.y}" width="${R.w}" height="${R.h}" rx="12" fill="${DEEP}" stroke="${LINE}" stroke-width="2"/>`+tx_(R.x+R.w-16,R.y+R.h-16,'Edge server at the site','end')
   +`<g opacity="${step===2||step===3?.6:1}">${city(tx,ty,tk,true,ex)}</g>`+tx_(tx+300*tk,ty-150*tk-(wide?8:4),wide?'Digital twin':'Twin','end',SKY)
   +(hy?`<path d="M${cl[0]-52*q},${cl[1]+26*q}a${22*q},${22*q} 0 0 1 ${6*q},${-43*q}a${34*q},${34*q} 0 0 1 ${62*q},${-8*q}a${24*q},${24*q} 0 0 1 ${34*q},${51*q}z" fill="${SKY}"/>`+tx_(cl[0]+1,cl[1]+(wide?10:7),'Manager','middle',DEEP,wide?15:13)
      +`<line x1="0" x2="${W}" y1="${wide?106:86}" y2="${wide?106:86}" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 6"/>`+tx_(0,wide?96:77,wide?'Measurements stay on site, below this line':'Measurements stay below','start','#fff',wide?14:13)
     :`<rect x="${ax-rack/2}" y="${my-18}" width="${rack}" height="36" rx="18" fill="${SKY}"/>`+tx_(ax,my+5,'Manager','middle',DEEP,wide?15:13))
   +(wide?tx_((tx+300*tk+ax-rack/2)/2,ay-19,'programs','middle',SKY,13)+tx_((tx+300*tk+ax-rack/2)/2,ay+30,'full results','middle',SKY,13)
      +tx_(mx-17,hy?146:my+38,'ideas','end',SKY,13)+tx_(mx+17,hy?146:my+38,hy?'summary':'full results','start',SKY,13):'')
   +`<rect x="${ax-rack/2}" y="${ay-58}" width="${rack}" height="116" rx="8" fill="#12365a" stroke="${lit(2)?'#fff':LINE}" stroke-width="2"/>`+tx_(ax,ay-32,'Agents');
  for(let i=0;i<10;i++){const best=step>=3&&i===7;o+=`<circle cx="${ax+(i%5-2)*rack*.18}" cy="${ay+(i<5?0:28)}" r="${rack*.068}" fill="${best?PINK:SKY}" opacity="${best||step!==3?1:.35}">${lit(2)&&!calm?`<animate attributeName="opacity" values="1;.25;1" dur="1.2s" begin="${-i*.31}s" repeatCount="indefinite"/>`:''}</circle>`}
  for(const[on,d,sh]of E){const a=on.includes(step),c=step===3?PINK:'#fff';o+=`<path d="${d}" fill="none" stroke="${a?c:SKY}" stroke-width="${a?3:1.5}" opacity="${a?1:.3}" stroke-linejoin="round"/>`;
    if(a&&!calm)for(let i=0;i<(sh?1:3);i++)o+=`<circle r="${sh?4.5:5.5}" fill="${c}"><animateMotion dur="2.1s" begin="${-i*.7}s" repeatCount="indefinite" path="${d}"/></circle>`}
  el.innerHTML=o};
const set=i=>{step=i;const s=S[i],l=mode==='local';$('lt').textContent=s[0];$('lp').textContent=Array.isArray(s[1])?s[1][+l]:s[1];$('ln').textContent=l&&s[3]||s[2];
  [...$('loopsteps').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));draw()};
const stop=()=>{clearInterval(timer);timer=0;$('loopplay').textContent='Play the loop'};
pick($('loopsteps'),S.map((s,i)=>[i,s[0]]),0,k=>{stop();set(+k)});
pick($('loopmode'),[['hybrid','Manager in the cloud (hybrid)'],['local','Manager on the server (fully local)']],mode,k=>{mode=k;set(step)});
$('loopplay').onclick=()=>{if(timer)return stop();set(0);$('loopplay').textContent='Pause';timer=setInterval(()=>set((step+1)%5),5000)};
set(0);onSize(el,draw);
}

/* placement */
{
const mgr=document.createElement('div'),ag=document.createElement('div');mgr.className=ag.className='unit';mgr.id='mgr';
mgr.innerHTML='<h3>Manager</h3><p>Proposes five ideas per generation</p>';ag.innerHTML='<h3>Ten agents</h3><p>Write, run and fix code</p><div class="pool">'+'<i></i>'.repeat(10)+'</div>';
const P={hybrid:['ze','zc','About $3.40','in the cloud per search','4 of 5','searches beat the classic algorithm','Claude Opus manages, Gemma agents run locally. The manager makes about a dozen short calls per generation, and those include the code each agent wrote, while the agents’ long write-and-test sessions run on the server.'],
local:['ze','ze','$0','in the cloud per search','2 of 5','searches beat the classic algorithm','Gemma does both jobs on one server. These searches ran for 20 generations instead of 10, because they were still improving.'],
cloud:['zc','zc','$21 or more','in the cloud per search, estimated','1 of 1','published search beat it','GPT-5.4 in both roles. The published search used twenty agents per generation and had the highest score of all (3.537). With ten agents, as in our searches, we estimate about $12.']};
const set=k=>{const p=P[k];$(p[1]).insertBefore(mgr,$(p[1]).children[1]||null);$(p[0]).insertBefore(ag,$(p[0])===$('ze')?$('evalu'):null);
  $('pc').textContent=p[2];$('pcl').textContent=p[3];$('pr').textContent=p[4];$('prl').textContent=p[5];$('pn').textContent=p[6]};
pick($('place'),[['hybrid','Hybrid'],['local','Fully local'],['cloud','Fully cloud']],'hybrid',set);set('hybrid');
}

/* inside a run */
{
const L={op5:'Opus, the lucky one',op3:'Opus, the unlucky one',so3:'Sonnet'};
const S={op5:'A plain feedback rule scores 2.96 at once. In generation 2 the manager combines it with a statistical estimate of the signal, and every later gain is fine-tuning of that hybrid. Final test: 3.487, the best of all our searches.',
op3:'Generation 1 yields nothing that works. In response the manager asks for very large safety margins, and much of the search goes into undoing that caution. Final test: 3.271, below the classic algorithm (3.420).',
so3:'The first scores are low, then a two-speed hybrid takes over in generation 3. From generation 7 on, all five ideas are small variations of it. This is also the one search where a manager changed its mind about a dead end. Final test: 3.416, just below the classic algorithm.'};
let run='op5',gen=0;
const val=a=>a.status==='ok'?a.score.toFixed(3):{limit:'lost too many blocks',crash:'error or time-out',none:'no result'}[a.status];
const climb=()=>{const el=$('climb'),W=el.clientWidth,l=34,r=W<600?12:150,X=g=>l+g/9*(W-l-r),Y=s=>205-(s-0)/3.2*190;let o='';
  for(const v of[1,2,3])o+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${LINE}"/><text x="${l-10}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
  for(let g=0;g<10;g++)o+=`<text x="${X(g)}" y="226" text-anchor="middle">${g+1}</text>`;
  for(const k of Object.keys(L).sort((a,b)=>(a===run)-(b===run))){const on=k===run,p=R[k].gens.map((g,i)=>[X(i),g.best?Y(g.best.score):Y(0)]);
    o+=`<path d="M${p.map(q=>q.join()).join('L')}" fill="none" stroke="${on?'#fff':SKY}" stroke-width="${on?3:2}" opacity="${on?1:.45}"/>`;
    if(on)o+=`<circle cx="${p[gen][0]}" cy="${p[gen][1]}" r="8" fill="#fff"/>`+(W<600?'':`<text x="${W-r+14}" y="${p[9][1]+5}" style="fill:#fff">${L[k]}</text>`)}
  el.innerHTML=o+`<text x="${l}" y="8">Best search score so far, by generation</text>`};
const cut=t=>{const m=t.match(/^.{12,150}?[.:](?=\s)/s);const h=m?m[0]:t.slice(0,140)+'…';return h.length<t.length&&m?h.slice(0,-1):h};
const draw=()=>{const g=R[run].gens[gen],best=g.best&&g.best.ws;climb();$('story').textContent=S[run];
  $('steps').innerHTML=R[run].gens.map((_,i)=>`<button data-g="${i}" aria-label="Generation ${i+1}" aria-pressed="${i===gen}">${i+1}</button>`).join('');
  $('ideas').innerHTML=g.ideas.map(d=>`<div class="idea"><b>${esc(cut(d.text))}</b><div>${d.agents.map(a=>`<div class="res${a.ws===best?' top':''}">${a.ws===best?'<strong>Best so far: '+val(a)+'</strong>':val(a)}<div class="bar"><i style="width:${a.score?a.score/3.2*100:0}%"></i></div></div>`).join('')}</div><details><summary>Full idea</summary><div class="txt">${esc(d.text)}</div></details></div>`).join('');
  $('unl').textContent=(g.ideas.every(d=>d.agents.length===1)?'Only five agents ran in this generation, one per idea.':'Each idea goes to two agents.')+' Bars show the search score each one reached. Ideas are quoted as the manager wrote them; names like gen02-0027 refer to earlier programs, with generations counted from 0.';
  $('know').textContent=g.knowledge.replace(/^#+ /gm,'').replace(/\*\*/g,'');$('code').textContent=R[run].code};
pick($('which'),Object.entries(L),run,k=>{run=k;draw()});
$('steps').onclick=e=>{const b=e.target.closest('button');if(b){gen=+b.dataset.g;draw();$('steps').children[gen].focus()}};
draw();onSize($('climb'),climb);
}

/* race */
{
$('race').innerHTML=CFG.map(([c,n,k])=>`<div><h3>${n}</h3><div class="note">${k}</div><svg id="r-${c}" height="260" role="img" aria-label="${n}: ${by(c).filter(beat).length} of 5 searches ended above the classic algorithm"></svg><div id="o-${c}" style="min-height:76px;margin-top:8px"></div></div>`).join('');
let drawn={};
const one=c=>{const el=$('r-'+c),W=el.clientWidth,G=c==='G4-G4'?20:10,l=30,X=g=>l+g/(G-1)*(W-l-12),Y=s=>232-(s-3.1)/.45*220,rs=by(c),d=drawn[c];let o='';
  for(const v of[3.1,3.2,3.3,3.4,3.5])o+=`<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#fff" opacity=".1"/><text x="${l-6}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
  o+=`<clipPath id="c-${c}"><rect x="${l-8}" y="0" width="${W}" height="232"/></clipPath><line x1="${l}" x2="${W}" y1="${Y(D.olla)}" y2="${Y(D.olla)}" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${l}" y="254">Generation 1</text><text x="${W}" y="254" text-anchor="end">${G}</text>`;
  rs.forEach((r,i)=>{const op=d==null?.85:d===i?1:.12;let p='',pen=false;r.curve.forEach((v,g)=>{if(v==null){pen=false;return}p+=(pen?'L':'M')+X(g).toFixed(1)+','+Y(v).toFixed(1);pen=true});
    o+=`<path d="${p}" clip-path="url(#c-${c})" fill="none" stroke="${beat(r)?PINK:SKY}" stroke-width="${d===i?3.5:2}" opacity="${op}"/>`;
    if(r.held>3.1)o+=dot(X(G-1),Y(r.held),beat(r),`${name(c)}, search ${r.seed}\nFinal test ${r.held.toFixed(4)}`,d===i?8:5.5,op)});
  el.innerHTML=o;const r=rs[d];$('o-'+c).innerHTML=d==null?`<span class="big">${rs.filter(beat).length} of 5</span>above the line`:`<span class="big">${r.held.toFixed(3)}</span>${beat(r)?'above':'below'} the line (${beat(r)?'+':'−'}${Math.abs((r.held/D.olla-1)*100).toFixed(1)}%)`};
const all=()=>CFG.forEach(([c])=>one(c));
$('draw').onclick=()=>{CFG.forEach(([c])=>{let n;do n=Math.floor(Math.random()*5);while(n===drawn[c]);drawn[c]=n});all()};
$('undraw').onclick=()=>{drawn={};all()};onSize($('race'),all);
}

/* cost */
{
const P=[...D.runs.map(r=>({c:r.cfg,x:r.cost,y:r.held,t:`${name(r.cfg)}, search ${r.seed}\n${r.held.toFixed(3)} for ${r.cost?'$'+r.cost.toFixed(2)+(r.cfg==='ML-G4'?' (estimated)':''):'no cloud cost'}`})),{x:1.9,y:3.4296,t:'Mistral Large in both roles, fully cloud\n3.430 for about $1.90 (estimated), one search'}];
onSize($('cost'),()=>{const el=$('cost'),W=el.clientWidth,s=W<600,l=38,r=s?16:50,lg=v=>v?Math.log10(v/.12)/Math.log10(30/.12):0,X=v=>l+16+lg(v)*(W-l-r-16),Y=v=>350-(v-3.1)/.48*330;let o='';
  for(const v of[3.1,3.2,3.3,3.4,3.5])o+=`<line x1="${l}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="${LINE}" opacity=".6"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end">${v}</text>`;
  o+=`<line x1="${l}" x2="${W}" y1="${Y(D.olla)}" y2="${Y(D.olla)}" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${W}" y="${Y(D.olla)+18}" text-anchor="end" style="fill:#fff">Classic algorithm</text>`;
  for(const[v,t]of[[0,'Free'],[.3,'$0.30'],[1,'$1'],[3,'$3'],[10,'$10'],[21,'$21']])o+=`<text x="${X(v)}" y="374" text-anchor="middle">${t}</text>`;
  o+=`<text x="${W}" y="396" text-anchor="end">Cloud cost per search (log scale)</text>`;
  for(const p of P)if(p.y>3.1)o+=dot(X(p.x),Y(p.y),p.y>D.olla,p.t,7);
  o+=`<circle cx="${X(21)}" cy="${Y(D.gpt54)}" r="7" fill="${DEEP}" stroke="${PINK}" stroke-width="3" data-t="GPT-5.4 in both roles, published run&#10;3.537 for about $21 or more (estimated)"/>`;
  const T=(x,y,t,a='middle')=>o+=`<text x="${x}" y="${y}" text-anchor="${a}" style="fill:#fff">${t}</text>`;
  T(X(0)-6,Y(3.4646)-16,s?'Local':'Fully local','start');T(X(.3),Y(3.2365)+24,'Mistral');T(X(1.7),Y(3.1501)+24,'Sonnet');T(X(3.4),Y(3.4871)-16,'Opus');T(X(21),Y(D.gpt54)-16,s?'GPT-5.4':'GPT-5.4, all cloud',s?'end':'middle');
  if(!s)T(X(1.9)-14,Y(3.4296)-10,'Mistral, all cloud','end');
  el.innerHTML=o});
}

/* channel estimation */
{
let ch='umi';const C=[['Op-G4','Opus manages Gemma'],['G4-G4','Gemma, fully local'],['OSS-OSS','GPT-OSS 120B, fully local']],med=v=>{v=[...v].sort((a,b)=>a-b);const m=v.length>>1;return v.length%2?v[m]:(v[m-1]+v[m])/2};
const f=()=>{const el=$('ce'),W=el.clientWidth,max=ch==='umi'?62:15,ref=D.ceref[ch],X=v=>6+v/max*(W-16);let o='';
  for(let v=0;v<=max;v+=ch==='umi'?10:5)o+=`<line x1="${X(v)}" x2="${X(v)}" y1="26" y2="286" stroke="${LINE}" opacity=".6"/><text x="${X(v)}" y="304" text-anchor="middle">${v}</text>`;
  o+=`<line x1="${X(ref.gpt54)}" x2="${X(ref.gpt54)}" y1="20" y2="286" stroke="#fff" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${X(ref.gpt54)}" y="13" text-anchor="middle" style="fill:#fff">Published GPT-5.4 run</text><text x="6" y="326">← Better: smaller error</text>`;
  C.forEach(([c,n],i)=>{const v=D.ce.filter(r=>r.cfg===c).map(r=>r[ch]),y=80+i*86,m=med(v),k=v.filter(x=>x<ref.gpt54).length;
    o+=`<text x="6" y="${y-26}" style="fill:#fff;font-size:15px;paint-order:stroke;stroke:${DEEP};stroke-width:6px">${n}: ${k} of ${v.length} better</text><line x1="${X(Math.min(...v))}" x2="${X(Math.max(...v))}" y1="${y}" y2="${y}" stroke="${SKY}" opacity=".35" stroke-width="2"/>`;
    v.forEach(x=>o+=dot(X(x),y,x<ref.gpt54,`${n}\nError ${x.toFixed(1)}, median ${m.toFixed(1)}`,7));o+=`<rect x="${X(m)-1.5}" y="${y-15}" width="3" height="30" fill="#fff"/>`});
  el.innerHTML=o;$('cen').textContent=`Error is the normalised validation error. For scale, a textbook least-squares estimator scores ${ref.ls} and the theoretical reference (LMMSE) ${ref.lmmse}.`+(ch==='umi'?' Opus against local Gemma, searches better than GPT-5.4: Fisher exact p = 0.82.':' The search never saw this channel type.')};
pick($('chan'),[['umi','City channel used in the search'],['rma','Rural channel never seen']],'umi',k=>{ch=k;f()});onSize($('ce'),f);
}
$('tab').innerHTML=CFG.map(([c,n])=>by(c).map(r=>`<tr><td>${n}</td><td>${r.seed}</td><td>${r.held.toFixed(4)}${beat(r)?' (above classic)':''}</td><td>${r.cost?'$'+r.cost.toFixed(2)+(c==='ML-G4'?' est.':''):'$0'}</td></tr>`).join('')).join('')+`<tr><td>Classic algorithm (OLLA)</td><td></td><td>3.4196</td><td></td></tr>`;
}
