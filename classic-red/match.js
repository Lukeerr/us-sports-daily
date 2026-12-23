// 单场比赛面板：逐节得分表、两队与球员对比图、球员打分和评论。
// 打分和评论只存在当前浏览器的 localStorage 里，不会上传。
const Match=(()=>{
  const $=i=>document.getElementById(i),num=v=>parseFloat(v)||0,KEY='kq-reviews-v1';
  let store={},game=null,box=null,turn=0,open={};
  try{store=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  const reload=()=>{try{store=JSON.parse(localStorage.getItem(KEY))||store}catch{}};
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));return true}catch{return false}};
  const mine=()=>store[game.id]??={ratings:[],comments:[]};
  const nick=()=>$('nick').value.trim()||'匿名';
  const people=()=>box?[...box.players.away,...box.players.home]:[];

  /* 对比图 */
  const ratio=v=>{const [a,b]=String(v||'').split('-').map(Number);return b?a/b:0},secs=v=>{const [m,s]=String(v||'').split(':').map(Number);return m*60+(s||0)||0};
  const second=v=>num(String(v||'').split('-')[1]);
  const TEAMROWS=[['总码数','totalYards',num],['传球码数','netPassingYards',num],['冲球码数','rushingYards',num],['首攻数','firstDowns',num],['三档转换','thirdDownEff',ratio],['控球时间','possessionTime',secs]];
  const BAD=[['失误','turnovers',num],['被擒杀码数','sacksYardsLost',second,v=>second(v)],['罚码','totalPenaltiesYards',second,v=>second(v)]];
  // MLB 的对比项
  const MTEAM=[['安打','batting.hits',num],['全垒打','batting.homeRuns',num],['保送','batting.walks',num],['盗垒','batting.stolenBases',num],['打击率','batting.avg',num],['OPS','batting.OPS',num]];
  const MBAD=[['被三振','batting.strikeouts',num],['残垒','batting.runnersLeftOnBase',num],['用球数','pitching.pitches',num]];
  const bat=s=>`${s['hits-atBats']||'0-0'}，${s.runs||0} 得分，${s.strikeouts||0} 三振`;
  const MCATS=[['安打','batting','hits',4,bat],['打点','batting','RBIs',3,bat],['三振（投手）','pitching','strikeouts',3,s=>`投 ${s['fullInnings.partInnings']} 局，被打 ${s.hits||0} 安，失 ${s.runs||0} 分`]];
  const CATS=[['传球码数','passing','passingYards',1,s=>`${s['completions/passingAttempts']||'0/0'}，${s.passingTouchdowns||0} 达阵，${s.interceptions||0} 被抄截`],
    ['冲球码数','rushing','rushingYards',3,s=>`${s.rushingAttempts||0} 次，${s.rushingTouchdowns||0} 达阵`],
    ['接球码数','receiving','receivingYards',3,s=>`接 ${s.receptions||0} 次，${s.receivingTouchdowns||0} 达阵`],
    ['擒抱数','defensive','totalTackles',3,s=>`${num(s.sacks)} 擒杀，${s.passesDefended||0} 次破坏传球`]];
  const top=(side,cat,key,n)=>box.players[side].filter(p=>p.s[cat]).sort((a,b)=>num(b.s[cat][key])-num(a.s[cat][key])).slice(0,n);
  const bar=(c,v,max)=>`<span class="tr ${c}"><i style="width:${max>0?Math.max(0,v)/max*100:0}%"></i></span>`;
  function teamRow([name,key,val,show=v=>v],less){
    const a=box.team.away[key],h=box.team.home[key];if(a==null||h==null)return '';
    const x=val(a),y=val(h),m=Math.max(x,y),best=(p,q)=>p!==q&&(less?p<q:p>q)?'best':'';
    return `<div class="br"><b class="${best(x,y)}">${esc(show(a))}</b>${bar('a',x,m)}<span class="nm">${name}</span>${bar('h',y,m)}<b class="${best(y,x)}">${esc(show(h))}</b></div>`}
  function catRows([name,cat,key,n,text]){
    const A=top('away',cat,key,n),H=top('home',cat,key,n),max=Math.max(1,...[...A,...H].map(p=>num(p.s[cat][key])));
    const cell=(p,c)=>p?`<div class="pl ${c}"><span class="who"><strong>${esc(p.name)}</strong><b>${esc(p.s[cat][key])}</b></span>${bar(c,num(p.s[cat][key]),max)}<small>${esc(text(p.s[cat]))}</small></div>`:'<div></div>';
    return `<h4>${name}</h4>${Array.from({length:Math.max(A.length,H.length)},(_,i)=>`<div class="pr">${cell(A[i],'a')}${cell(H[i],'h')}</div>`).join('')}`}
  function lineTable(){
    const M=!!game.lg,E=M&&box?.rhe,L=box?.line,n=L?Math.max(L.away?.length||0,L.home?.length||0):0,heads=Array.from({length:n},(_,i)=>M?`${i+1}`:i<4?`第 ${i+1} 节`:n>5?`加时 ${i-3}`:'加时');
    const row=(t,s,l,c,e)=>`<tr class="${c}"><th scope="row">${nm(t)}</th>${heads.map((_,i)=>`<td>${l?.[i]??''}</td>`).join('')}${e?`<td>${e[0]}</td><td>${e[1]}</td>`:''}<td>${s}</td></tr>`;
    return `<table class="line"><thead><tr><td></td>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}${E?'<th scope="col">安打</th><th scope="col">失误</th>':''}<th scope="col">总分</th></tr></thead><tbody>${row(game.a,game.as,L?.away,game.as<game.hs?'down':'',E?.away)}${row(game.h,game.hs,L?.home,game.hs<game.as?'down':'',E?.home)}</tbody></table>`}
  function drawData(msg){
    const key=`<div class="key"><span><i class="a"></i>${nm(game.a)}</span><span>${nm(game.h)}<i class="h"></i></span></div>`;
    $('data').innerHTML=(box?lineTable()+`<div class="cmp"><div><h3>球队对比</h3>${key}${(game.lg?MTEAM:TEAMROWS).map(r=>teamRow(r)).join('')}<h4>越少越好</h4>${(game.lg?MBAD:BAD).map(r=>teamRow(r,true)).join('')}<p class="tip">每行以数值较大的一方为满格。</p><h3>${game.lg?'投手':'防守球员'}</h3>${key}${catRows(game.lg?MCATS[2]:CATS[3])}</div><div><h3>${game.lg?'打者':'进攻球员'}</h3>${key}${(game.lg?MCATS.slice(0,2):CATS.slice(0,3)).map(catRows).join('')}</div></div>`:`<p class="tip">${msg}</p>`)}

  /* 打分和评论 */
  const LINE=[['batting',s=>`${s['hits-atBats']} 安打，${s.RBIs||0} 打点`],['pitching',s=>`投 ${s['fullInnings.partInnings']} 局，${s.strikeouts} 三振，失 ${s.runs} 分`],['passing',s=>`传球 ${s.passingYards} 码`],['rushing',s=>`冲球 ${s.rushingYards} 码`],['receiving',s=>`接球 ${s.receivingYards} 码`],['defensive',s=>`${s.totalTackles} 次擒抱`],['interceptions',s=>`${s.interceptions} 次抄截`],['kicking',s=>`射门 ${s['fieldGoalsMade/fieldGoalAttempts']||'0/0'}`],['punting',s=>`弃踢 ${s.punts||0} 次`],['kickReturns',s=>`开球回攻 ${s.kickReturnYards||0} 码`],['puntReturns',s=>`弃踢回攻 ${s.puntReturnYards||0} 码`]];
  const brief=p=>LINE.filter(([k])=>p.s[k]).slice(0,2).map(([k,f])=>f(p.s[k])).join('，');
  function order(side){const first=(game.lg?[['pitching','fullInnings.partInnings',2],['batting','hits',6]]:[['passing','passingYards',1],['rushing','rushingYards',2],['receiving','receivingYards',3],['defensive','totalTackles',2]]).flatMap(c=>top(side,...c));
    return [...new Set([...first,...box.players[side]])]}
  function rate(id){const l=mine().ratings.filter(r=>r.p===id),me=l.find(r=>r.n===nick())?.s||0;
    return `<span class="stars" role="group" aria-label="打分">${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" aria-pressed="${n===me}" aria-label="${n} 分" class="${n<=me?'on':''}">★</button>`).join('')}</span><span class="avg"><b>${l.length?(l.reduce((s,r)=>s+r.s,0)/l.length).toFixed(1):'–'}</b><small>${l.length?l.length+' 人打分':'暂无打分'}</small></span>`}
  function drawPlayers(){
    $('players').hidden=!box;if(!box){$('players').innerHTML='';return}
    $('players').innerHTML=[['away',game.a,'a'],['home',game.h,'h']].map(([side,t,c])=>{const l=order(side),show=open[side]?l:l.slice(0,8);
      return `<div><h3 class="th ${c}">${nm(t)}</h3>${show.map(p=>`<div class="rt" data-p="${esc(p.id)}"><span class="hd">${/^https:\/\//.test(p.pic)?`<img loading="lazy" alt="" src="${esc(p.pic)}">`:''}</span><span class="who2"><strong>${esc(p.name)}</strong><small>${p.no?esc(p.no)+' 号，':''}${esc(brief(p))}</small></span><span class="rate">${rate(p.id)}</span><button type="button" class="say" data-say aria-label="评论 ${esc(p.name)}">评论</button></div>`).join('')}${l.length>8?`<button type="button" class="more" data-more="${side}">${open[side]?'收起':`展开全部 ${l.length} 名球员`}</button>`:''}</div>`}).join('');
    $('players').querySelectorAll('img').forEach(i=>i.onerror=()=>i.remove())}
  function drawForm(){
    const opt=(t,s)=>`<optgroup label="${nm(t)}">${order(s).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</optgroup>`,old=$('about').value;
    $('about').innerHTML='<option value="">整场比赛</option>'+(box?opt(game.a,'away')+opt(game.h,'home'):'');
    if([...$('about').options].some(o=>o.value===old))$('about').value=old}
  function drawComments(){
    const m=mine(),l=[...m.comments].reverse();
    $('count').textContent=l.length?`${l.length} 条评论`:'';
    $('comments').innerHTML=l.map(c=>{const s=c.p&&m.ratings.find(r=>r.p===c.p&&r.n===c.n)?.s;
      return `<li data-c="${esc(c.id)}"><div><strong>${esc(c.n)}</strong><time>${label(dayOf(c.t))} ${clock(c.t)}</time><button type="button" data-del>删除</button></div>${c.p?`<span class="tag">${esc(c.pn)}${s?`　<i>${'★'.repeat(s)}</i>`:''}</span>`:''}<p>${esc(c.x)}</p></li>`}).join('')||'<li class="none">还没有评论，写下第一条。</li>'}

  async function show(g){
    const me=++turn;if(!game||g.id!==game.id){open={};$('text').value='';$('about').value='';$('say-msg').textContent=''}
    game=g;box=null;reload();
    $('match-name').textContent=`${nm(g.a)} ${g.as}:${g.hs} ${nm(g.h)}`;
    const all=msg=>{drawData(msg);drawPlayers();drawForm();drawComments()};
    all(Match.online?'正在读取这场比赛的数据…':'网页预览版读不到球员数据，请用电脑版查看。');
    if(!Match.online)return;
    const b=await GamePhotos.box(g.espn).catch(()=>null);if(me!==turn)return;
    box=b;all('没能读取这场比赛的数据，请检查网络后点右上角“刷新”。')}

  function init(){
    try{$('nick').value=localStorage.getItem('kq-nick')||''}catch{}
    $('nick').onchange=()=>{try{localStorage.setItem('kq-nick',$('nick').value.trim())}catch{}if(game)drawPlayers()};
    $('players').onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.more){const s=b.dataset.more;open[s]=!open[s];drawPlayers();$('players').querySelector(`[data-more=${s}]`)?.focus();return}
      const row=b.closest('[data-p]'),id=row.dataset.p;
      if('say' in b.dataset){$('about').value=id;$('text').focus();return}
      reload();const m=mine(),n=nick(),s=+b.dataset.star,i=m.ratings.findIndex(r=>r.p===id&&r.n===n);
      if(i>=0&&m.ratings[i].s===s)m.ratings.splice(i,1);else if(i>=0)m.ratings[i].s=s;else m.ratings.push({p:id,n,s});
      if(!save())$('say-msg').textContent='浏览器不允许保存，关闭页面后打分会消失。';
      row.querySelector('.rate').innerHTML=rate(id);row.querySelector(`[data-star="${s}"]`).focus();drawComments()};
    $('say').onsubmit=e=>{e.preventDefault();const x=$('text').value.trim();if(!x){$('say-msg').textContent='先写点内容再发布。';$('text').focus();return}
      reload();const p=$('about').value;
      mine().comments.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),n:nick(),p,pn:people().find(q=>q.id===p)?.name||'',x,t:Date.now()});
      $('say-msg').textContent=save()?'已发布。':'浏览器不允许保存，关闭页面后评论会消失。';$('text').value='';$('about').value='';drawComments()};
    $('comments').onclick=e=>{if(!e.target.closest('[data-del]'))return;reload();const id=e.target.closest('li').dataset.c,m=mine(),i=m.comments.findIndex(c=>c.id===id);
      if(i<0)return;const [c]=m.comments.splice(i,1);save();drawComments();
      $('say-msg').innerHTML='已删除。<button type="button" id="undo">撤销</button>';const gid=game.id;
      $('undo').onclick=()=>{reload();(store[gid]??={ratings:[],comments:[]}).comments.splice(i,0,c);save();$('say-msg').textContent='已恢复。';if(game.id===gid)drawComments()}}}
  const count=id=>store[id]?.comments?.length||0;
  const list=id=>store[id]?.comments||[];
  // 帖子回复与比赛评论共用一份存储；编号 n- 开头是新闻，t- 开头是自己发的帖子
  const add=(id,n,text)=>{reload();(store[id]??={ratings:[],comments:[]}).comments.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),n:n||'匿名',p:'',pn:'',x:text,t:Date.now()});return save()};
  const drop=(id,c)=>{reload();if(store[id])store[id].comments=store[id].comments.filter(q=>q.id!==c);return save()};
  // 撤销删除时原样放回；手机版“我的”页要列出全部评论
  const put=(id,c)=>{reload();const l=(store[id]??={ratings:[],comments:[]}).comments;l.push(c);l.sort((a,b)=>a.t-b.t);return save()};
  const all=()=>store,score=(id,p)=>{const l=(store[id]?.ratings||[]).filter(r=>r.p===p);return l.length?{avg:l.reduce((s,r)=>s+r.s,0)/l.length,n:l.length}:null},clear=()=>{store={};return save()};
  return {show,init,count,list,add,drop,put,all,score,clear,reload,online:false};
})();
