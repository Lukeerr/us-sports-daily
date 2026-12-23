// 日报逻辑：读取 NFL 赛季数据，按北京时间的比赛日生成一期日报。
const SRC='https://raw.githubusercontent.com/nflverse/nfldata/master/data/';
const TEAM=Object.fromEntries('BUF 比尔 00338d,MIA 海豚 007c83,NE 爱国者 0a2342,NYJ 喷气机 125740,BAL 乌鸦 241773,CIN 猛虎 c83803,CLE 布朗 4a2a12,PIT 钢人 303030,HOU 德州人 03202f,IND 小马 003a70,JAX 美洲虎 006073,TEN 泰坦 2f6db0,DEN 野马 c63d0f,KC 酋长 c8102e,LAC 闪电 0068a8,LV 突袭者 4b5055,DAL 牛仔 1d3f73,NYG 巨人 0b2265,PHI 老鹰 004c54,WAS 指挥官 5a1414,CHI 熊队 0b162a,DET 雄狮 0069a6,GB 包装工 203731,MIN 维京人 4f2683,ATL 猎鹰 a71930,CAR 黑豹 0077a8,NO 圣徒 75643c,TB 海盗 b20a0a,ARI 红雀 97233f,LA 公羊 003594,SEA 海鹰 0b2d52,SF 49人 aa0000'.split(',').map(s=>{const [a,n,c]=s.split(' ');return [a,{n,c}]}));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nm=t=>TEAM[t]?TEAM[t].n:esc(t),col=t=>TEAM[t]?'#'+TEAM[t].c:'#555';

function parseCSV(text){
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else quoted=false}else cell+=c}
    else if(c==='"')quoted=true;
    else if(c===','){row.push(cell);cell=''}
    else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}
    else cell+=c}
  if(cell||row.length){row.push(cell);rows.push(row)}
  const head=rows.shift()||[];
  return rows.filter(r=>r.length===head.length).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]])));
}
// 美东时间转成 UTC 时间戳；夏令时为 3 月第二个周日至 11 月第一个周日
function etToUtc(day,time){
  const [y,m,d]=day.split('-').map(Number),[h,mi]=(time||'13:00').split(':').map(Number);
  const sunday=(mon,nth)=>{const w=new Date(Date.UTC(y,mon-1,1)).getUTCDay();return 1+(7-w)%7+(nth-1)*7};
  const md=m*100+d,dst=md>=300+sunday(3,2)&&md<1100+sunday(11,1);
  return Date.UTC(y,m-1,d,h+(dst?4:5),mi);
}
const bj=t=>new Date(t+8*36e5).toISOString();// 北京时间的 ISO 字符串
const dayOf=t=>bj(t).slice(0,10),clock=t=>bj(t).slice(11,16);
const label=d=>{const [y,m,x]=d.split('-').map(Number);return `${m}月${x}日 周${'日一二三四五六'[new Date(Date.UTC(y,m-1,x)).getUTCDay()]}`};

function build(gamesText,standText,board=[]){
  const all=parseCSV(gamesText);
  if(!all.length||!('home_score' in all[0]))throw Error('比分数据格式不对');
  const season=Math.max(...all.map(g=>+g.season));
  const games=all.filter(g=>+g.season===season).map(g=>({id:g.game_id,type:g.game_type,week:+g.week,t:etToUtc(g.gameday,g.gametime),a:g.away_team,h:g.home_team,as:g.away_score===''?null:+g.away_score,hs:g.home_score===''?null:+g.home_score,ot:g.overtime==='1',aq:g.away_qb_name||'',hq:g.home_qb_name||'',st:g.stadium||'',espn:/^\d+$/.test(g.espn)?g.espn:'',
    tbd:g.game_type==='REG'&&+g.week===18&&g.home_score===''&&g.gametime==='13:00'})).sort((x,y)=>x.t-y.t);
  if(board.length)overlay(games,board,t=>t in TEAM);
  const done=games.filter(g=>g.hs!=null);
  return {season,games,done,days:[...new Set(done.map(g=>dayOf(g.t)))],stand:parseCSV(standText).filter(s=>+s.season===season)};
}
function record(data,team,t){let w=0,l=0,d=0;
  for(const g of data.done){if(g.type!=='REG'||g.t>t||(g.a!==team&&g.h!==team))continue;
    const m=g.a===team?g.as-g.hs:g.hs-g.as;m>0?w++:m<0?l++:d++}
  return {w,l,d,s:`${w}胜${l}负${d?d+'平':''}`}}
const win=g=>g.as>=g.hs?g.a:g.h,qbOf=g=>g.as>=g.hs?g.aq:g.hq,lose=g=>g.as>=g.hs?g.h:g.a,hi=g=>Math.max(g.as,g.hs),lo=g=>Math.min(g.as,g.hs),gap=g=>hi(g)-lo(g);
const ROUND={WC:'外卡轮',DIV:'分区轮',CON:'联会决赛',SB:'超级碗'};
const stage=g=>g.lg?g.round:ROUND[g.type]||`第 ${g.week} 周`;
function verb(g){const m=gap(g);if(g.lg)return m===0?'战平':m===1?'险胜':m>=7?'大胜':'击败';return m===0?'战平':m<=3?'险胜':m>=21?'大胜':'击败'}
// 头条：两队胜场越多、比分越接近，排名越靠前；季后赛优先
function lead(data,gs){return [...gs].sort((x,y)=>rank(data,y)-rank(data,x))[0]}
function rank(data,g){return record(data,g.a,g.t).w+record(data,g.h,g.t).w+(gap(g)<=3?5:gap(g)<=8?2:0)+(g.type!=='REG'?50:0)}
// 数据看点：每条是一个大数字加一句说明
function facts(data,gs){const out=[],by=f=>[...gs].sort((x,y)=>f(y)-f(x))[0],add=(n,t)=>out.push({n,t});
  if(gs.length>1){const b=by(gap),t=by(g=>g.as+g.hs),low=by(g=>-(g.as+g.hs));
    if(gap(b))add(gap(b),`最大分差，${nm(win(b))}胜${nm(lose(b))}`);
    add(t.as+t.hs,`单场总分最高，${nm(t.a)}对${nm(t.h)}`);add(low.as+low.hs,`单场总分最低，${nm(low.a)}对${nm(low.h)}`);
    add(gs.filter(g=>gap(g)<=3).length,`场分差在 3 分以内，共 ${gs.length} 场`)}
  else{const g=gs[0];add(g.as+g.hs,'两队总得分');add(gap(g),'最终分差')}
  const seen=new Set;for(const g of gs)for(const t of [g.a,g.h]){if(seen.has(t))continue;seen.add(t);let n=0,kind=0;
    for(const x of data.done.filter(x=>x.t<=g.t&&(x.a===t||x.h===t)).reverse()){const m=Math.sign(x.a===t?x.as-x.hs:x.hs-x.as);if(!m||(kind&&m!==kind))break;kind=m;n++}
    if(n>=4)add(n,`${nm(t)}${kind>0?'连胜':'连败'}场数`)}
  return out.slice(0,6)}

if(typeof module!=='undefined')module.exports={parseCSV,etToUtc,bj,build,record,lead,facts,label,dayOf,clock,nm,stage,verb};
if(typeof document!=='undefined'){
  for(const k in MLB)TEAM['m:'+k]={n:MLB[k],c:MCOL[k]};
  const $=i=>document.getElementById(i),LOCAL=HOSTED||PUB||/^(file|chrome-extension):$/.test(location.protocol)||window.DEMO;
  let data,day,pick='',note='',turn=0,shown='',photoOf='',upAll=false,csv=[SNAP.games,SNAP.standings],board=[];
  const credit=(p,what)=>`${esc(what)}。<a href="${esc(p.page)}" target="_blank" rel="noopener">${esc(p.by)}，${esc(p.lic)}</a>`;
  const espn=g=>g.espn?`<a href="https://www.espn.com/${g.lg?'mlb':'nfl'}/game/_/gameId/${g.espn.replace('m','')}" target="_blank" rel="noopener">图：ESPN</a>`:'';
  const cls=(s,o)=>s<o?'l':s>o?'w':'';
  // 当前联盟、当前比赛日；MLB 的 mday 为空表示最近一个比赛日
  let lg='NFL',mlb=MSNAP,mday='';
  const over=()=>lg==='MLB'?mlb.filter(g=>g.hs!=null):data.done,days=()=>lg==='MLB'?[...new Set(over().map(g=>dayOf(g.t)))]:data.days,cur=()=>lg==='MLB'?mday||days().at(-1):day,isLast=()=>cur()===days().at(-1);
  const today=()=>over().filter(g=>dayOf(g.t)===cur());
  const L0=()=>{const gs=today();return gs.length?lead(data,gs):null};
  // MLB 没有周次，取当前日期往前 16 场
  const extra=g=>g.lg?'延长赛':'加时';
  const week=()=>{if(lg==='MLB')return over().filter(g=>dayOf(g.t)<=cur()).slice(-16).reverse();const l=L0();return l?data.done.filter(g=>g.type===l.type&&g.week===l.week&&dayOf(g.t)<=day).reverse():[]};
  // 正在进行的比赛用当前比分展示，但不计入战绩
  const lively=()=>isLast()?(lg==='MLB'?mlb:data.games).filter(g=>g.live):[];
  const view=g=>g&&g.live?{...g,as:g.live.as,hs:g.live.hs}:g;
  const hero=()=>view((lg==='MLB'?mlb:data.games).find(g=>g.id===pick&&(g.live||g.hs!=null))||(lively().length?lead(data,lively().map(view)):lg==='MLB'?week()[0]:L0()));

  function poster(){
    const g=hero(),keep=!!g&&g.id===photoOf&&$('photo').firstChild;photoOf=g?.id;
    if(!keep){$('photo').innerHTML='';$('photo').className='';$('gallery').innerHTML='';$('shots').hidden=true}
    for(const b of $('ticker').querySelectorAll('.gm'))b.classList.toggle('on',!!g&&b.dataset.g===g.id);
    $('match').hidden=$('talk').hidden=!g;if(!g){$('lead').innerHTML='<div class="head">新赛季即将开始</div>';return}
    const W=win(g),X=lose(g),tie=!gap(g),rec=t=>record(data,t,g.t).s;
    document.documentElement.style.setProperty('--team',col(W));
    for(const [k,t] of [['--ca',g.a],['--ch',g.h]])document.documentElement.style.setProperty(k,col(t));
    $('lead').innerHTML=`<div><span class="kick">${g.live?`直播中　${period(g.live)} ${g.live.name==='STATUS_HALFTIME'?'':esc(g.live.clock)}`:`${stage(g)}　${label(dayOf(g.t))}`}</span><div class="head">${nm(W)}${g.live?(tie?'战平':'领先'):(g.ot&&!tie?extra(g):'')+verb(g)}${nm(X)}</div><p>${nm(g.a)}客场挑战${nm(g.h)}${g.ot?`，双方打到${extra(g)}`:''}。${g.type==='REG'&&!g.live?`赛后${nm(W)} ${rec(W)}，${nm(X)} ${rec(X)}。`:''}</p><div class="act">${watchLink(g)}<a href="#/talk">打分评论</a></div><small id="cap">${keep?$('cap').innerHTML:''}</small></div>
      <div class="score"><b class="${g.as<g.hs?'lose':''}">${nm(g.a)}</b><span class="${g.as<g.hs?'lose':''}">${g.as}</span><b class="${g.hs<g.as?'lose':''}">${nm(g.h)}</b><span class="${g.hs<g.as?'lose':''}">${g.hs}</span></div>`;
    if(LOCAL&&!keep)heroPhotos(g);
    const k=g.id+note+(g.live?g.as+'-'+g.hs+period(g.live):'');if(shown!==k){shown=k;Match.show(g)}
  }
  async function heroPhotos(g){
    const me=++turn,put=(src,alt,cap,side)=>{const im=new Image;im.alt=alt;im.src=src;im.onerror=()=>{im.remove();$('cap').textContent=''};$('photo').className=side?'side':'';$('photo').replaceChildren(im);$('cap').innerHTML=cap};
    const list=await GamePhotos.get(g.espn).catch(()=>[]);if(me!==turn)return;
    if(list.length){put(list[0].src,list[0].text,`${espn(g)}${list[0].by?'，'+esc(list[0].by):''}`);
      const more=list.slice(1);$('shots').hidden=!more.length;$('gallery').dataset.n=more.length;
      $('gallery').innerHTML=more.map(p=>`<figure><img src="${esc(p.src)}" alt="${esc(p.text)}"><figcaption>${esc(p.text)}　${espn(g)}</figcaption></figure>`).join('');
      $('gallery').querySelectorAll('img').forEach(i=>i.onerror=()=>{i.closest('figure').remove();$('gallery').dataset.n=$('gallery').children.length;$('shots').hidden=!$('gallery').children.length});return}
    const q=qbOf(g),p=(await Photos.get('qb',[q]).catch(()=>({})))[q];if(p&&me===turn)put(p.src,q,credit(p,`资料图：${nm(win(g))}首发四分卫 ${q}`),true);
  }
  /* 战报列表：先用比分写一句，单场统计到了再补上球员表现 */
  function star(list){return list.map(p=>{
      if(p.s.batting||p.s.pitching){const b=p.s.batting||{},t=p.s.pitching,n=k=>+b[k]||0,q=k=>+t?.[k]||0,ip=q('fullInnings.partInnings');
        const x=t?ip*1.1+q('strikeouts')*.6-q('earnedRuns')*2:0,y=n('homeRuns')*4+n('RBIs')*2+n('hits')*1.2+n('runs')*.5;
        return x>y?{p:x,t:`${p.name} 投 ${t['fullInnings.partInnings']} 局、${q('strikeouts')} 次三振、失 ${q('runs')} 分`}:{p:y,t:`${p.name} ${n('hits')} 支安打${n('homeRuns')?`、${n('homeRuns')} 支全垒打`:''}${n('RBIs')?`、${n('RBIs')} 分打点`:''}`}}
      const a=p.s.passing,b=p.s.rushing,c=p.s.receiving,n=(o,k)=>+(o?.[k])||0;
      const o=[[n(a,'passingYards')/25+n(a,'passingTouchdowns')*4-n(a,'interceptions')*2,()=>`传球 ${a.passingYards} 码、${a.passingTouchdowns} 次达阵`],[n(b,'rushingYards')/10+n(b,'rushingTouchdowns')*6,()=>`冲球 ${b.rushingYards} 码${n(b,'rushingTouchdowns')?`、${b.rushingTouchdowns} 次达阵`:''}`],[n(c,'receivingYards')/10+n(c,'receivingTouchdowns')*6,()=>`接球 ${c.receivingYards} 码${n(c,'receivingTouchdowns')?`、${c.receivingTouchdowns} 次达阵`:''}`]].sort((x,y)=>y[0]-x[0])[0];
      return {p:o[0],t:`${p.name} ${o[0]>0?o[1]():''}`}}).filter(x=>x.p>0).sort((x,y)=>y.p-x.p)}
  const title=g=>{const W=win(g),X=lose(g),tie=!gap(g),v=g.live?(tie?'战平':'领先'):(g.ot&&!tie?extra(g):'')+verb(g);
    return `${nm(W)}${hi(g)}-${lo(g)}${v}${nm(X)}`+(g.live?`，${period(g.live)}进行中`:g.lg?'，'+g.round.replaceAll(' ',''):g.type==='REG'?`，战绩来到${record(data,W,g.t).s}`:'，'+stage(g))};
  // 标题下的四行：有单场统计时写球员表现，没有时写开赛时间和战绩
  function lines(g,b){
    const W=win(g),X=lose(g),k=W===g.a?'away':'home',o=k==='away'?'home':'away';
    if(b){const me=star(b.players[k]),op=star(b.players[o]),out=[me[0]&&`${nm(W)}：${me[0].t}`,me[1]&&`${nm(W)}：${me[1].t}`,op[0]&&`${nm(X)}：${op[0].t}`];
      if(b.rhe)out.push(`安打 ${nm(g.a)} ${b.rhe.away[0]} 支、${nm(g.h)} ${b.rhe.home[0]} 支，失误 ${b.rhe.away[1]} 比 ${b.rhe.home[1]}`);
      else if(b.line.away?.length)out.push(`各节得分：${nm(g.a)} ${b.line.away.join('-')}，${nm(g.h)} ${b.line.home.join('-')}`);
      return out.filter(Boolean)}
    return [`${label(dayOf(g.t))} ${clock(g.t)}，${nm(g.a)}客场对阵${nm(g.h)}`,g.type==='REG'&&!g.live?`赛后${nm(X)}战绩为 ${record(data,X,g.t).s}`:'',g.aq&&g.hq?`首发四分卫：${g.aq} 对 ${g.hq}`:'',`两队合计 ${g.as+g.hs} 分，分差 ${gap(g)} 分`].filter(Boolean)}
  const cnt=id=>{const n=Match.count(id);return n?n+' 条评论':''};
  const row=(g,t)=>`<button type="button" class="hl" data-id="${esc(g.id)}" tabindex="-1">${esc(t)}</button>`;
  const grp=g=>`<div class="grp" data-story="${esc(g.id)}"><h3><button type="button" class="hl" data-id="${esc(g.id)}">${g.live?'<em>直播中</em>':''}${esc(title(g))}</button><small data-cnt="${esc(g.id)}">${cnt(g.id)}</small></h3><div>${lines(g).map(t=>row(g,t)).join('')}</div></div>`;
  // 头条顺序：直播中的在前，然后是本轮按看点排序，场次不够时用更早的比赛补足
  const pool=()=>{const wk=week(),live=lively().map(view),has=new Set(wk.map(g=>g.id)),r=lg==='MLB'?wk:[...wk].sort((x,y)=>(dayOf(y.t)===cur())-(dayOf(x.t)===cur())||rank(data,y)-rank(data,x));
    return [...live,...r,...over().filter(g=>!has.has(g.id)&&dayOf(g.t)<=cur()).reverse()].slice(0,7)};
  let at=0;
  function slideTo(n){const s=[...$('slide-in').children];if(!s.length)return;at=(n+s.length)%s.length;s.forEach((e,i)=>{e.classList.toggle('on',i===at);e.tabIndex=i===at?0:-1;e.setAttribute('aria-hidden',i!==at)});[...$('dots').children].forEach((e,i)=>i===at?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'))}
  function feed(){
    const l=pool(),top=l.slice(0,4),wk=week();
    $('slide-in').innerHTML=top.map(g=>`<button type="button" class="im" data-id="${esc(g.id)}" style="background:${col(win(g))}" data-game="${g.espn}" data-qb="${esc(qbOf(g))}"><i>${nm(win(g))}</i><span>${esc(title(g))}</span></button>`).join('');
    $('dots').innerHTML=top.map((g,i)=>`<button type="button" aria-label="第 ${i+1} 张"></button>`).join('');slideTo(Math.min(at,top.length-1));
    $('feed-l').innerHTML=l.slice(0,3).map(grp).join('');
    const f=wk.length?facts(lg==='MLB'?{done:over()}:data,wk).slice(0,4):[];
    $('feed-r').innerHTML=l.slice(3).map(grp).join('')+(f.length?`<div class="grp"><h3><a class="hl" href="#/results">${lg==='MLB'?'近期看点':'本周看点'}</a></h3><div>${f.map(x=>`<a class="hl" href="#/results" tabindex="-1">${x.t[0]==='场'?x.n+' '+x.t:x.t+'：'+x.n}</a>`).join('')}</div></div>`:'');
    if(LOCAL)for(const g of l)GamePhotos.box(g.espn).then(b=>{const e=b&&$('news').querySelector(`[data-story="${CSS.escape(g.id)}"]>div`);if(e)e.innerHTML=lines(g,b).map(t=>row(g,t)).join('')},()=>{})}
  /* 本周最佳和赛季球员榜：各三项，每项前三名 */
  const BEST={NFL:[['传球码数','PASSING','passing','passingYards'],['冲球码数','RUSHING','rushing','rushingYards'],['接球码数','RECEIVING','receiving','receivingYards']],MLB:[['单场安打','HITS','batting','hits'],['单场打点','RBI','batting','RBIs'],['单场三振','STRIKEOUTS','pitching','strikeouts']]};
  const SEASON={NFL:[['传球码数','PASSING','passingYards'],['冲球码数','RUSHING','rushingYards'],['接球码数','RECEIVING','receivingYards']],MLB:[['全垒打','HOMERUNS','homeRuns'],['打击率','AVERAGE','avg'],['三振','STRIKEOUTS','strikeouts']]};
  const tops=(name,en,l,wait)=>`<div><h3 data-en="${en}">${name}</h3>${l.length?l.map((p,i)=>`<${p.id?`button type="button" data-id="${esc(p.id)}"`:'div'} class="ps"><sup>${i+1}</sup><span class="hs">${LOCAL&&/^https:/.test(p.pic)?`<img alt="" src="${esc(p.pic)}" loading="lazy">`:''}</span><span class="pn"><b>${esc(p.n)}</b><small>${p.t}</small></span><strong>${p.v}</strong></${p.id?'button':'div'}>`).join(''):`<p class="tip">${wait}</p>`}</div>`;
  let bestTurn=0;
  async function best(){
    const me=++bestTurn,k=lg,wk=[...lively(),...week()],put=(all,wait)=>{$('best').innerHTML=BEST[k].map(([n,en,c,f])=>tops(n,en,all.filter(p=>+p.s[c]?.[f]>0).sort((x,y)=>y.s[c][f]-x.s[c][f]).slice(0,3).map(p=>({id:p.g,n:p.name,t:p.team,v:p.s[c][f],pic:p.pic})),wait)).join('')};
    $('best-h').textContent=k==='MLB'?'近期最佳':'本周最佳';
    if(!$('best').children.length||$('best').dataset.k!==k){$('best').dataset.k=k;put([],LOCAL?'正在读取球员数据…':'网页预览版读不到球员数据。')}
    if(!LOCAL)return;
    const r=await Promise.all(wk.map(g=>GamePhotos.box(g.espn).then(b=>b?[...b.players.away.map(p=>({...p,g:g.id,team:nm(g.a)})),...b.players.home.map(p=>({...p,g:g.id,team:nm(g.h)}))]:[],()=>[])));
    if(me===bestTurn)put(r.flat(),'没能读取球员数据，请检查网络后点“刷新”。')}
  function stars(){const wait=!LOCAL?'网页预览版读不到球员榜。':Rank.busy(lg)?'正在读取球员榜…':'没能读取球员榜，请检查网络后点“刷新”。';
    $('stars').innerHTML=SEASON[lg].map(([n,en,k])=>tops(n,en,Rank.top(lg,k).slice(0,3).map(r=>({n:r.n,t:lg==='MLB'?MLB[r.t]||esc(r.t):nm(abbr(r.t)),v:Rank.fmt(k,r.v),pic:r.p})),wait)).join('')}
  /* 球队专区：默认战绩最好的四队，可以换成任意球队 */
  const zones={NFL:[],MLB:[]};
  function order(){const w={};for(const g of over()){if(!g.lg&&g.type!=='REG')continue;for(const t of [g.a,g.h])w[t]??=0;if(gap(g)){w[win(g)]++;if(!g.lg)w[lose(g)]--}}return Object.keys(w).sort((x,y)=>w[y]-w[x])}
  function zone(){
    const all=order(),z=[...zones[lg],...all.filter(t=>!zones[lg].includes(t))].slice(0,4);
    $('zone-all').innerHTML='<option value="">选择其他球队</option>'+all.filter(t=>!z.includes(t)).map(t=>`<option value="${esc(t)}">${nm(t)}</option>`).join('');
    $('zone-more').innerHTML=all.filter(t=>!z.includes(t)).slice(0,5).map(t=>`<button type="button" data-team="${esc(t)}">${nm(t)}专区</button>`).join('');
    $('zone').innerHTML=z.map(t=>`<div><h3>${logo('nfl',t,LOCAL)}${nm(t)}专区</h3>${over().filter(g=>g.a===t||g.h===t).slice(-4).reverse().map(g=>{const me=g.a===t,s=me?g.as:g.hs,o=me?g.hs:g.as,x=nm(me?g.h:g.a),d=s-o;
      return `<button type="button" data-id="${esc(g.id)}"><span>${me?'客场':'主场'} ${s}-${o} ${!d?'战平':d>0?(g.ot?extra(g):'')+verb(g):gap(g)<=(g.lg?1:3)?'惜败于':'不敌'}${x}</span><small>${stage(g)}　${label(dayOf(g.t))}　<i data-cnt="${esc(g.id)}">${cnt(g.id)}</i></small></button>`}).join('')}</div>`).join('')}
  let round=0;
  async function cardPhotos(){
    const me=++round,add=(e,src)=>{const im=new Image;im.alt='';im.src=src;im.onerror=()=>im.remove();e.append(im)};
    const queue=[...document.querySelectorAll('[data-game]')],miss=[];
    await Promise.all([0,1,2].map(async()=>{let e;while((e=queue.shift())&&me===round){const p=await GamePhotos.get(e.dataset.game).catch(()=>[]);if(me!==round)return;if(p.length){add(e,p[0].src);e.dataset.by='图：ESPN'}else miss.push(e)}}));
    if(me!==round||!miss.length)return;
    const qb=await Photos.get('qb',miss.map(e=>e.dataset.qb).filter(Boolean)).catch(()=>({}));if(me!==round)return;
    const used={};for(const e of miss){const p=qb[e.dataset.qb];if(p){add(e,p.src.replace('/960px-','/500px-'));used[e.dataset.qb]=p}}
    const n=Object.keys(used).length;if(n)$('credits').innerHTML=`<details><summary>资料图来源（${n} 张）</summary><ul>${Object.entries(used).map(([k,p])=>`<li>${credit(p,k)}</li>`).join('')}</ul></details>`;
  }
  // 热门比赛：最近一周的赛果接未来一周的赛程，按时间排开，打开时停在最新一场
  const near=()=>(lg==='MLB'?mlb:data.games).filter(g=>g.hs==null&&!g.live&&!g.off&&g.t>Date.now()-6*36e5&&g.t<Date.now()+8*864e5);
  function strip(home){
    const box=$('ticker'),pos=box.scrollLeft,latest=isLast(),list=[...week().reverse(),...(latest?[...lively(),...near()]:[])];
    const md=t=>bj(t).slice(5,10),row=(t,s,o)=>`<span class="tr2 ${s==null?'':cls(s,o)}">${logo('nfl',t,LOCAL)}<b>${nm(t)}</b><strong>${s??''}</strong></span>`;
    box.innerHTML=list.map(g=>{const v=view(g),s=v.hs!=null;
      const st=g.live?`<em class="now">${period(g.live)} ${g.live.name==='STATUS_HALFTIME'?'':esc(g.live.clock)}</em>`:`<em>${s?(g.ot?extra(g)+'结束':'已结束'):`${md(g.t)} ${g.tbd?'待定':clock(g.t)}`}</em>`;
      const body=`<span class="r1"><span>${g.lg?'':'NFL'}${stage(g).replaceAll(' ','')}</span>${st}</span>${row(g.a,v.as,v.hs)}${row(g.h,v.hs,v.as)}`;
      return `<div class="gm ${g.live?'live':s?'':'pre'}" data-g="${esc(g.id)}">${s?`<button type="button" data-id="${esc(g.id)}">${body}</button>`:`<a class="bd" href="${watch(g).url}" target="_blank" rel="noopener noreferrer">${body}</a>`}${watchLink(g)}</div>`}).join('');
    const h=hero(),e=home&&h&&[...box.children].find(x=>x.dataset.g===h.id);
    box.scrollLeft=home?(e?e.offsetLeft-box.offsetLeft:0):pos;arrows()}
  const arrows=()=>{const b=$('ticker');$('hl').disabled=b.scrollLeft<4;$('hr').disabled=b.scrollLeft+b.clientWidth>b.scrollWidth-4};
  function coming(){
    const all=(lg==='MLB'?mlb:data.games).filter(g=>g.hs==null&&!g.live&&!g.off&&g.t>Date.now()-6*36e5).slice(0,32),up=upAll?all:all.slice(0,16),nx={};
    const two=(g,v)=>`<span class="tr2 ${v.hs==null?'':cls(v.as,v.hs)}">${logo('nfl',g.a,LOCAL)}<b>${nm(g.a)}</b><strong>${v.as??'-'}</strong></span><span class="tr2 ${v.hs==null?'':cls(v.hs,v.as)}">${logo('nfl',g.h,LOCAL)}<b>${nm(g.h)}</b><strong>${v.hs??'-'}</strong></span>`;
    const l=[...lively(),...today()];$('hot-n').textContent=`共${l.length}场比赛`;
    $('games').innerHTML=l.map(g=>`<div class="sg"><button type="button" data-id="${esc(g.id)}" data-to="games">${two(g,view(g))}</button><span class="sr">${g.live?`<em class="now">${period(g.live)} ${g.live.name==='STATUS_HALFTIME'?'':esc(g.live.clock)}</em>`:g.ot?`<em>${extra(g)}</em>`:''}${watchLink(g)}</span></div>`).join('');
    $('soon').innerHTML=all.slice(0,Math.max(5,14-l.length)).map(g=>`<div class="sg"><button type="button" data-id="${esc(g.id)}" data-to="games">${two(g,g)}</button><span class="sr"><em>${bj(g.t).slice(5,10)} ${g.tbd?'待定':clock(g.t)}</em>${watchLink(g)}</span></div>`).join('')||over().filter(g=>dayOf(g.t)<cur()).slice(-Math.max(5,12-l.length)).reverse().map(g=>`<div class="sg"><button type="button" data-id="${esc(g.id)}" data-to="games">${two(g,g)}</button><span class="sr"><em>${bj(g.t).slice(5,10)}</em>${watchLink(g)}</span></div>`).join('');$('soon-h').textContent=all.length?'近期比赛':'近期赛果';
    for(const g of up)(nx[g.tbd?`${stage(g)}，时间待定`:label(dayOf(g.t))]??=[]).push(g);
    $('upcoming').innerHTML=Object.entries(nx).map(([d,l])=>`<p class="d">${d}</p>${l.map(g=>`<div class="nx"><time>${g.tbd?'待定':clock(g.t)}</time><span class="tm">${nm(g.a)}${logo('nfl',g.a,LOCAL)}</span><em>对</em><span class="tm">${logo('nfl',g.h,LOCAL)}${nm(g.h)}</span>${watchLink(g)}</div>`).join('')}`).join('')||'<p>暂无已公布的赛程。</p>';
    $('up-more').hidden=all.length<=16;$('up-more').textContent=upAll?'收起':`展开后面 ${all.length-16} 场`}
  function render(){
    const wk=week(),ds=days(),i=ds.indexOf(cur());
    $('prev').disabled=i<=0;$('next').disabled=i<0||i>=ds.length-1;$('status').textContent=note;$('credits').innerHTML='';
    $('day').innerHTML=[...ds].reverse().map(d=>`<option value="${d}"${d===cur()?' selected':''}>${label(d)}</option>`).join('');
    strip(true);
    const line=(t,s,o)=>`<span class="ln ${cls(s,o)}"><i style="background:${col(t)}"></i>${nm(t)}<strong>${s}</strong></span>`;
    const card=g=>`<button class="card" data-id="${esc(g.id)}"><span class="im" style="background:${col(win(g))}" data-game="${g.espn}" data-qb="${esc(qbOf(g))}">${nm(win(g))}</span>${line(g.a,g.as,g.hs)}${line(g.h,g.hs,g.as)}<small>${label(dayOf(g.t))}，${nm(g.h)}主场${g.ot?'，'+extra(g):''}。<u>数据和评论</u></small></button>`;
    $('cards').innerHTML=wk.map(card).join('');
    feed();
    coming();best();stars();zone();Rank.base(data.stand);
    const left=Math.ceil((etToUtc('2027-03-24','20:00')-Date.now())/864e5);
    $('mlb').innerHTML=`<div class="cd">${left>0?`<b>${left}</b><div><h3>天后 MLB 原定揭幕</h3><p>联盟自 12 月 2 日起停摆，截至 12 月 17 日谈判预计 1 月恢复，开赛日（美国时间 3 月 24 日）可能推迟。</p></div>`:'<p>MLB 新赛季赛程以联盟公布为准。</p>'}</div>`;
    poster();if(LOCAL)cardPhotos();Center.draw();
  }
  function show(d){if(lg==='MLB')mday=d===days().at(-1)?'':d;else day=d;pick='';at=0;render()}
  function use(msg){const next=build(...csv,board),latest=!data||day===data.days.at(-1);data=next;if(latest||!data.days.includes(day)){day=data.days.at(-1);if(!latest)pick=''}note=msg;render()}
  // 需要向 ESPN 补查的轮次：已开赛却没有比分的，加上接下来的一轮
  function weeks(){const q=new Set,WK={WC:1,DIV:2,CON:3,SB:5},add=g=>q.add(`?seasontype=${g.type==='REG'?2:3}&week=${g.type==='REG'?g.week:WK[g.type]}`);
    data.games.filter(g=>g.hs==null&&g.t<Date.now()).slice(-64).forEach(add);const n=data.games.find(g=>g.hs==null&&g.t>=Date.now());if(n)add(n);return [...q].slice(-6)}
  async function boards(){const r=await Promise.allSettled([getBoard(),...weeks().map(getBoard)]);const ok=r.filter(x=>x.value).flatMap(x=>x.value);if(!ok.length)throw Error('比分板没有数据');
    const m=new Map(board.map(b=>[b.espn,b]));for(const b of ok)m.set(b.espn,b);board=[...m.values()]}
  async function refresh(){
    $('reload').disabled=true;$('status').textContent='正在获取最新比分…';Rank.load();loadMLB().then(l=>{mlb=l;if(lg==='MLB')render()},()=>{});
    const get=async f=>{const r=await fetch(SRC+f,{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(r.status);return r.text()};
    // 两个来源谁先到就先显示谁，GitHub 连不上也不影响实时比分
    let live=false,hist=false;const say=()=>`数据已更新，获取时间 ${clock(Date.now())}（北京时间）。${live?'比赛进行时每分钟自动刷新。':'实时比分暂时连不上，赛果可能晚几小时。'}`;
    await Promise.allSettled([boards().then(()=>{live=true;use(say())}),Promise.all([get('games.csv'),get('standings.csv')]).then(x=>{build(...x);const same=x[0]===csv[0]&&x[1]===csv[1];csv=x;hist=true;if(!same||!live)use(say())})]);
    if(!live&&!hist)use(`没能获取最新数据，当前显示 ${SNAP.at} 的数据。`);
    $('reload').disabled=false;plan()}
  // 自动刷新：有比赛时每分钟一次，平时每 10 分钟一次；页面不在前台时暂停
  let timer=0;
  function plan(){clearTimeout(timer);const hot=[...data.games,...mlb].some(g=>g.live||(g.hs==null&&!g.off&&Math.abs(g.t-Date.now())<9e5));timer=setTimeout(tick,hot?6e4:6e5)}
  async function tick(){
    if(document.hidden)return;const old=data.done.length;
    if(mlb.some(g=>g.live||(g.hs==null&&Math.abs(g.t-Date.now())<9e5)))await loadMLB().then(l=>{mlb=l;if(lg==='MLB')render()},()=>{});
    try{await boards();const next=build(...csv,board);if(lg==='MLB')data=next;else if(next.done.length!==old)use(note);else{data=next;strip();coming();if(lively().length){feed();cardPhotos()}if(hero()?.live)poster();Center.draw()}
      $('status').textContent=`比分更新于 ${clock(Date.now())}（北京时间）。`}catch{}
    plan()}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&LOCAL&&!$('reload').disabled)tick()});
  const go=n=>show(days()[days().indexOf(cur())+n]||cur());
  $('prev').onclick=()=>go(-1);$('next').onclick=()=>go(1);$('day').onchange=e=>show(e.target.value);$('reload').onclick=refresh;
  // 栏目切换：地址栏的 # 决定显示哪一栏
  const VIEW={home:'home',match:'match',talk:'match',shots:'match',schedule:'schedule',results:'schedule',seeds:'rank',mlb:'mlb',games:'games',stats:'stats'};
  function route(){
    const k=location.hash.slice(2),v=VIEW[k]||'home';
    const want=v==='mlb'?'MLB':v==='home'?'NFL':lg;if(want!==lg){lg=want;pick='';at=0;upAll=false;render()}document.body.dataset.view=v;document.body.classList.toggle('dp',v!=='home'&&v!=='mlb');
    document.querySelectorAll('[data-v]').forEach(e=>e.classList.toggle('off',!e.dataset.v.split(' ').includes(v)));
    const mark=(e,on)=>on?e.setAttribute('aria-current','page'):e.removeAttribute('aria-current'),two=['talk','results'];
    $('sub-home').hash=lg==='MLB'?'#/mlb':'#/home';document.querySelectorAll('[data-lg][href]').forEach(a=>mark(a,a.dataset.lg===lg));
    document.querySelectorAll('#sub a,.tabs a').forEach(a=>{const h=a.hash.slice(2);mark(a,two.includes(h)||two.includes(k)?h===k:VIEW[h]===(v==='stats'?'games':v))});
    Rank.mode(lg,true);if(v!=='home'&&v!=='mlb')strip(true);Center.draw(v);
    if(k==='talk'||k==='results')$(k).scrollIntoView();else scrollTo(0,0);if(v==='games')Center.reveal();dodge();if((v==='home'||v==='mlb')&&data)refreshCounts()}
  // 屏幕较窄时，右下角按钮会挡住首页右侧的比赛列表，列表划过去之后再显示
  const dodge=()=>{const s=$('side'),r=s.getBoundingClientRect();$('float').classList.toggle('off',s.offsetHeight>0&&innerWidth<1400&&innerWidth>960&&r.bottom>innerHeight-190)};
  addEventListener('scroll',dodge,{passive:true});addEventListener('resize',dodge);
  const refreshCounts=()=>document.querySelectorAll('[data-cnt]').forEach(e=>{e.textContent=cnt(e.dataset.cnt)});
  addEventListener('hashchange',route);
  const choose=e=>{const b=e.target.closest('[data-id]');if(!b)return;if(b.dataset.to==='games')Center.find(b.dataset.id);else{pick=b.dataset.id;poster()}const to='#/'+(b.dataset.to||'match');location.hash===to?route():location.hash=to};for(const i of ['news','side','best','games-v','stats-v'])$(i).onclick=choose;
  const team=t=>{if(!t)return;zones[lg]=[t,...zones[lg].filter(x=>x!==t)].slice(0,4);zone()};
  $('zone-box').onclick=e=>{const b=e.target.closest('[data-team]');b?team(b.dataset.team):choose(e)};$('zone-all').onchange=e=>team(e.target.value);
  // 焦点图每 5 秒换一张，鼠标或键盘停在上面、页面不在前台时暂停
  $('sl').onclick=e=>{e.stopPropagation();slideTo(at-1)};$('sr').onclick=e=>{e.stopPropagation();slideTo(at+1)};$('dots').onclick=e=>{e.stopPropagation();const i=[...$('dots').children].indexOf(e.target);if(i>=0)slideTo(i)};
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)setInterval(()=>{if(!document.hidden&&!$('slides').matches(':hover,:focus-within'))slideTo(at+1)},5000);
  $('up').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  $('ticker').onclick=choose;$('cards').onclick=choose;$('ticker').onscroll=arrows;addEventListener('resize',arrows);
  const slide=n=>$('ticker').scrollBy({left:n*$('ticker').clientWidth*.85,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
  $('hl').onclick=()=>slide(-1);$('hr').onclick=()=>slide(1);$('up-more').onclick=()=>{upAll=!upAll;coming()};
  // 队标加载失败时留空，不显示破图
  document.addEventListener('error',e=>{if(e.target.closest?.('.logo,.hs'))e.target.remove()},true);Rank.init();Rank.watch(()=>{if(data)stars()});
  Center.init({on:LOCAL,lg:()=>lg,games:()=>lg==='MLB'?mlb:data.games,view,hero,star,extra,record:(t,at)=>record(data,t,at).s,setLg:k=>{if(k===lg)return;lg=k;pick='';at=0;upAll=false;render();route()}});
  Match.online=LOCAL;Match.init();
  use('');route();
  // 在 claude.ai 上预览时外部请求会被拦截，直接显示快照
  if(LOCAL)refresh();
  else{$('reload').hidden=true;note=`网页预览版，显示 ${SNAP.at} 的数据。电脑版打开时会自动更新并配上照片。`;$('status').textContent=note}
}
