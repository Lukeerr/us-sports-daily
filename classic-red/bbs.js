// 资讯、论坛和帖子页。资讯包括程序写的战报和 ESPN 新闻标题；发帖和回复只存在当前浏览器里，不会上传。
const News={cache:{},async get(k){return this.cache[k]??=fetch('https://site.api.espn.com/apis/site/v2/sports/'+(k==='MLB'?'baseball/mlb':'football/nfl')+'/news?limit=50',{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(d=>(d.articles||[]).filter(a=>a.headline&&/^https:/.test(a.links?.web?.href||'')).map(a=>({id:'n-'+a.id,k,title:a.headline,text:a.description||'',by:a.byline||'ESPN',t:Date.parse(a.published),url:a.links.web.href,pic:PUB?'':a.images?.find(i=>/^https:/.test(i.url))?.url||''}))).catch(e=>{delete this.cache[k];throw e})}};
const Topics={KEY:'kq-topics-v1',all(){try{return JSON.parse(localStorage.getItem(this.KEY))||[]}catch{return []}},save(l){try{localStorage.setItem(this.KEY,JSON.stringify(l));return true}catch{return false}}};
const Bbs=(()=>{
  const $=i=>document.getElementById(i);let x=null,view='',args=[],news=[],failed=false,tab='new',page=1,undo=null;
  const L=()=>x.lg(),box=()=>$('bbs-v'),name=()=>{try{return localStorage.getItem('kq-nick')||''}catch{return ''}};
  const when=t=>`${dayOf(t).slice(5)} ${clock(t)}`,last=id=>Match.list(id).reduce((m,c)=>Math.max(m,c.t),0);
  const key=p=>p.id.startsWith('g-')?p.id.slice(2):p.id;// 战报帖与比赛评论用同一个编号
  const reports=()=>x.games().filter(g=>g.hs!=null&&!g.off).slice(-80).map(g=>({id:'g-'+g.id,g,title:'[战报] '+x.title(g),by:'日报战报',t:g.t+3*36e5}));
  const mine=()=>Topics.all().filter(t=>t.k===L()).map(t=>({...t,by:t.n,mine:true}));
  const items=()=>view==='news'?[...reports(),...news.map(n=>({...n,title:'[外媒] '+n.title}))]:[...mine(),...reports().filter(p=>Match.count(key(p))),...reports().slice(-30).filter(p=>!Match.count(key(p)))];
  const order=l=>l.map(p=>({...p,r:last(key(p)),c:Match.count(key(p))})).sort((a,b)=>tab==='new'?b.t-a.t:tab==='hot'?b.c-a.c||b.t-a.t:Math.max(b.r,b.t)-Math.max(a.r,a.t));
  const row=p=>`<tr><th scope="row"><a href="#/post/${esc(p.id)}">${esc(p.title)}</a></th><td>${p.c}</td><td>${esc(p.by)}</td><td>${p.g&&!p.r?dayOf(p.g.t).slice(5):when(Math.max(p.r,p.t))}</td></tr>`;
  const teams=()=>DIVS[L()].map(([c,,ds])=>`<h3>${c}</h3><p>${ds.flatMap(d=>d[1]).map(t=>L()==='MLB'?'m:'+t:t).map(t=>`<a href="#/team/${t.replace(':','-')}">${nm(t)}</a>`).join('')}</p>`).join('');
  function list(){
    const N=view==='news',l=order(items()),pages=Math.max(1,Math.ceil(l.length/30));page=Math.min(page,pages);
    box().innerHTML=`<div class="b-list"><aside class="box"><h2 class="bar"><b>话题广场</b></h2><p class="b-zone"><a href="#/news">${L()}资讯</a><a href="#/bbs">${L()}论坛</a><a href="${L()==='NFL'?'mlb':'nfl'}.html#/bbs">${L()==='NFL'?'MLB':'NFL'}论坛</a></p><h2 class="bar"><b>球队专区</b></h2><div class="b-zone">${teams()}</div></aside>
      <section class="box"><p class="b-crumb"><a href="#/bbs">社区</a> » <a href="#/${view}">${L()}${N?'资讯':'论坛'}</a></p><div class="b-top"><div><h2>#${L()}${N?'资讯':'论坛'}</h2><p>${N?'日报根据比分写的战报，加上 ESPN 的英文新闻标题。':'聊比赛、聊球员。帖子和回复只保存在这个浏览器里。'}</p></div><button type="button" data-new>发帖</button></div>
      <div id="b-new" hidden></div><div class="b-tab" role="group" aria-label="排序">${[['reply','最新回复'],['new','最新发布'],['hot','回复最多']].map(([k,n])=>`<button type="button" data-tab="${k}" aria-pressed="${k===tab}">${n}</button>`).join('')}</div>
      <table class="b-t"><thead><tr><th scope="col">标题</th><th scope="col">回复</th><th scope="col">作者</th><th scope="col">时间</th></tr></thead><tbody>${l.slice((page-1)*30,page*30).map(row).join('')}</tbody></table>${l.length?'':'<p class="tip">还没有帖子，点“发帖”写第一条。</p>'}${N&&failed?'<p class="tip">ESPN 新闻没能读取，请稍后点“刷新”。</p>':''}
      ${pages>1?`<div class="d-pg"><button type="button" data-pg="${page-1}"${page<2?' disabled':''}>上一页</button><span>第 ${page} / ${pages} 页</span><button type="button" data-pg="${page+1}"${page>=pages?' disabled':''}>下一页</button></div>`:''}</section></div>`;
    if(args[0]==='new')compose()}
  function compose(){const e=$('b-new');e.hidden=false;e.innerHTML=`<form id="b-form"><div class="f2"><label>昵称<input name="n" maxlength="20" placeholder="匿名" autocomplete="off" value="${esc(name())}"></label><label>标题<input name="h" maxlength="60" required></label></div><label>正文<textarea name="x" rows="5" maxlength="2000" required></textarea></label><div class="go"><button>发布帖子</button><span role="status"></span></div></form>`;e.querySelector('[name=h]').focus()}
  const find=id=>id.startsWith('t-')?mine().find(p=>p.id===id):id.startsWith('n-')?news.find(p=>p.id===id):reports().find(p=>p.id===id)||x.games().filter(g=>'g-'+g.id===id).map(x.view).filter(g=>g.hs!=null).map(g=>({id,g,title:'[战报] '+x.title(g),by:'日报战报',t:g.t+3*36e5}))[0];
  const side=(h,l)=>`<section class="box"><h2 class="bar"><b>${h}</b></h2>${l.map(p=>`<a href="#/post/${esc(p.id)}">${esc(p.title)}<small>${p.c} 回复　${p.g?dayOf(p.g.t).slice(5):when(p.t)}</small></a>`).join('')}</section>`;
  function post(){
    const id=args[0]||'',p=find(id),kind=id[0]==='n'?'news':'bbs';
    if(!p){box().innerHTML=`<section class="box"><p class="b-none">${id[0]==='n'&&!news.length&&!failed?'正在读取新闻…':'没有找到这篇帖子，可能已经删除。'}<a href="#/${kind}">返回列表</a></p></section>`;return}
    const all=order([...reports(),...news.map(n=>({...n,title:'[外媒] '+n.title})),...mine()].filter(q=>q.id!==id)),k=key(p),head=`${p.g||kind==='bbs'?'':'[外媒] '}${p.title}`;
    const text=p.g?x.body(p.g,null).map(t=>`<p>${esc(t)}</p>`).join(''):p.url?`<p>${esc(p.text)}</p><p><a class="b-out" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">去 ESPN 看英文原文 ›</a></p>`:p.x.split(/\n+/).map(t=>`<p>${esc(t)}</p>`).join('');
    box().innerHTML=`<div class="b-post"><section class="box"><p class="b-crumb"><a href="#/bbs">社区</a> » <a href="#/${kind==='news'||p.g?'news':'bbs'}">${L()}${kind==='news'||p.g?'资讯':'论坛'}</a> » ${esc(head.slice(0,16))}…</p><h2 class="b-h">${esc(head)}<small id="b-n"></small></h2>
      <article class="b-main"><header><span class="b-a">${esc(p.by.slice(0,1))}</span><div><b>${esc(p.by)}</b><i>楼主</i><time>${p.g?`${dayOf(p.g.t)} ${clock(p.g.t)} 开赛`:`${dayOf(p.t)} ${clock(p.t)}`}</time>${p.mine?'<button type="button" data-kill>删除帖子</button>':''}</div></header><div class="b-x"><div id="b-pic">${p.pic&&x.on?`<img src="${esc(p.pic)}" alt=""><small>图：ESPN</small>`:''}</div><div id="b-body">${text}</div>${p.g?`<div class="b-act"><button type="button" data-id="${esc(p.g.id)}" data-to="stats">数据统计</button><button type="button" data-id="${esc(p.g.id)}" data-to="talk">给球员打分</button><a href="#/team/${p.g.a.replace(':','-')}">${nm(p.g.a)}</a><a href="#/team/${p.g.h.replace(':','-')}">${nm(p.g.h)}</a></div>`:''}</div></article>
      <h2 class="bar b-r"><b>全部回复</b></h2><div id="b-re"></div><form id="b-say"><label>昵称<input name="n" maxlength="20" placeholder="匿名" autocomplete="off" value="${esc(name())}"></label><label>回复<textarea name="x" rows="4" maxlength="500" required></textarea></label><div class="go"><button>回复</button><span role="status"></span></div><p class="tip">回复只保存在这台电脑的这个浏览器里。</p></form></section>
      <aside>${side('回复最多',[...all].sort((a,b)=>b.c-a.c||b.t-a.t).slice(0,6))}${side('最新帖子',[...all].sort((a,b)=>b.t-a.t).slice(0,6))}</aside></div>`;
    replies(k);
    if(p.g&&x.on){const now=id,ok=()=>args[0]===now&&view==='post'&&$('b-body');
      GamePhotos.box(p.g.espn).then(b=>{if(b&&ok())$('b-body').innerHTML=x.body(p.g,b).map(t=>`<p>${esc(t)}</p>`).join('')},()=>{});
      GamePhotos.get(p.g.espn).then(l=>{if(!l.length||!ok())return;const i=new Image;i.alt=l[0].text;i.src=l[0].src;i.onerror=()=>$('b-pic').replaceChildren();const s=document.createElement('small');s.textContent='图：ESPN'+(l[0].by?'，'+l[0].by:'');$('b-pic').replaceChildren(i,s)},()=>{})}}
  function replies(k){const l=Match.list(k);$('b-n').textContent=`${l.length} 回复`;
    $('b-re').innerHTML=l.map((c,i)=>`<div class="b-f"><span class="b-a">${esc(c.n.slice(0,1))}</span><div><b>${esc(c.n)}</b><time>${when(c.t)}</time><button type="button" data-drop="${esc(c.id)}">删除</button><i>${i+1}楼</i><p>${c.pn?`<em>评${esc(c.pn)}</em> `:''}${esc(c.x)}</p></div></div>`).join('')||'<p class="tip">还没有回复，写下第一条。</p>'}
  const busy=()=>[...box().querySelectorAll('textarea,[name=h]')].some(e=>e.value.trim())||box().contains(document.activeElement);
  function draw(v,a){
    if(!x)return;if(v){view=v;args=a||[];page=1}else if(busy())return;
    if(!['news','bbs','post'].includes(view)){if(v)box().innerHTML='';return}
    Match.reload();view==='post'?post():list();
    if(x.on&&!news.length&&(view==='news'||view==='post'))News.get(L()).then(n=>{news=n;failed=false},()=>{failed=true}).then(()=>{if(['news','post'].includes(view)&&!busy()&&(view==='news'||args[0]?.[0]==='n'))view==='post'?post():list()})}
  function init(ctx){x=ctx;
    box().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.tab){tab=d.tab;page=1;list();box().querySelector(`[data-tab=${tab}]`).focus()}else if(d.pg){page=+d.pg;list();scrollTo(0,0)}
      else if('new' in d){if(view==='news')location.hash='#/bbs/new';else compose()}
      else if(d.drop){const k=args[0].startsWith('g-')?args[0].slice(2):args[0];Match.drop(k,d.drop);replies(k)}
      else if('kill' in d){const l=Topics.all(),p=l.find(t=>t.id===args[0]);Topics.save(l.filter(t=>t!==p));box().innerHTML=`<section class="box"><p class="b-none">帖子已删除。<button type="button" data-undo>撤销</button><a href="#/bbs">返回论坛</a></p></section>`;undo=p}
      else if('undo' in d&&undo){Topics.save([...Topics.all(),undo]);undo=null;post()}});
    box().addEventListener('submit',e=>{e.preventDefault();const f=e.target,n=f.elements.n.value.trim(),t=f.elements.x.value.trim(),msg=f.querySelector('[role=status]');if(!t)return;
      try{localStorage.setItem('kq-nick',n)}catch{}
      if(f.id==='b-form'){const h=f.elements.h.value.trim();if(!h)return;const id='t-'+Date.now().toString(36);if(Topics.save([...Topics.all(),{id,k:L(),title:h,x:t,n:n||'匿名',t:Date.now()}]))location.hash='#/post/'+id;else msg.textContent='没能保存，浏览器禁用了本地存储。'}
      else{const k=args[0].startsWith('g-')?args[0].slice(2):args[0];if(Match.add(k,n,t)){f.elements.x.value='';msg.textContent='已回复。';replies(k)}else msg.textContent='没能保存，浏览器禁用了本地存储。'}})}
  return {init,draw}})();
