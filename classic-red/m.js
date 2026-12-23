// 手机版：一张网页包含两个联盟，安卓 App 里装的也是它。
// 比分、战报文字、数据表、打分和帖子都用电脑版的模块，这里只负责手机的版面和跳转。
(()=>{
  // 旧手机的浏览器内核没有这个方法，缺了会读不到数据
  AbortSignal.timeout??=ms=>{const c=new AbortController;setTimeout(()=>c.abort(),ms);return c.signal};
  const $=i=>document.getElementById(i),ON=HOSTED||PUB||/^(file|chrome-extension):$/.test(location.protocol)||window.DEMO,APP=/DailyApp/.test(navigator.userAgent);
  const read=(k,d='')=>{try{return localStorage.getItem(k)??d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
  const REPO='https://github.com/Lukeerr/us-sports-daily',SITE='https://lukeerr.github.io/us-sports-daily/classic-red/';
  const DOWN='https://lukeerr.github.io/us-sports-daily/android/us-sports-daily.apk';
  let csv=[SNAP.games,SNAP.standings],board=[],data=build(...csv),mlb=MSNAP,news={NFL:[],MLB:[]},failed=false,lg=/[?&]lg=MLB\b/.test(location.search)?'MLB':/[?&]lg=NFL\b/.test(location.search)?'NFL':read('kq-lg','NFL');
  const theme=(t=read('kq-theme'))=>{const e=document.documentElement;t?e.dataset.theme=t:delete e.dataset.theme;e.toggleAttribute('data-dark',t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches)};theme();matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>theme());
  const FIRST=/[?&]lg=/.test(location.search);
  const setLg=k=>{lg=k==='MLB'?'MLB':'NFL';write('kq-lg',lg)};

  /* 数据整理 */
  const games=k=>(k||lg)==='MLB'?mlb:data.games,over=k=>games(k).filter(g=>g.hs!=null&&!g.off),every=()=>[...data.games,...mlb];
  const view=g=>g&&g.live?{...g,as:g.live.as,hs:g.live.hs}:g,done=g=>g.hs!=null||!!g.live,find=id=>every().find(g=>g.id===id);
  const title=g=>Story.title(data,g),md=t=>dayOf(t).slice(5),when=t=>dayOf(t)===dayOf(Date.now())?clock(t):md(t);
  const report=g=>({id:'g-'+g.id,k:g.lg||'NFL',g,t:g.t+3*36e5,title:title(g),tag:(g.lg||'NFL')+'战报'}),wrap=n=>({...n,tag:n.k+'资讯'}),topic=t=>({...t,tag:t.k+'论坛',mine:true});
  const key=p=>p.id.startsWith('g-')?p.id.slice(2):p.id,cnt=p=>Match.count(key(p)),by=(a,b)=>b.t-a.t;
  const topics=()=>Topics.all().map(topic),post=id=>id[0]==='t'?topics().find(p=>p.id===id):[...news.NFL,...news.MLB].map(wrap).find(p=>p.id===id);
  // 战报和新闻各按时间排好，再交替排列；进行中的比赛排在最前
  function feed(ks){
    const live=ks.flatMap(k=>games(k)).filter(g=>g.live).map(view).map(report),r=ks.flatMap(k=>over(k).slice(k==='MLB'&&ks.length>1?-10:-30)).map(report).sort(by),n=ks.flatMap(k=>news[k]).map(wrap).sort(by),o=[];
    for(let i=0;i<Math.max(r.length,n.length);i++)o.push(...[r[i],n[i]].filter(Boolean));return [...live,...o]}
  const hot=()=>{const g=[...data.done.slice(-16)].sort((a,b)=>rank(data,b)-rank(data,a)).map(report),m=over('MLB').slice(-5).reverse().map(report),n=[...news.NFL.slice(0,12),...news.MLB.slice(0,5)].map(wrap),o=[];
    for(let i=0;i<16;i++)o.push(...[g[i],n[i],m[i]].filter(Boolean));return o.map((p,i)=>({p,i,c:cnt(p)})).sort((a,b)=>b.c-a.c||a.i-b.i).slice(0,20).map(e=>e.p)};

  /* 小零件 */
  const S=(d,c='')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,TALK='M4 5h16v11h-9l-5 4v-4H4z';
  const mark=t=>logo('nfl',t,ON),live=g=>`${period(g.live)}${g.live.name==='STATUS_HALFTIME'||!g.live.clock?'':' '+esc(g.live.clock)}`;
  const url=p=>'#/post/'+esc(p.id),to=(g,t='post')=>`#/match/${esc(g.id)}/${t}`,href=p=>p.g?to(p.g):url(p);
  const item=p=>{const n=cnt(p);
    return `<a class="f${p.x?' txt':''}" href="${href(p)}"><b>${p.g?.live?'<em>直播中</em>':''}${esc(p.title)}</b>${p.x?'':`<span class="im" ${p.g?`data-pic="${esc(p.g.espn)}" style="background:${col(win(p.g))}"`:''}><i>${p.g?nm(win(p.g)):'ESPN'}</i>${ON&&p.pic?`<img alt="" src="${esc(p.pic)}" loading="lazy">`:''}</span>`}<small><span>${S(TALK)}${n||'评论'}</span><span>${esc(p.tag)}　${when(p.t)}</span></small></a>`};
  const none=t=>`<p class="none">${t}</p>`;
  // 一场比赛一行：两边球队，中间比分
  function line(g){
    const v=view(g),d=done(g),n=Match.count(g.id),team=(t,c)=>`<span class="t ${c}"><b>${nm(t)}</b>${mark(t)}</span>`;
    const mid=d?`<span class="s"><span><strong class="${v.as<v.hs?'lo':''}">${v.as}</strong><i>-</i><strong class="${v.hs<v.as?'lo':''}">${v.hs}</strong></span><small class="${g.live?'now':''}">${g.live?live(g):`${g.ot?Story.extra(g)+'结束':'已结束'}${n?`　${n} 评论`:''}`}</small></span>`:`<span class="s"><strong>${g.tbd?'待定':clock(g.t)}</strong><small>${g.lg?esc(g.round):stage(g).replaceAll(' ','')}</small></span>`;
    return `<a class="g" href="${to(g,g.live?'stats':'post')}">${team(g.a,'a')}${mid}${team(g.h,'h')}</a>`}
  // 列表里的图和球员数据分批补上，每次只改自己那一格
  let turn=0;
  async function photos(){
    if(!ON)return;const me=++turn,q=[...$('m-v').querySelectorAll('[data-pic]')].filter(e=>!e.querySelector('img'));
    await Promise.all([0,1,2].map(async()=>{let e;while((e=q.shift())&&me===turn){const p=await GamePhotos.get(e.dataset.pic).catch(()=>[]);if(p[0]&&e.isConnected&&!e.querySelector('img')){const i=new Image;i.alt='';i.src=p[0].src;e.append(i)}}}))}
  const hs=u=>`<span class="hs">${ON&&!PUB&&/^https:/.test(u||'')?`<img alt="" src="${esc(u)}" loading="lazy">`:''}</span>`;
  const seg=(l,on,a)=>`<div class="seg" role="group">${l.map(([k,n])=>`<button type="button" data-${a}="${k}" aria-pressed="${k===on}">${n}</button>`).join('')}</div>`,LG=()=>seg([['NFL','橄榄球 NFL'],['MLB','棒球 MLB']],lg,'lg');

  /* 各栏目 */
  let shown={},day={},sort='new',ftab='all';
  const list=(l,k)=>{const n=shown[k]||20;return l.slice(0,n).map(item).join('')+(l.length>n?`<button type="button" class="more" data-more="${k}">加载更多</button>`:'')};
  const latest=k=>{const l=games(k).filter(g=>!g.off),now=dayOf(Date.now()),ds=[...new Set(l.map(g=>dayOf(g.t)))].sort();const lv=l.find(g=>g.live);return lv?dayOf(lv.t):l.some(g=>dayOf(g.t)===now)?now:ds.filter(d=>d<now).at(-1)||ds[0]||now};
  const PAGE={
    home:()=>{const lv=every().filter(g=>g.live);return `${lv.length?`<div class="panel">${lv.slice(0,4).map(line).join('')}</div>`:''}${list(feed(['NFL','MLB']),'home')}`},
    hot:()=>`<ol class="hot">${hot().map((p,i)=>`<li><a href="${href(p)}"><i>${i+1}</i><b>${esc(p.title)}</b><small>${cnt(p)?cnt(p)+' 评论':esc(p.tag)}</small></a></li>`).join('')}</ol>`,
    score(){
      const l=[...data.done.slice(-8),...over('MLB').slice(-4)].sort(by);
      return `<p class="tip pad">点进比赛，给球员打 1 到 5 分。分数只统计这台手机上的打分。</p>`+l.map(g=>`<section class="card"><a class="c-h" href="${to(g,'talk')}"><b>${nm(g.a)} ${g.as}-${g.hs} ${nm(g.h)}</b><small>${g.lg||'NFL'}　${label(dayOf(g.t))}　去打分 ›</small></a><div data-star="${esc(g.id)}">${none(ON?'正在读取球员数据…':'预览版读不到球员数据。')}</div></section>`).join('')},
    league(){
      const d=latest(lg),l=games().filter(g=>!g.off&&dayOf(g.t)===d),top=[...l].sort((a,b)=>!!b.live-!!a.live||a.t-b.t).slice(0,3),I=[['赛程','#/schedule','M5 6h14v14H5zM5 10h14M9 3v4M15 3v4','#ef7a1a'],['球队榜','#/standings','M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z','#0fa3ad'],['球员榜','#/ranks','M5 20V10h4v10M10 20V4h4v16M15 20v-7h4v7','#3f83e0'],['球队','#/teams','M4 20V9l8-5 8 5v11zM10 20v-6h4v6','#8a5bd6']];
      return `<div class="panel">${top.map(line).join('')||none('最近没有比赛。')}<a class="all" href="#/games"><span>${label(d)}</span><span>${l.length} 场比赛 ›</span></a></div><nav class="icons" aria-label="${lg} 数据">${I.map(([n,u,p,c])=>`<a href="${u}"><span style="color:${c}">${S(p)}</span>${n}</a>`).join('')}</nav>${list(feed([lg]),lg)}`},
    games(){
      const l=games().filter(g=>!g.off),n={};for(const g of l){const d=dayOf(g.t);n[d]=(n[d]||0)+1}
      const d=day[lg]||=latest(lg),ds=Object.keys(n).sort(),t=l.filter(g=>dayOf(g.t)===d);
      return `${LG()}<div id="days">${ds.map(x=>`<button type="button" data-day="${x}"${x===d?' aria-current="date"':''}><span>周${'日一二三四五六'[new Date(x).getUTCDay()]}</span><b>${+x.slice(5,7)}/${+x.slice(8)}</b><small>${n[x]}场</small></button>`).join('')}</div><h2 class="h">${label(d)}<small>北京时间</small></h2><div class="gl0">${t.map(g=>`<div class="gi${g.id===want?' sel':''}">${line(g)}<p><span>${g.lg?esc(g.round):stage(g).replaceAll(' ','')}</span>${done(g)?`<a href="${to(g,'stats')}">数据</a><a href="${to(g,'talk')}">打分</a>`:''}${watchLink(g)}</p></div>`).join('')||none('这一天没有比赛。')}</div>`},
    bbs(a){
      if(a[0]==='new')return `<form id="new" class="form">${LG()}<label>昵称<input name="n" maxlength="20" placeholder="匿名" autocomplete="off" value="${esc(read('kq-nick'))}"></label><label>标题<input name="h" maxlength="60" required></label><label>正文<textarea name="x" rows="8" maxlength="2000" required></textarea></label><button class="big">发布</button><p class="tip" role="status">帖子只保存在这台手机里，别人看不到。</p></form>`;
      const l=[...topics(),...feed(['NFL','MLB']).filter(p=>p.g&&(cnt(p)||Date.now()-p.t<12*864e5)||cnt(p))].filter(p=>ftab==='all'||p.k===ftab),last=p=>Match.list(key(p)).reduce((m,c)=>Math.max(m,c.t),p.t);
      l.sort((x,y)=>sort==='hot'?cnt(y)-cnt(x)||y.t-x.t:sort==='reply'?last(y)-last(x):y.t-x.t);
      return `${seg([['all','全部'],['NFL','橄榄球'],['MLB','棒球']],ftab,'ftab')}<div class="sort">${[['new','最新发布'],['reply','最新回复'],['hot','回复最多']].map(([k,n])=>`<button type="button" data-sort2="${k}" aria-pressed="${k===sort}">${n}</button>`).join('')}</div>${list(l,'bbs')||none('还没有帖子，写第一条吧。')}<a id="write" href="#/bbs/new" aria-label="发帖">${S('M12 5v14M5 12h14')}</a>`},
    post(a){
      const p=post(a[0]||'');if(!p)return none(a[0]?.[0]==='n'&&!failed&&!news.NFL.length?'正在读取新闻…':'没有找到这篇帖子，可能已经删除。');
      const more=feed([p.k]).filter(q=>q.id!==p.id&&q.id[0]===p.id[0]).slice(0,5);
      return `<article class="art">${ON&&p.pic?`<img class="lead" src="${esc(p.pic)}" alt="">`:''}<h2>${esc(p.title)}</h2><p class="meta"><b>${esc(p.mine?p.n:p.by||'ESPN')}</b><span>${dayOf(p.t)} ${clock(p.t)}</span>${p.mine?'<button type="button" data-kill>删除</button>':''}</p>${(p.x||p.text).split(/\n+/).map(t=>`<p>${esc(t)}</p>`).join('')}${p.url?`<p><a class="out" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">去 ESPN 看英文原文 ›</a></p>${p.pic?'<p class="tip">图：ESPN</p>':''}`:''}</article>${replies(p.id)}${more.length?`<h2 class="h gap">相关推荐</h2>${more.map(item).join('')}`:''}`},
    me(){
      const all=Match.all(),c=Object.entries(all).flatMap(([id,s])=>(s.comments||[]).map(c=>({...c,id}))).sort(by),r=Object.values(all).reduce((s,e)=>s+(e.ratings?.length||0),0),t=topics().sort(by);
      const at=c=>{const g=find(c.id);return g?{u:to(g),n:title(g)}:{u:'#/post/'+esc(c.id),n:post(c.id)?.title||'帖子'}};
      return `<div class="me"><span>${esc((read('kq-nick')||'匿').slice(0,1))}</span><label>昵称<input id="m-nick" maxlength="20" placeholder="匿名" autocomplete="off" value="${esc(read('kq-nick'))}"></label></div><p class="nums"><span><b>${t.length}</b>帖子</span><span><b>${c.length}</b>评论</span><span><b>${r}</b>打分</span></p>
        ${t.length?`<h2 class="h gap">我的帖子</h2>${t.slice(0,5).map(item).join('')}`:''}${c.length?`<h2 class="h gap">最近评论</h2>${c.slice(0,8).map(c=>{const e=at(c);return `<a class="mc" href="${e.u}"><span>${c.pn?`评${esc(c.pn)}：`:''}${esc(c.x)}</span><small>${esc(e.n)}</small></a>`}).join('')}`:''}
        <h2 class="h gap">设置</h2><div class="set"><span>外观</span>${seg([['','跟随系统'],['light','浅色'],['dark','深色']],read('kq-theme'),'theme')}</div><div class="set"><span>清除本机的帖子、评论和打分</span><button type="button" data-wipe>清除</button></div>
        ${APP?'':`<a class="set" href="${DOWN}"><span>下载安卓 App</span><i>›</i></a><div class="set"><span>苹果手机：用 Safari 打开，点分享，再点“添加到主屏幕”</span></div>`}<a class="set" href="${APP?SITE+'index.html?desktop" target="_blank':'index.html?desktop'}"><span>电脑版</span><i>›</i></a><a class="set" href="${REPO}" target="_blank" rel="noopener noreferrer"><span>项目源码</span><i>›</i></a>
        <p class="tip pad">文字由程序根据比分自动生成，时间均为北京时间。赛程来自 nflverse，比分、图片和统计来自 ESPN，图片版权归 ESPN 及原图片社所有，直播跳转到腾讯体育。仅作课堂作业展示，不作商用，与各联盟无关联；版式参考虎扑手机版，与虎扑无关联。</p>`}};
  PAGE.nfl=PAGE.mlb=PAGE.league;
  function replies(k){const l=Match.list(k);
    return `<h2 class="h gap">全部回复<small>${l.length||''}</small></h2><div data-re="${esc(k)}">${l.map((c,i)=>`<div class="r"><span class="av">${esc(c.n.slice(0,1))}</span><div><b>${esc(c.n)}</b><small>${i+1}楼　${md(c.t)} ${clock(c.t)}<button type="button" data-drop="${esc(c.id)}">删除</button></small><p>${c.pn?`<em>评${esc(c.pn)}</em> `:''}${esc(c.x)}</p></div></div>`).join('')||none('还没有回复，写下第一条。')}</div>`}
  // 评分页：每场列出表现最好的四名球员
  async function stars(){
    if(!ON)return;const me=++turn,q=[...$('m-v').querySelectorAll('[data-star]')];
    await Promise.all([0,1,2].map(async()=>{let e;while((e=q.shift())&&me===turn){const g=find(e.dataset.star),b=await GamePhotos.box(g.espn).catch(()=>null);if(!e.isConnected)return;
      const l=b?[['away',g.a],['home',g.h]].flatMap(([side,t])=>b.players[side].map(p=>({p,t,s:Story.star([p])[0]}))).filter(x=>x.s).sort((x,y)=>y.s.p-x.s.p).slice(0,4):[];
      e.innerHTML=l.map(({p,t,s})=>{const v=Match.score(g.id,p.id);
        return `<a class="p" href="${to(g,'talk')}">${hs(p.pic)}<span><b>${esc(p.name)}</b><small>${nm(t)}　${esc(s.t.slice(p.name.length+1))}</small></span><strong>${v?v.avg.toFixed(1):'–'}<small>${v?v.n+' 人':'未打分'}</small></strong></a>`}).join('')||none('没能读取这场的数据。')}}))}

  /* 比赛页：战报、数据、对比、打分 */
  const TABS=[['post','战报'],['stats','数据'],['cmp','对比'],['talk','打分']];let mt='';
  function match(a){
    const g=view(find(a[0])),tab=TABS.some(t=>t[0]===a[1])?a[1]:'post',me=++turn;$('mt-v').dataset.tab=tab;
    if(!g){$('mt-top').innerHTML=none('没有找到这场比赛。');$('mt-tabs').innerHTML=$('mt-post').innerHTML='';$('mt-v').dataset.tab='post';return}
    const d=done(g),rec=t=>g.type==='REG'?data&&record(data,t,g.t).s:'',team=(t,s)=>`<a href="#/team/${t.replace(':','-')}">${mark(t)}<b>${nm(t)}</b><small>${rec(t)}</small></a>`;
    for(const [k,t] of [['--ca',g.a],['--ch',g.h]])document.documentElement.style.setProperty(k,col(t));
    $('mt-top').innerHTML=`<div class="mh">${team(g.a)}<div>${d?`<p><strong class="${g.as<g.hs?'lo':''}">${g.as}</strong><i>-</i><strong class="${g.hs<g.as?'lo':''}">${g.hs}</strong></p>`:`<p><strong>${g.tbd?'待定':clock(g.t)}</strong></p>`}<small class="${g.live?'now':''}">${g.live?live(g):d?(g.ot?Story.extra(g)+'结束':'已结束'):'未开始'}</small>${watchLink(g)}</div>${team(g.h)}</div><p class="mi">${g.lg?'MLB '+esc(g.round):'NFL '+stage(g).replaceAll(' ','')}　${label(dayOf(g.t))} ${clock(g.t)}　${nm(g.h)}主场</p>`;
    $('mt-tabs').innerHTML=d?TABS.map(([k,n])=>`<a href="${to(g,k)}"${k===tab?' aria-current="page"':''}>${n}</a>`).join(''):'';
    if(!d){$('mt-v').dataset.tab='post';$('mt-post').innerHTML=none('比赛还没开始。开赛后这里会有战报、数据和球员打分。');return}
    const fresh=mt!==g.id+tab;mt=g.id+tab;
    if(tab==='talk'||tab==='cmp'){if(fresh||(g.live&&tab==='cmp'))Match.show(g);return}
    const draw=(b,wait)=>{
      if(tab==='stats'){$('mt-stats').innerHTML=b?`<div class="sc">${Center.lines(g,b)}</div>${Center.kings(g,b)}${[['away',g.a],['home',g.h]].map(([s,t])=>`<h2 class="h gap"><span class="tm">${mark(t)}${nm(t)}</span><small>左右滑动看全部</small></h2><div class="sc">${Center.table(b,s)}</div>`).join('')}<p class="tip pad">红色数字为本队最高。</p>`:none(wait);return}
      const old=$('mt-pic')?.dataset.g===g.id?$('mt-pic').innerHTML:'',p=report(g);
      $('mt-post').innerHTML=`<div id="mt-pic" data-g="${esc(g.id)}">${old}</div><article class="art"><h2>${esc(p.title)}</h2><p class="meta"><b>日报战报</b><span>${dayOf(g.t)} ${clock(g.t)} 开赛</span></p>${Story.body(data,g,b).map(t=>`<p>${esc(t)}</p>`).join('')}</article>${replies(g.id)}`};
    const ok=()=>me===turn&&!$('mt-v').hidden;
    if(fresh||tab==='post')draw(null,ON?'正在读取比赛数据…':'预览版读不到单场数据。');
    if(!ON)return;
    GamePhotos.box(g.espn).then(b=>{if(ok()&&!typing())draw(b,'没能读取这场的数据，请点右上角刷新。')},()=>{if(ok()&&tab==='stats')draw(null,'没能读取这场的数据，请点右上角刷新。')});
    if(tab==='post')GamePhotos.get(g.espn).then(l=>{if(!ok()||!$('mt-pic')||$('mt-pic').innerHTML||!l.length)return;$('mt-pic').innerHTML=l.map(p=>`<figure><img src="${esc(p.src)}" alt="${esc(p.text)}"><figcaption>${esc(p.text)}　图：ESPN${p.by?'，'+esc(p.by):''}</figcaption></figure>`).join('')},()=>{})}

  /* 路由 */
  const DATA={standings:['standings','球队榜'],ranks:['ranks','球员榜'],schedule:['sched','赛程'],teams:['teams','球队'],team:['team','球队资料'],players:['players','球员名单'],player:['player','球员资料'],draft:['draft','选秀'],search:['search','搜索']};
  const DOCK={home:'home',hot:'home',score:'home',nfl:'home',mlb:'home',games:'games',match:'games',bbs:'bbs',post:'bbs',me:'me'};
  const TOP=['home','hot','score','nfl','mlb','bbs'];
  let k='home',args=[],stack=[],pos={},want='';
  const typing=()=>{const e=document.activeElement;return !!e&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)&&(e.value||e.id!=='q')&&!e.closest('#find')};
  function draw(){
    const d=DATA[k],y=$('days')?.scrollLeft;$('mt-v').hidden=k!=='match';$('m-v').hidden=!!d||k==='match';$('data-v').hidden=!d;
    if(k==='match')return match(args);if(d)return;
    $('m-v').innerHTML=PAGE[k](args);
    $('m-v').querySelectorAll('.im img').forEach(i=>i.onerror=()=>i.remove());
    if(k==='score')stars();else photos();
    if(k==='games'){const b=$('days'),e=b.querySelector('[aria-current]');b.scrollLeft=y??(e?e.offsetLeft-b.clientWidth/2+30:0);if(want&&y==null)$('m-v').querySelector('.sel')?.scrollIntoView({block:'center'})}}
  function route(){
    const h=location.hash||(FIRST?'#/'+lg.toLowerCase():'#/home'),old=stack.at(-1);if(old!=null)pos[old]=scrollY;
    const back=stack.length>1&&stack.at(-2)===h;if(back)stack.pop();else if(old!==h)stack.push(h);
    [k,...args]=h.slice(2).split('/');
    // 电脑版的地址也能打开
    if(k==='post'&&args[0]?.startsWith('g-')){stack.pop();location.replace(`#/match/${args[0].slice(2)}/post`);return}
    if(k==='news')k=lg.toLowerCase();
    if(!DATA[k]&&k!=='match'&&!PAGE[k]||k==='league')k='home';
    if(k==='nfl'||k==='mlb')setLg(k.toUpperCase());if(k==='games'&&args[0])setLg(args[0].toUpperCase());
    const d=DATA[k],sub=d&&!['team','player','search'].includes(k);if(d){const o=Data.league(d[0],args);if(o)setLg(o)}
    if(k==='match'){const g=find(args[0]);if(g)setLg(g.lg||'NFL')}
    const compose=k==='bbs'&&args[0]==='new';
    document.body.dataset.view=d?d[0]:k;document.body.dataset.bar=k==='search'?'search':TOP.includes(k)&&!compose?'main':'sub';
    document.body.classList.toggle('root',['games','me'].includes(k));document.body.classList.toggle('deep',k==='match'||k==='post'||compose);
    $('reload').hidden=!ON||compose||k==='me';$('ttl').textContent=compose?'发帖':d?d[1]:{games:'比赛',match:'比赛详情',post:'帖子',me:'我的'}[k]||'';
    const mark=(e,on)=>on?e.setAttribute('aria-current','page'):e.removeAttribute('aria-current');
    $('tabs').querySelectorAll('a').forEach(a=>{const on=a.hash==='#/'+k;mark(a,on);if(on)$('tabs').scrollLeft=a.offsetLeft-innerWidth/2+a.offsetWidth/2});$('dock').querySelectorAll('a').forEach(a=>mark(a,a.hash==='#/'+(DOCK[k]||'games')));
    $('d-nav').hidden=!sub;if(sub)dnav();
    draw();$('data-v').innerHTML='';Data.draw(d?d[0]:'none',args);if(k!=='search')$('q').value='';if(d)strip();
    $('reply').hidden=!(k==='post'&&post(args[0]||'')||k==='match'&&$('mt-v').dataset.tab==='post'&&done(find(args[0])||{}));document.body.classList.toggle('rep',!$('reply').hidden);
    // 同一场比赛换栏目时，停在栏目条的位置
    const same=k==='match'&&old?.startsWith('#/match/'+args[0]+'/');
    scrollTo(0,back?pos[h]||0:same?Math.min(scrollY,$('mt-top').offsetHeight):0)}
  const dnav=()=>{$('d-nav').innerHTML=LG()+`<nav>${Object.entries(DATA).filter(([n])=>!['team','player','search'].includes(n)&&(n!=='draft'||lg==='NFL')).map(([n,v])=>`<a href="#/${n}"${n===k?' aria-current="page"':''}>${v[1]}</a>`).join('')}</nav>`};
  // 球队横条滚到选中的那支
  const strip=()=>{const e=$('data-v').querySelector('.d-teams [aria-current]');if(e)e.parentElement.scrollLeft=e.offsetLeft-innerWidth/2+e.offsetWidth/2};

  /* 更新：打开时读一次，有比赛时每分钟一次，平时每 10 分钟一次 */
  function weeks(){const q=new Set,WK={WC:1,DIV:2,CON:3,SB:5},add=g=>q.add(`?seasontype=${g.type==='REG'?2:3}&week=${g.type==='REG'?g.week:WK[g.type]}`);
    data.games.filter(g=>g.hs==null&&g.t<Date.now()).slice(-64).forEach(add);const n=data.games.find(g=>g.hs==null&&g.t>=Date.now());if(n)add(n);return [...q].slice(-6)}
  async function boards(){const r=(await Promise.allSettled([getBoard(),...weeks().map(getBoard)])).flatMap(x=>x.value||[]);if(!r.length)throw Error('比分板没有数据');
    const m=new Map(board.map(b=>[b.espn,b]));for(const b of r)m.set(b.espn,b);board=[...m.values()];data=build(...csv,board)}
  const add=l=>{mlb=[...new Map([...mlb,...l].map(g=>[g.id,g])).values()].sort((x,y)=>x.t-y.t)};
  // 正在打字或打分时不重画，免得内容被冲掉
  const soft=()=>{if(DATA[k]||typing()||k==='me'||k==='post'&&$('m-v').querySelector('.art'))return;const y=scrollY;draw();scrollTo(0,y)};
  const getNews=()=>Promise.allSettled(['NFL','MLB'].map(k=>News.get(k).then(n=>{news[k]=n}))).then(r=>{failed=r.every(x=>x.reason);if(!failed||k==='post')soft();if(k==='post')route()});
  let timer=0,busy=false,at=0;
  async function refresh(){
    if(busy)return;busy=true;$('reload').disabled=true;$('status').textContent='正在获取最新比分…';let ok=0;
    const get=async f=>{const r=await fetch(SRC+f,{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.text()};
    await Promise.allSettled([boards(),Promise.all([get('games.csv'),get('standings.csv')]).then(c=>{data=build(...c,board);csv=c}),loadMLB().then(add)].map(p=>p.then(()=>{ok++;soft()})).concat(getNews()));
    $('status').textContent=ok?`更新于 ${clock(Date.now())}（北京时间）`:`连不上网络，显示 ${SNAP.at} 的数据`;$('status').className=ok?'ok':'';
    if(ok&&k==='match')route();at=Date.now();busy=false;$('reload').disabled=false;plan()}
  function plan(){clearTimeout(timer);const h=every().some(g=>g.live||(g.hs==null&&!g.off&&Math.abs(g.t-Date.now())<9e5));timer=setTimeout(tick,h?6e4:6e5)}
  async function tick(){if(document.hidden||busy)return;await Promise.allSettled([boards(),mlb.some(g=>g.live||(g.hs==null&&Math.abs(g.t-Date.now())<9e5))?loadMLB().then(add):0]);at=Date.now();soft();plan()}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ON&&Date.now()-at>6e4)tick()});

  /* 操作 */
  let undo=null,tt=0;
  const toast=(t,f)=>{undo=f||null;$('toast').innerHTML=esc(t)+(f?'<button type="button">撤销</button>':'');$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>{$('toast').hidden=true},5000)};
  const NOSAVE='没能保存，浏览器禁用了本地存储。',cur=()=>k==='match'?args[0]:args[0]||'',redo=()=>{const y=scrollY;draw();scrollTo(0,y)};
  $('toast').onclick=e=>{if(e.target.closest('button')&&undo){undo();undo=null;$('toast').hidden=true}};
  $('reload').onclick=()=>{News.cache={};Data.clear();if(DATA[k])Data.draw(DATA[k][0],args);refresh()};
  document.addEventListener('click',e=>{
    const b=e.target.closest('button,[data-back]');if(!b)return;const d=b.dataset;
    if('back' in d){if(stack.length>1)history.back();else location.replace('#/'+(k==='bbs'||k==='post'?'bbs':DATA[k]||k==='match'?lg.toLowerCase():'home'));return}
    if(d.id&&d.to){const g=find(d.id);if(d.to==='games'){want=d.id;day[g.lg||'NFL']=dayOf(g.t);location.hash='#/games/'+(g.lg||'NFL').toLowerCase()}else location.hash=`#/match/${d.id}/${d.to}`;return}
    if(d.lg){setLg(d.lg);want='';if(k==='bbs'){b.parentElement.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b))}else if(DATA[k]){if(args.length||k==='draft'){const n=k==='draft'?'standings':k;location.hash==='#/'+n?route():location.hash='#/'+n}else{dnav();Data.draw(DATA[k][0],[])}}else{if(args.length){args=[];history.replaceState(null,'','#/games');stack[stack.length-1]='#/games'}draw()}return}
    if(d.day){day[lg]=d.day;want='';redo();return}
    if(d.more&&b.closest('#m-v')){shown[d.more]=(shown[d.more]||20)+20;redo();return}
    if(d.ftab){ftab=d.ftab;redo();return}if(d.sort2){sort=d.sort2;redo();return}
    if('theme' in d){write('kq-theme',d.theme);theme(d.theme);redo();return}
    if(d.drop){const id=cur(),c=Match.list(id).find(c=>c.id===d.drop);Match.drop(id,d.drop);redo();toast('已删除回复',()=>{Match.put(id,c);redo()});return}
    if('kill' in d){const l=Topics.all(),p=l.find(t=>t.id===args[0]);Topics.save(l.filter(t=>t!==p));location.replace('#/bbs');toast('帖子已删除',()=>{Topics.save([...Topics.all(),p]);redo()});return}
    if('wipe' in d){if(b.textContent==='清除'){b.textContent='确认清除？';setTimeout(()=>{b.textContent='清除'},4000);return}const t=Topics.all(),m=JSON.stringify(Match.all());Topics.save([]);Match.clear();redo();toast('已清除',()=>{Topics.save(t);write('kq-reviews-v1',m);Match.reload();redo()})}});
  $('reply').onsubmit=e=>{e.preventDefault();const i=$('r-x'),t=i.value.trim();if(!t)return;if(!Match.add(cur(),read('kq-nick'),t))return toast(NOSAVE);i.value='';i.blur();redo();$(k==='match'?'mt-post':'m-v').querySelector('.r:last-child')?.scrollIntoView({block:'center'});toast('已回复')};
  $('m-v').onsubmit=e=>{e.preventDefault();const f=e.target.elements,h=f.h.value.trim(),t=f.x.value.trim();if(!h||!t)return;write('kq-nick',f.n.value.trim());const id='t-'+Date.now().toString(36);
    if(Topics.save([...Topics.all(),{id,k:lg,title:h,x:t,n:f.n.value.trim()||'匿名',t:Date.now()}])){stack.pop();location.replace('#/post/'+id)}else toast(NOSAVE)};
  $('m-v').addEventListener('change',e=>{if(e.target.id==='m-nick'){write('kq-nick',e.target.value.trim());$('nick').value=e.target.value.trim();toast('昵称已保存')}});
  document.addEventListener('error',e=>{if(e.target.closest?.('.logo,.hs'))e.target.remove();else if(e.target.closest?.('#mt-pic'))e.target.closest('figure').remove()},true);
  $('dock').onclick=e=>{const a=e.target.closest('a');if(a&&a.hash===(location.hash||'#/home')){e.preventDefault();scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}};
  history.scrollRestoration='manual';addEventListener('hashchange',route);
  Data.init({on:ON,lg:()=>lg,games,add,view,hero:()=>null,star:Story.star,extra:Story.extra,record:(t,at)=>record(data,t,at).s,title,body:(g,b)=>Story.body(data,g,b)});
  Match.online=ON;Match.init();
  route();if(ON)refresh();else{$('status').textContent=`网页预览版，显示 ${SNAP.at} 的数据。`}
})();
