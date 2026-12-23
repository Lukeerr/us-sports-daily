// 总首页：两个联盟的比分条、资讯列表、热榜和入口。点进去分别到 nfl.html 和 mlb.html。
(()=>{
  // 旧网址里的栏目（index.html#/games 之类）转到对应分站
  const h=location.hash;if(h.length>2){location.replace((/^#\/mlb$|[/-]m[-:4]|\/player\/mlb/.test(h)?'mlb':'nfl')+'.html'+location.search+(h==='#/mlb'||h==='#/home'?'':h));return}
  const $=i=>document.getElementById(i),ON=HOSTED||PUB||/^(file|chrome-extension):$/.test(location.protocol)||window.DEMO;
  let csv=[SNAP.games,SNAP.standings],data=build(...csv),mlb=MSNAP,news=[],shown=12;
  const at=g=>g.lg?'mlb.html':'nfl.html',to=(g,p)=>`${at(g)}${location.search}#/${p}`,postOf=p=>`${p.k==='MLB'?'mlb':'nfl'}.html${location.search}#/post/${p.id}`;
  const view=g=>g.live?{...g,as:g.live.as,hs:g.live.hs}:g,wrap=g=>({id:'g-'+g.id,k:g.lg||'NFL',g,title:'[战报] '+Story.title(data,g),t:g.t+3*36e5});
  function strip(){
    const now=Date.now(),N=data.games.filter(g=>!g.off),done=N.filter(g=>g.hs!=null).slice(-8),live=[...N,...mlb].filter(g=>g.live),next=N.filter(g=>g.hs==null&&!g.live&&g.t>now-6*36e5).slice(0,8),M=mlb.filter(g=>g.hs!=null).slice(-4),mn=mlb.filter(g=>g.hs==null&&!g.live&&g.t>now&&g.t<now+3*864e5).slice(0,6);
    const recent=M.length&&now-M.at(-1).t<4*864e5?M:[],l=[...done,...recent].sort((a,b)=>a.t-b.t).concat(live,[...next,...mn].sort((a,b)=>a.t-b.t),recent.length?[]:M.slice(-3));
    const row=(t,s,win)=>`<span class="tr2 ${win===false?'l':''}">${logo('nfl',t,ON)}<b>${nm(t)}</b><strong>${s}</strong></span>`;
    $('ticker').innerHTML=l.map(g=>{const v=view(g),d=v.hs!=null,w=to(g,d?'post/g-'+g.id:'games');
      return `<a class="gm" href="${w}"><span class="bd"><span class="r1"><span>${g.lg?'MLB '+esc(g.round):'NFL '+stage(g).replaceAll(' ','')}</span><em class="${d&&!g.live?'':'now'}">${g.live?period(g.live):d?'已结束':'未开始'}</em></span>${row(g.a,d?v.as:bj(g.t).slice(5,10),d?v.as>=v.hs:null)}${row(g.h,d?v.hs:g.tbd?'待定':clock(g.t),d?v.hs>=v.as:null)}</span></a>`}).join('');
    const f=$('ticker').children[Math.max(0,done.length-3)];if(f&&!strip.on){strip.on=true;$('ticker').scrollLeft=f.offsetLeft-$('ticker').offsetLeft}arrows()}
  const arrows=()=>{const b=$('ticker');$('hl').disabled=b.scrollLeft<4;$('hr').disabled=b.scrollLeft+b.clientWidth>b.scrollWidth-4};
  // 战报和新闻各按时间排好，再交替排列
  const reports=()=>[...data.done.slice(-24),...mlb.filter(g=>g.hs!=null).slice(-8)].map(wrap);
  const feed=()=>{const by=(a,b)=>b.t-a.t,r=reports().sort(by),n=news.map(n=>({...n,title:'[外媒] '+n.title})).sort(by),o=[];for(let i=0;i<Math.max(r.length,n.length);i++)o.push(...[r[i],n[i]].filter(Boolean));return o};
  function list(){
    const l=feed(),s=l.slice(0,shown);
    $('p-list').innerHTML=s.map(p=>{const n=Match.count(p.g?p.g.id:p.id),b=p.g&&boxes[p.g.id];
      return `<a class="p-i" href="${postOf(p)}"><span class="im" style="background:${p.g?col(win(p.g)):'#555'}">${p.g?`<i>${nm(win(p.g))}</i>`:'<i>ESPN</i>'}${ON&&(p.pic||pics[p.id])?`<img alt="" src="${esc(p.pic||pics[p.id])}" loading="lazy">`:''}</span><span><b>${esc(p.title)}</b><span class="p-x">${esc(p.g?Story.body(data,p.g,b).map(t=>t.replace(/。$/,'')).join('；'):p.text)}</span><small><span>${n} 回复</span><span>${p.k} ${p.g?'战报':'资讯'}　${dayOf(p.g?p.g.t:p.t).slice(5)}</span></small></span></a>`}).join('');
    $('p-more').hidden=shown>=l.length;
    $('p-list').querySelectorAll('img').forEach(i=>i.onerror=()=>i.remove());
    const best=[...data.done.slice(-16)].sort((a,b)=>rank(data,b)-rank(data,a)).map(wrap),out=news.map(n=>({...n,title:'[外媒] '+n.title})),hot=[];for(let i=0;hot.length<10&&(best[i]||out[i]);i++)hot.push(...[best[i],out[i]].filter(Boolean));
    $('p-hot').innerHTML=hot.slice(0,10).map(p=>`<li><a href="${postOf(p)}">${esc(p.title)}</a></li>`).join('');
    if(ON)for(const p of s)if(p.g&&!asked.has(p.id)){asked.add(p.id);
      Promise.all([GamePhotos.get(p.g.espn),GamePhotos.box(p.g.espn)]).then(([f,b])=>{if(f[0])pics[p.id]=f[0].src;if(b)boxes[p.g.id]=b;later()},()=>{})}}
  const pics={},boxes={},asked=new Set;let wait=0;const later=()=>{clearTimeout(wait);wait=setTimeout(()=>{const f=document.activeElement?.closest?.('.p-i'),i=f?[...$('p-list').children].indexOf(f):-1;list();if(i>=0)$('p-list').children[i]?.focus({preventScroll:true})},250)};
  const draw=()=>{strip();list()};
  async function refresh(){
    $('reload').disabled=true;$('status').textContent='正在获取最新比分…';let ok=0;
    const get=async f=>{const r=await fetch(SRC+f,{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.text()};let board=[];
    const job=[Promise.all([get('games.csv'),get('standings.csv')]).then(c=>{data=build(...c,board);csv=c;ok++}),getBoard().then(b=>{board=b;data=build(...csv,b);ok++}),loadMLB().then(l=>{mlb=l;ok++}),...['NFL','MLB'].map(k=>News.get(k).then(n=>{news=[...news.filter(q=>q.k!==k),...n.slice(0,20)]}))];
    await Promise.allSettled(job.map(p=>p.then(draw)));
    $('status').textContent=ok?`数据已更新，获取时间 ${clock(Date.now())}（北京时间）。`:`没能获取最新数据，当前显示 ${SNAP.at} 的数据。`;$('reload').disabled=false}
  const by=n=>$('ticker').scrollBy({left:n*$('ticker').clientWidth*.85,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  $('hl').onclick=()=>by(-1);$('hr').onclick=()=>by(1);$('ticker').onscroll=arrows;addEventListener('resize',arrows);
  $('p-more').onclick=()=>{shown+=12;list()};$('up').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  $('reload').onclick=()=>{News.cache={};refresh()};
  document.addEventListener('error',e=>{if(e.target.closest?.('.logo'))e.target.remove()},true);
  draw();if(ON)refresh();else{$('reload').hidden=true;$('status').textContent=`网页预览版，显示 ${SNAP.at} 的数据。`}
})();
