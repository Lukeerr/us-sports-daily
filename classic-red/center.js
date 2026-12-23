// 比赛中心（按星期看比分、逐节得分、本场之最）和单场数据统计页。
const Center=(()=>{
  const $=i=>document.getElementById(i),num=v=>parseFloat(v)||0,DAY=864e5;
  let x=null,day='',of='',turn=0,boxes={},want='';
  const list=()=>x.games().filter(g=>!g.off),done=g=>g.hs!=null||!!g.live;
  const shift=(d,n)=>new Date(Date.parse(d)+n*DAY).toISOString().slice(0,10);
  const monday=d=>shift(d,-(new Date(d).getUTCDay()+6)%7);
  // 读过的数据先留着，自动刷新时表格不会闪回空白；进行中的比赛每次都重新读
  const load=g=>GamePhotos.box(g.espn).then(b=>b?boxes[g.id]=b:boxes[g.id]||null,()=>boxes[g.id]||null);
  const status=g=>g.live?`<em>${period(g.live)}${g.live.name==='STATUS_HALFTIME'||!g.live.clock?'':' '+esc(g.live.clock)}</em>`:g.hs!=null?(g.ot?x.extra(g)+'结束':'已结束'):g.tbd?'时间待定':clock(g.t);
  const ICON={stats:'<path d="M3 3v18h18M7 15l4-5 3 3 5-7"/>',match:'<path d="M5 3h14v18H5zM8.500 8h7M8.500 12h7M8.500 16h4"/>',talk:'<path d="M4 5h16v11h-9l-5 4v-4H4z"/>'};
  const act=(to,text,id,on)=>`<button type="button" data-id="${esc(id)}" data-to="${to}"${on?' aria-current="page"':''}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${ICON[to]}</svg>${text}</button>`;

  /* 逐节得分 */
  function lines(g,b){
    const L=b?.line,M=!!g.lg,n=L?Math.max(L.away?.length||0,L.home?.length||0):0,E=M&&b?.rhe;
    if(!n)return '';
    const head=Array.from({length:n},(_,i)=>M?i+1:'一二三四'[i]||(n>5?'加'+(i-3):'加时'));
    const row=(t,l,s,e)=>`<tr><th scope="row">${nm(t)}</th>${head.map((_,i)=>`<td>${l?.[i]??''}</td>`).join('')}${e?`<td>${e[0]}</td><td>${e[1]}</td>`:''}<td>${s}</td></tr>`;
    return `<table class="gl"><thead><tr><td></td>${head.map(h=>`<th scope="col">${h}</th>`).join('')}${E?'<th scope="col">安打</th><th scope="col">失误</th>':''}<th scope="col">总分</th></tr></thead><tbody>${row(g.a,L.away,g.as,E?.away)}${row(g.h,L.home,g.hs,E?.home)}</tbody></table>`}
  const KING={NFL:[['传球王','passing','passingYards'],['冲球王','rushing','rushingYards'],['接球王','receiving','receivingYards']],MLB:[['安打王','batting','hits'],['打点王','batting','RBIs'],['三振王','pitching','strikeouts']]};
  function kings(g,b){
    if(!b)return '';
    const top=(side,c,k)=>b.players[side].filter(p=>num(p.s[c]?.[k])>0).sort((p,q)=>num(q.s[c][k])-num(p.s[c][k]))[0];
    const cell=(p,c,k)=>p?`<td title="${esc(p.name)}">${esc(short(p.name))}</td><td>${esc(p.s[c][k])}</td>`:'<td>-</td><td></td>';
    return `<table class="gk"><thead><tr><td></td><th scope="col">${nm(g.a)}</th><td></td><th scope="col">${nm(g.h)}</th><td></td></tr></thead><tbody>${KING[g.lg?'MLB':'NFL'].map(([n,c,k])=>`<tr><th scope="row">${n}</th>${cell(top('away',c,k),c,k)}${cell(top('home',c,k),c,k)}</tr>`).join('')}</tbody></table>`}
  const short=n=>n.length>17?n.replace(/^(\S)\S*\s+/,'$1. '):n;

  /* 比赛中心 */
  function games(){
    const all=list(),lg=x.lg(),n={};for(const g of all){const d=dayOf(g.t);n[d]=(n[d]||0)+1}
    const days=Object.keys(n).sort(),today=dayOf(Date.now());
    if(of!==lg){of=lg;day=''}
    if(!day)day=n[today]?today:days.filter(d=>d<today).at(-1)||days[0]||today;
    const m=monday(day),prev=days.filter(d=>d<m).at(-1),next=days.find(d=>d>=shift(m,7));
    $('gd-prev').disabled=!prev;$('gd-prev').dataset.day=prev||'';$('gd-next').disabled=!next;$('gd-next').dataset.day=next||'';
    $('gd').innerHTML=Array.from({length:7},(_,i)=>{const d=shift(m,i);return `<button type="button" data-day="${d}"${d===day?' aria-current="date"':''}><span>星期${'一二三四五六日'[i]}</span><span>${d.slice(5)}</span><b>${n[d]||0}场比赛</b></button>`}).join('');
    const l=all.filter(g=>dayOf(g.t)===day).map(x.view),me=++turn;
    const row=(t,s,o,w)=>`<span class="gr${w?' w':''}">${logo('nfl',t,x.on)}<b>${nm(t)}</b><strong>${s??''}</strong></span>`;
    $('gc').innerHTML=l.map(g=>{const d=done(g),a=row(g.a,d?g.as:null,0,d&&g.as>g.hs),h=row(g.h,d?g.hs:null,0,d&&g.hs>g.as),b=boxes[g.id];
      const rec=t=>g.type==='REG'?`<span>${nm(t)} ${x.record(t,g.t)}</span>`:'';
      return `<article class="gc${g.id===want?' sel':''}" data-card="${esc(g.id)}"><div class="gt">${d?`<button type="button" class="gs2" data-id="${esc(g.id)}" data-to="stats" aria-label="${nm(g.a)}对${nm(g.h)}数据统计">${a}${h}</button>`:`<div class="gs2">${a}${h}</div>`}<div class="gs"><b>${status(g)}</b>${watchLink(g)}</div></div>`
        +(d?`<div class="ga">${act('stats','数据统计',g.id)}${act('match','比赛战报',g.id)}</div><div data-box="${esc(g.id)}">${lines(g,b)+kings(g,b)||`<p class="tip">${x.on?'正在读取比赛数据…':'网页预览版读不到单场数据。'}</p>`}</div>`:`<div class="rec">${rec(g.a)}${rec(g.h)}<span>${g.lg?esc(g.round):stage(g).replaceAll(' ','')}</span></div>`)+'</article>'}).join('')||'<p class="none">这一天没有比赛，可以点上面有场次的日期。</p>';
    $('gb-h').textContent=`${label(day)}表现排行`;
    const D=l.filter(done);if(!D.length){$('gb').innerHTML='<p class="tip">比赛开始后显示。</p>';return}
    best(D);
    if(x.on)Promise.all(D.map(g=>load(g).then(b=>{if(me!==turn)return;const e=$('gc').querySelector(`[data-box="${CSS.escape(g.id)}"]`);if(e)e.innerHTML=b?lines(g,b)+kings(g,b):'<p class="tip">没能读取这场的数据，请稍后点“刷新”。</p>'}))).then(()=>{if(me===turn)best(D,true)})}
  // 球员的主要数据，四到五项
  function four(p){
    const s=p.s,pick=(c,l)=>l.map(([n,k])=>[n,s[c][k]??'0']);
    if(s.pitching&&num(s.pitching['fullInnings.partInnings'])>=2)return pick('pitching',[['局数','fullInnings.partInnings'],['三振','strikeouts'],['失分','runs'],['被安打','hits']]);
    if(s.batting)return pick('batting',[['安打','hits'],['打点','RBIs'],['全垒打','homeRuns'],['得分','runs']]);
    if(num(s.passing?.passingYards)>=60)return pick('passing',[['传球码','passingYards'],['达阵','passingTouchdowns'],['成功','completions/passingAttempts'],['抄截','interceptions']]).map((e,i)=>i===3&&num(s.rushing?.rushingTouchdowns)?['冲球达阵',s.rushing.rushingTouchdowns]:e);
    const r=s.rushing||{},c=s.receiving||{};
    return [['冲球码',r.rushingYards||0],['接球码',c.receivingYards||0],['达阵',num(r.rushingTouchdowns)+num(c.receivingTouchdowns)],['接球数',c.receptions||0]]}
  function best(D,end){
    const l=D.flatMap(g=>{const b=boxes[g.id];return b?[['away',g.a],['home',g.h]].flatMap(([k,t])=>b.players[k].map(p=>({p,t,g,v:x.star([p])[0]?.p||0}))):[]}).filter(e=>e.v>0).sort((a,b)=>b.v-a.v).slice(0,6);
    $('gb').innerHTML=l.map(e=>`<button type="button" class="gp" data-id="${esc(e.g.id)}" data-to="stats"><span class="hs">${x.on&&/^https:/.test(e.p.pic)?`<img alt="" src="${esc(e.p.pic)}" loading="lazy">`:''}</span><span><b>${esc(e.p.name)}</b><small>${nm(e.t)}</small><span class="g4">${four(e.p).map(([n,v])=>`<i>${n}：${esc(v)}</i>`).join('')}</span></span></button>`).join('')+(l.length?'<p class="tip">按码数、达阵、安打、三振等折算排序。</p>':'')||`<p class="tip">${end?'没能读取球员数据，请稍后点“刷新”。':x.on?'正在读取球员数据…':'网页预览版读不到球员数据。'}</p>`}

  /* 单场数据统计 */
  const KEY={'completions/passingAttempts':'成功/传球',passingYards:'码数',yardsPerPassAttempt:'平均',passingTouchdowns:'达阵',interceptions:'抄截','sacks-sackYardsLost':'被擒杀',adjQBR:'QBR',QBRating:'评分',
    rushingAttempts:'次数',rushingYards:'码数',yardsPerRushAttempt:'平均',rushingTouchdowns:'达阵',longRushing:'最远',receptions:'接球',receivingYards:'码数',yardsPerReception:'平均',receivingTouchdowns:'达阵',longReception:'最远',receivingTargets:'目标',
    fumbles:'掉球',fumblesLost:'丢失',fumblesRecovered:'夺回',totalTackles:'擒抱',soloTackles:'单独擒抱',sacks:'擒杀',tacklesForLoss:'负码擒抱',passesDefended:'破坏传球',QBHits:'击中四分卫',defensiveTouchdowns:'达阵',interceptionYards:'码数',interceptionTouchdowns:'达阵',
    kickReturns:'次数',kickReturnYards:'码数',yardsPerKickReturn:'平均',longKickReturn:'最远',kickReturnTouchdowns:'达阵',puntReturns:'次数',puntReturnYards:'码数',yardsPerPuntReturn:'平均',longPuntReturn:'最远',puntReturnTouchdowns:'达阵',
    'fieldGoalsMade/fieldGoalAttempts':'射门',fieldGoalPct:'命中率',longFieldGoalMade:'最远','extraPointsMade/extraPointAttempts':'附加分',totalKickingPoints:'得分',punts:'次数',puntYards:'码数',grossAvgPuntYards:'平均',touchbacks:'回阵',puntsInside20:'20码内',longPunt:'最远',
    atBats:'打数',runs:'得分',hits:'安打',RBIs:'打点',homeRuns:'全垒打',walks:'保送',strikeouts:'三振',pitches:'用球数',avg:'打击率',onBasePct:'上垒率',slugAvg:'长打率','fullInnings.partInnings':'局数',earnedRuns:'自责分','pitches-strikes':'球-好球',ERA:'防御率'};
  const CAT=[['passing','传球'],['rushing','冲球'],['receiving','接球'],['defensive','防守'],['interceptions','抄截'],['fumbles','掉球'],['kicking','射门'],['punting','弃踢'],['kickReturns','开球回攻'],['puntReturns','弃踢回攻'],['batting','打者'],['pitching','投手']];
  const PIT={runs:'失分',hits:'被安打',homeRuns:'全垒打'},RED=new Set('passingYards rushingYards receivingYards totalTackles sacks hits RBIs homeRuns strikeouts'.split(' '));
  const POS={LF:'左外野',CF:'中外野',RF:'右外野','1B':'一垒','2B':'二垒','3B':'三垒',SS:'游击',C:'捕手',DH:'指定打击',PH:'代打',PR:'代跑',P:'投手',SP:'投手',RP:'投手'};
  function table(b,side){
    const M=!!b.rhe,has=CAT.filter(([c])=>b.players[side].some(p=>p.s[c])),keys=c=>Object.keys(b.players[side].find(p=>p.s[c]).s[c]).filter(k=>KEY[k]&&!(c==='pitching'&&k==='pitches'));
    const W=Math.max(...has.map(([c])=>keys(c).length)),pad=n=>'<td></td>'.repeat(W-n);
    return `<table class="gx"><colgroup><col class="c1">${M?'<col class="c2">':''}</colgroup>${has.map(([c,name])=>{
      const l=b.players[side].filter(p=>p.s[c]),K=keys(c),max={};for(const k of K)if(RED.has(k)&&l.length>1&&!(c==='batting'&&k==='strikeouts')&&!(c==='pitching'&&k!=='strikeouts'))max[k]=Math.max(...l.map(p=>num(p.s[c][k])));
      const T=b.tot?.[side]?.[c];
      return `<tbody><tr class="hh"><th scope="col">${name}</th>${M?'<th scope="col">位置</th>':''}${K.map(k=>`<th scope="col">${c==='pitching'&&PIT[k]||KEY[k]}</th>`).join('')}${pad(K.length)}</tr>${l.map(p=>`<tr><th scope="row" title="${esc(p.name)}">${esc(p.name)}</th>${M?`<td>${c==='pitching'?'投手':POS[p.pos]||esc(p.pos||'')}</td>`:''}${K.map(k=>`<td${max[k]>0&&num(p.s[c][k])===max[k]?' class="hi"':''}>${esc(p.s[c][k])}</td>`).join('')}${pad(K.length)}</tr>`).join('')}${T&&l.length>1?`<tr class="sum"><th scope="row">统计</th>${M?'<td></td>':''}${K.map(k=>`<td>${esc(T[k]??'')}</td>`).join('')}${pad(K.length)}</tr>`:''}</tbody>`}).join('')}</table>`}
  let sid='';
  function stats(){
    const g=x.hero();if(!g){$('gs-in').innerHTML='<p class="none">还没有可以查看的比赛。</p>';$('gs-day').innerHTML=$('gs-side').innerHTML='';return}
    const d=dayOf(g.t),me=++turn,same=list().filter(q=>dayOf(q.t)===d&&done(q)).map(x.view),pos=$('gs-day').scrollLeft;
    $('gs-name').textContent=`${nm(g.a)}vs${nm(g.h)}数据统计`;
    const r=(t,s,o)=>`<span class="${s>o?'w':''}"><i>${nm(t)}</i><i>${s}</i></span>`;
    $('gs-day').innerHTML=same.map(q=>`<button type="button" data-id="${esc(q.id)}" data-to="stats"${q.id===g.id?' aria-current="true"':''}><span class="st">${status(q)}</span>${r(q.a,q.as,q.hs)}${r(q.h,q.hs,q.as)}</button>`).join('');
    const on=$('gs-day').querySelector('[aria-current]');if(sid!==g.id&&on)$('gs-day').scrollLeft=on.offsetLeft-$('gs-day').offsetLeft-120;else $('gs-day').scrollLeft=pos;
    $('gs-prev').disabled=$('gs-next').disabled=$('gs-day').scrollWidth<=$('gs-day').clientWidth;
    const first=sid!==g.id;sid=g.id;
    const draw=(b,msg)=>{
      const rec=(t,k)=>g.type==='REG'&&!g.live?x.record(t,g.t):(b?.info?.rec?.[k]||'').replace(/^(\d+)-(\d+)(?:-(\d+))?$/,(_,w,l,e)=>`${w}胜${l}负${+e?e+'平':''}`);
      const team=(t,s,k,name)=>{const v=rec(t,k);return `<div class="${k}">${logo('nfl',t,x.on)}<div><strong>${s}</strong><b>${nm(t)}</b><small>${name}${v?`（${v}）`:''}</small></div></div>`},i=b?.info||{},dur=/^(\d+):(\d\d)$/.exec(i.dur||'');
      const [y,mo,da]=d.split('-').map(Number);
      $('gs-in').innerHTML=`<div class="gh">${team(g.a,g.as,'away','客队')}<em>${status(g)}</em>${team(g.h,g.hs,'home','主队')}</div><p class="gm2"><span>开赛：${y}年${mo}月${da}日 ${clock(g.t)}</span>${dur?`<span>耗时：${dur[1]}小时${+dur[2]}分</span>`:''}${i.venue||g.st?`<span>球场：${esc(i.venue||g.st)}</span>`:''}${i.crowd?`<span>上座：${i.crowd}人</span>`:''}</p>
        <div class="gq"><div>${lines(g,b)}</div><div class="ga">${act('stats','数据统计',g.id,true)}${act('match','比赛战报',g.id)}${act('talk','打分评论',g.id)}${watchLink(g)}</div></div>`
        +(b?[['away',g.a],['home',g.h]].map(([k,t])=>`<section><h2>${nm(t)}（${k==='away'?'客队':'主队'}）</h2><div class="gw">${table(b,k)}</div></section>`).join('')+`<p class="tip">红色数字为本队最高。${g.lg?'打击率、上垒率、长打率和防御率为 ESPN 提供的累计数据。':''}</p>`:`<p class="none">${msg}</p>`)};
    draw(boxes[g.id],x.on?'正在读取这场比赛的数据…':'网页预览版读不到单场数据。');
    const talk=Match.list(g.id).slice(-5).reverse(),near=t=>list().filter(q=>q.hs!=null&&(q.a===t||q.h===t)&&q.t<=g.t).slice(-5).reverse().map(q=>{const me=q.a===t,s=me?q.as:q.hs,o=me?q.hs:q.as;return `<button type="button" data-id="${esc(q.id)}" data-to="stats"><span>${dayOf(q.t).slice(5)}</span><span>${me?'客':'主'} 对${nm(me?q.h:q.a)}</span><b class="${s>o?'w':''}">${s>o?'胜':s<o?'负':'平'} ${s}-${o}</b></button>`}).join('');
    $('gs-side').innerHTML=`<section class="box"><h2>本场评论<button type="button" data-id="${esc(g.id)}" data-to="talk">去打分评论 ›</button></h2>${talk.map(c=>`<p class="gt2"><b>${esc(c.n)}</b>${c.pn?`评${esc(c.pn)}`:''}：${esc(c.x)}</p>`).join('')||'<p class="tip">还没有评论。</p>'}</section>${[g.a,g.h].map(t=>`<section class="box near"><h2><span class="tm">${logo('nfl',t,x.on)}${nm(t)}近期战绩</span></h2>${near(t)}</section>`).join('')}`;
    if(x.on)load(g).then(b=>{if(me===turn&&(b||first||!boxes[g.id]))draw(b,'没能读取这场比赛的数据，请检查网络后点右上角“刷新”。')})}

  const draw=v=>{if(!x)return;$('g-lg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lg===x.lg()));v=v||document.body.dataset.view;if(v==='games')games();else if(v==='stats')stats()};
  function init(ctx){x=ctx;
    const go=e=>{const b=e.target.closest('[data-day]');if(!b||!b.dataset.day)return;const strip=b.parentElement.id==='gd';want='';day=b.dataset.day;games();if(strip)$('gd').querySelector('[aria-current]')?.focus({preventScroll:true})};
    $('gd').onclick=go;$('gd-prev').onclick=go;$('gd-next').onclick=go;
    $('g-lg').onclick=e=>{const b=e.target.closest('[data-lg]');if(b)x.setLg(b.dataset.lg)};
    const by=n=>$('gs-day').scrollBy({left:n*$('gs-day').clientWidth*.8,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
    $('gs-prev').onclick=()=>by(-1);$('gs-next').onclick=()=>by(1);
    const weeks=document.querySelectorAll('.week');addEventListener('scroll',()=>weeks.forEach(e=>e.classList.toggle('stuck',scrollY>120&&e.getBoundingClientRect().top<=0)),{passive:true})}
  // 从首页列表点进来：打开那场比赛所在的日期，并定位到它的卡片
  function find(id){const g=x.games().find(g=>g.id===id);if(g){of=x.lg();day=dayOf(g.t);want=id}}
  function reveal(){const e=want&&$('gc').querySelector('.sel');if(e&&e.getBoundingClientRect().bottom>innerHeight)e.scrollIntoView({block:'center'})}
  return {init,draw,find,reveal}
})();
