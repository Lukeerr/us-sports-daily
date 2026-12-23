// 数据栏目：战绩排行、数据排名、比赛赛程、球队、球员和搜索。数据打开时从 ESPN 公开接口读取，不保存。
const CITY={
  NFL:Object.fromEntries('BUF 布法罗 Buffalo Bills,MIA 迈阿密 Miami Dolphins,NE 新英格兰 New England Patriots,NYJ 纽约 New York Jets,BAL 巴尔的摩 Baltimore Ravens,CIN 辛辛那提 Cincinnati Bengals,CLE 克利夫兰 Cleveland Browns,PIT 匹兹堡 Pittsburgh Steelers,HOU 休斯敦 Houston Texans,IND 印第安纳波利斯 Indianapolis Colts,JAX 杰克逊维尔 Jacksonville Jaguars,TEN 田纳西 Tennessee Titans,DEN 丹佛 Denver Broncos,KC 堪萨斯城 Kansas City Chiefs,LV 拉斯维加斯 Las Vegas Raiders,LAC 洛杉矶 Los Angeles Chargers,DAL 达拉斯 Dallas Cowboys,NYG 纽约 New York Giants,PHI 费城 Philadelphia Eagles,WAS 华盛顿 Washington Commanders,CHI 芝加哥 Chicago Bears,DET 底特律 Detroit Lions,GB 绿湾 Green Bay Packers,MIN 明尼苏达 Minnesota Vikings,ATL 亚特兰大 Atlanta Falcons,CAR 卡罗来纳 Carolina Panthers,NO 新奥尔良 New Orleans Saints,TB 坦帕湾 Tampa Bay Buccaneers,ARI 亚利桑那 Arizona Cardinals,LA 洛杉矶 Los Angeles Rams,SF 旧金山 San Francisco 49ers,SEA 西雅图 Seattle Seahawks'.split(',').map(s=>{const [k,c,...e]=s.split(' ');return [k,[c,e.join(' ')]]})),
  MLB:Object.fromEntries('BAL 巴尔的摩 Baltimore Orioles,BOS 波士顿 Boston Red Sox,NYY 纽约 New York Yankees,TB 坦帕湾 Tampa Bay Rays,TOR 多伦多 Toronto Blue Jays,CHW 芝加哥 Chicago White Sox,CLE 克利夫兰 Cleveland Guardians,DET 底特律 Detroit Tigers,KC 堪萨斯城 Kansas City Royals,MIN 明尼苏达 Minnesota Twins,ATH - Athletics,HOU 休斯敦 Houston Astros,LAA 洛杉矶 Los Angeles Angels,SEA 西雅图 Seattle Mariners,TEX 得州 Texas Rangers,ATL 亚特兰大 Atlanta Braves,MIA 迈阿密 Miami Marlins,NYM 纽约 New York Mets,PHI 费城 Philadelphia Phillies,WSH 华盛顿 Washington Nationals,CHC 芝加哥 Chicago Cubs,CIN 辛辛那提 Cincinnati Reds,MIL 密尔沃基 Milwaukee Brewers,PIT 匹兹堡 Pittsburgh Pirates,STL 圣路易斯 St. Louis Cardinals,ARI 亚利桑那 Arizona Diamondbacks,COL 科罗拉多 Colorado Rockies,LAD 洛杉矶 Los Angeles Dodgers,SD 圣迭戈 San Diego Padres,SF 旧金山 San Francisco Giants'.split(',').map(s=>{const [k,c,...e]=s.split(' ');return [k,[c==='-'?'':c,e.join(' ')]]}))};
const DIVS={
  NFL:[['美联','AFC',[['东区','BUF MIA NE NYJ'],['北区','BAL CIN CLE PIT'],['南区','HOU IND JAX TEN'],['西区','DEN KC LV LAC']]],['国联','NFC',[['东区','DAL NYG PHI WAS'],['北区','CHI DET GB MIN'],['南区','ATL CAR NO TB'],['西区','ARI LA SF SEA']]]],
  MLB:[['美联','AL',[['东区','BAL BOS NYY TB TOR'],['中区','CHW CLE DET KC MIN'],['西区','ATH HOU LAA SEA TEX']]],['国联','NL',[['东区','ATL MIA NYM PHI WSH'],['中区','CHC CIN MIL PIT STL'],['西区','ARI COL LAD SD SF']]]]};
for(const l of Object.values(DIVS))for(const c of l)for(const d of c[2])d[1]=d[1].split(' ');

const Data=(()=>{
  const $=i=>document.getElementById(i),N=v=>parseFloat(String(v??'').replace(/,/g,''))||0,DAY=864e5;
  const WEB='https://site.web.api.espn.com/apis/common/v3/',SITE='https://site.api.espn.com/apis/',PATH={NFL:'football/nfl',MLB:'baseball/mlb'};
  let x=null,turn=0,cache=new Map,by='conf',who='player',cat=0,sort='',asc=false,page=1,week='',shown='',yr=0;
  const L=()=>x.lg(),M=()=>L()==='MLB';
  // 同一地址 5 分钟内不重复读取
  function get(u){const c=cache.get(u);if(c&&Date.now()-c.at<3e5)return c.p;
    const p=fetch(u,{signal:AbortSignal.timeout(20000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()});cache.set(u,{at:Date.now(),p});p.catch(()=>cache.delete(u));return p}
  const web=(p,k=L())=>get(WEB+'sports/'+PATH[k]+'/'+p),site=(p,k=L())=>get(SITE+'site/v2/sports/'+PATH[k]+'/'+p);
  // 球队代码：code 是 ESPN 缩写转成的本页代码；full 带 m: 前缀，与 TEAM 表一致
  const full=(c,k=L())=>k==='MLB'?'m:'+c:c,bare=t=>t.replace('m:',''),lgOf=t=>t.startsWith('m:')?'MLB':'NFL',code=(a,k=L())=>k==='NFL'?abbr(a):a;
  const city=t=>CITY[lgOf(t)][bare(t)]||['',''],long=t=>city(t)[0]+nm(t),api=t=>lgOf(t)==='NFL'?(UNFIX[t]||t).toLowerCase():bare(t).toLowerCase();
  const url=(p,t)=>`#/${p}/${t.replace(':','-')}`,mark=t=>logo('nfl',t,x.on);
  const link=(t,p='team',f=nm)=>TEAM[t]?`<a class="tm" href="${url(p,t)}">${mark(t)}${f(t)}</a>`:esc(t);
  const man=(id,n,k=L())=>`<a href="#/player/${k.toLowerCase()}/${esc(id)}">${esc(n)}</a>`;
  const face=(u,c='')=>`<span class="hs ${c}">${x.on&&!PUB&&/^https:/.test(u||'')?`<img alt="" src="${esc(u)}" loading="lazy">`:''}</span>`;
  const divOf=t=>{for(const [c,,ds] of DIVS[lgOf(t)])for(const [d,ts] of ds)if(ts.includes(bare(t)))return c+d;return ''};
  const box=()=>$('data-v'),none=t=>`<p class="none">${t}</p>`,WAIT='正在读取数据…',FAIL='没能读取数据，请检查网络后点右上角“刷新”。',OFF='网页预览版读不到这部分数据，请打开电脑版。';
  const seg=(l,on,attr)=>`<div class="d-seg">${l.map(([k,n])=>`<button type="button" data-${attr}="${k}" aria-pressed="${String(k)===String(on)}">${n}</button>`).join('')}</div>`;
  // 左侧按分区列出球队
  const aside=(p,on)=>`<aside class="d-teams">${DIVS[L()].flatMap(([c,,ds])=>ds.map(([d,ts])=>`<h2>${c}${d}</h2>${ts.map(t=>full(t)).map(t=>`<a href="${url(p,t)}"${t===on?' aria-current="true"':''}>${mark(t)}<span>${long(t)}</span></a>`).join('')}`)).join('')}</aside>`;
  // 先画占位，再填入读到的数据；期间切走了就不再写入
  async function fill(el,job){const me=++turn;if(!x.on){el.innerHTML=none(OFF);return}
    if(!el.innerHTML.trim())el.innerHTML=none(WAIT);
    let h;try{h=await job()}catch(e){console.warn(e);h=none(FAIL)}
    if(me===turn&&el.isConnected){el.innerHTML=h;return true}}

  /* 战绩 */
  async function table(k=L()){
    const d=await get(`${SITE}v2/sports/${PATH[k]}/standings?level=3`),out={};
    for(const c of d.children||[])for(const v of c.children||[])for(const e of v.standings?.entries||[]){
      const s=Object.fromEntries(e.stats.map(q=>[q.name,q.displayValue])),t=full(code(e.team.abbreviation,k),k);
      out[t]={t,w:N(s.wins),l:N(s.losses),d:N(s.ties),p:N(s.winPercent),gb:s.gamesBehind,home:s.Home,road:s.Road,div:s['vs. Div.']||s.Intradivision,conf:s['vs. Conf.']||s.Intraleague,ten:s['Last Ten Games'],f:s.pointsFor,a:s.pointsAgainst,n:s.pointDifferential,k:s.streak||'',seed:N(s.playoffSeed)||99}}
    if(!Object.keys(out).length)throw Error('没有战绩');return out}
  const streak=s=>{const m=/^([WLT])(\d+)$/.exec(s);return m?m[2]+{W:'连胜',L:'连负',T:'连平'}[m[1]]:esc(s||'-')},wl=r=>`${r.w}胜${r.l}负${r.d?r.d+'平':''}`;
  const COLS=()=>[['胜',r=>r.w],['负',r=>r.l],...(M()?[]:[['平',r=>r.d]]),['胜率',r=>(r.p*100).toFixed(1)+'%'],...(M()?[['分区胜差',r=>r.gb]]:[]),['主场',r=>r.home],['客场',r=>r.road],['分区',r=>r.div],['同联盟',r=>r.conf],...(M()?[['近10场',r=>r.ten]]:[]),['得分',r=>r.f],['失分',r=>r.a],['净胜',r=>r.n],['连胜/负',r=>streak(r.k)]];
  const order=(l,div)=>l.sort((a,b)=>M()||div?b.p-a.p||a.seed-b.seed:a.seed-b.seed||b.p-a.p);
  const RULE={NFL:['每个联会前 7 名进季后赛：4 个分区冠军排第 1 到第 4 位，其余战绩最好的 3 队拿外卡，排第 5 到第 7 位。','第 1 名首轮轮空，并一直拥有主场优势，直到超级碗。','同分区两队战绩相同，依次比较：相互交手、分区内战绩、共同对手战绩、联会内战绩。','争外卡的两队战绩相同，先比相互交手，再比联会内战绩和共同对手战绩。'],
    MLB:['每个联盟 6 队进季后赛：3 个分区冠军排第 1 到第 3 位，另外战绩最好的 3 队拿外卡，排第 4 到第 6 位。','前 2 名首轮轮空，直接进入分区赛。','战绩相同时不加赛，先比两队相互交手，再比分区内战绩。','“分区胜差”是落后本分区第一名的场数，短横线表示分区第一。']};
  function standings(){
    box().innerHTML=`${seg([['conf','按美联/国联'],['div','按分区']],by,'by')}<a class="d-more" href="#/games">比赛中心 ›</a><div class="d-r"><div id="d-in"></div><aside class="box d-rule"><h2>${L()} 战绩排行规则</h2><ol>${RULE[L()].map(t=>`<li>${t}</li>`).join('')}</ol></aside></div>`;
    fill($('d-in'),async()=>{const T=await table(),C=COLS(),cut=M()?6:7;
      const one=(name,l,div)=>`<h2 class="d-h">${name}</h2><div class="gw"><table class="d-t st"><thead><tr><th scope="col">排名</th><th scope="col">球队</th>${C.map(c=>`<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${order(l,div).map((r,i)=>`<tr><td><i class="d-n${r.seed<=cut?' in':''}">${i+1}</i></td><th scope="row">${link(r.t)}</th>${C.map(c=>`<td>${c[1](r)??'-'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      const pick=ts=>ts.map(t=>T[full(t)]).filter(Boolean);
      return DIVS[L()].map(([c,,ds])=>by==='conf'?one(c,pick(ds.flatMap(d=>d[1]))):ds.map(([d,ts])=>one(c+d,pick(ts),true)).join('')).join('')+`<p class="tip">蓝色名次为目前排在季后赛席位内的球队。${M()?'按胜率排列。':by==='conf'?'按季后赛排位排列。':''}</p>`})}

  /* 数据排名：[名称, 分类, 排序项, 各列]；带 ! 的列越低越好 */
  const P={NFL:[['传球','passing','passingYards','passingYards 码数,passingTouchdowns 达阵,!interceptions 抄截,completions 成功,passingAttempts 传球,completionPct 成功率,yardsPerPassAttempt 平均码,longPassing 最远,!sacks 被擒杀,QBRating 评分'],
      ['冲球','rushing','rushingYards','rushingYards 码数,rushingTouchdowns 达阵,rushingAttempts 次数,yardsPerRushAttempt 平均码,rushingYardsPerGame 场均码,longRushing 最远,rushingFirstDowns 首攻,!rushingFumbles 掉球'],
      ['接球','receiving','receivingYards','receivingYards 码数,receivingTouchdowns 达阵,receptions 接球,receivingTargets 目标,yardsPerReception 平均码,receivingYardsPerGame 场均码,longReception 最远,receivingYardsAfterCatch 接后码,receivingFirstDowns 首攻'],
      ['达阵','scoring','totalTouchdowns','totalTouchdowns 总达阵,rushingTouchdowns 冲球达阵,receivingTouchdowns 接球达阵,returnTouchdowns 回攻达阵,totalPoints 总得分'],
      ['擒抱','defensive','totalTackles','totalTackles 擒抱,soloTackles 单独擒抱,assistTackles 协助擒抱,sacks 擒杀,tacklesForLoss 负码擒抱,passesDefended 破坏传球'],
      ['擒杀','defensive','sacks','sacks 擒杀,sackYards 擒杀码,tacklesForLoss 负码擒抱,totalTackles 擒抱,passesDefended 破坏传球'],
      ['抄截','defensiveInterceptions','interceptions','interceptions 抄截,interceptionYards 回攻码,interceptionTouchdowns 达阵'],
      ['射门','kicking','fieldGoalsMade','fieldGoalsMade 命中,fieldGoalAttempts 射门,fieldGoalPct 命中率,longFieldGoalMade 最远,fieldGoalsMade50 50码以上,extraPointsMade 附加分'],
      ['弃踢','punting','puntYards','puntYards 码数,punts 次数,grossAvgPuntYards 平均码,netAvgPuntYards 净平均,longPunt 最远,puntsInside20 20码内']],
    MLB:[['全垒打','batting','homeRuns','homeRuns 全垒打,RBIs 打点,avg 打击率,hits 安打,runs 得分,atBats 打数,slugAvg 长打率,OPS OPS,WARBR WAR'],
      ['打击率','batting','avg','avg 打击率,hits 安打,atBats 打数,onBasePct 上垒率,slugAvg 长打率,OPS OPS,homeRuns 全垒打,RBIs 打点'],
      ['打点','batting','RBIs','RBIs 打点,homeRuns 全垒打,hits 安打,doubles 二垒打,runs 得分,avg 打击率,OPS OPS'],
      ['安打','batting','hits','hits 安打,avg 打击率,doubles 二垒打,triples 三垒打,homeRuns 全垒打,totalBases 垒打数,atBats 打数'],
      ['盗垒','batting','stolenBases','stolenBases 盗垒,runs 得分,hits 安打,walks 保送,onBasePct 上垒率,avg 打击率'],
      ['防御率','pitching','!ERA','!ERA 防御率,wins 胜投,!losses 败投,innings 局数,strikeouts 三振,!walks 保送,!WHIP WHIP,qualityStarts 优质先发,WARBR WAR'],
      ['三振','pitching','strikeouts','strikeouts 三振,strikeoutsPerNineInnings 每9局三振,innings 局数,!walks 保送,!ERA 防御率,wins 胜投'],
      ['胜投','pitching','wins','wins 胜投,!losses 败投,!ERA 防御率,innings 局数,strikeouts 三振,gamesStarted 先发,qualityStarts 优质先发'],
      ['救援','pitching','saves','saves 救援成功,holds 中继成功,!ERA 防御率,innings 局数,strikeouts 三振,!WHIP WHIP']]};
  const SPEC={NFL:[['进攻','','passing.totalPointsPerGame 场均得分,passing.netYardsPerGame 场均总码,passing.netPassingYardsPerGame 场均传球码,rushing.rushingYardsPerGame 场均冲球码,miscellaneous.firstDowns 首攻,miscellaneous.thirdDownConvPct 三档转换率'],
      ['防守','opp','!passing.totalPointsPerGame 场均失分,!passing.netYardsPerGame 场均被推进,!passing.netPassingYardsPerGame 场均被传球码,!rushing.rushingYardsPerGame 场均被冲球码,!miscellaneous.firstDowns 对手首攻,!miscellaneous.thirdDownConvPct 对手三档转换率'],
      ['传球','','passing.passingYards 传球码,passing.passingTouchdowns 达阵,!passing.interceptions 被抄截,passing.completionPct 成功率,passing.yardsPerPassAttempt 平均码,!passing.sacks 被擒杀,passing.QBRating 评分'],
      ['冲球','','rushing.rushingYards 冲球码,rushing.rushingTouchdowns 达阵,rushing.rushingAttempts 次数,rushing.yardsPerRushAttempt 平均码,rushing.longRushing 最远'],
      ['失误和犯规','','miscellaneous.turnOverDifferential 攻守转换差,miscellaneous.totalTakeaways 夺回球权,!miscellaneous.totalGiveaways 丢失球权,!miscellaneous.totalPenalties 犯规,!miscellaneous.totalPenaltyYards 犯规码']],
    MLB:[['打击','','batting.runs 得分,batting.avg 打击率,batting.hits 安打,batting.homeRuns 全垒打,batting.RBIs 打点,batting.stolenBases 盗垒,batting.onBasePct 上垒率,batting.slugAvg 长打率,batting.OPS OPS'],
      ['投球','','!pitching.ERA 防御率,pitching.wins 胜,pitching.saves 救援成功,pitching.strikeouts 三振,!pitching.walks 保送,!pitching.homeRuns 被全垒打,!pitching.WHIP WHIP,!pitching.opponentAvg 被打击率'],
      ['守备','','fielding.fieldingPct 守备率,!fielding.errors 失误']]};
  const cols=s=>s.split(',').map(c=>{const [k,n]=c.split(' ');return {k:k.replace('!',''),n,low:k[0]==='!'}});
  async function teamStats(k=L()){
    const d=await web('statistics/byteam?limit=40',k),names=Object.fromEntries(d.categories.map(c=>[c.name,c.names])),out={};
    for(const r of d.teams){const o=out[full(code(r.team.abbreviation,k),k)]={own:{},opp:{},slug:r.team.slug};
      for(const c of r.categories){const at=/^opponent/i.test(c.displayName||'')?o.opp:o.own;names[c.name]?.forEach((n,i)=>{at[c.name+'.'+n]??=c.totals?.[i]})}}
    return {rows:out,year:d.requestedSeason?.year||d.currentSeason?.year||''}}
  const head=(C,key,up)=>C.map(c=>`<th scope="col"${c.k===key?` class="on" aria-sort="${up?'ascending':'descending'}"`:''}><button type="button" data-sort="${c.k}" data-low="${c.low?1:''}">${c.n}${c.k===key?`<i>${up?'▲':'▼'}</i>`:''}</button></th>`).join('');
  function ranks(){
    const l=(who==='player'?P:SPEC)[L()],b=l[cat]||l[cat=0],C=cols(b[who==='player'?3:2]);
    if(!sort){const k=who==='player'?b[2]:C[0].k;sort=k.replace('!','');asc=who==='player'?k[0]==='!':C[0].low}
    box().innerHTML=`${seg([['player','球员'],['team','球队']],who,'who')}<div class="d-cat" role="group" aria-label="数据项目">${l.map((c,i)=>`<button type="button" data-cat="${i}" aria-pressed="${i===cat}">${c[0]}</button>`).join('')}</div><div id="d-in"></div>`;
    fill($('d-in'),async()=>{
      if(who==='team'){const {rows,year}=await teamStats(),side=b[1]||'own',r=Object.entries(rows).filter(e=>TEAM[e[0]]).sort((p,q)=>(asc?1:-1)*(N(p[1][side][sort])-N(q[1][side][sort])));
        return `<div class="gw"><table class="d-t rank2"><thead><tr><th scope="col">排名</th><th scope="col">球队</th>${head(C,sort,asc)}</tr></thead><tbody>${r.map(([t,s],i)=>`<tr><td>${i+1}</td><th scope="row">${link(t,'team',long)}</th>${C.map(c=>`<td${c.k===sort?' class="on"':''}>${esc(s[side][c.k]??'-')}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="tip">${year} 赛季常规赛。点表头可以换排序。</p>`}
      // 平均值和比率只排达到出场标准的球员；累计数据排全部球员，否则救援投手会被漏掉
      const rate=/avg|pct|per[A-Z]|ERA|WHIP|OPS|rating/i.test(sort);
      const d=await web(`statistics/byathlete?limit=50&page=${page}&sort=${b[1]}.${sort}:${asc?'asc':'desc'}${M()?'&category='+b[1]:''}${rate?'':'&isqualified=false'}`),i=d.categories.findIndex(c=>c.name.toLowerCase()===b[1].toLowerCase()),nn=d.categories[i].names,pages=d.pagination?.pages||1,year=d.requestedSeason?.year||'';
      return `<div class="gw"><table class="d-t rank2"><thead><tr><th scope="col">排名</th><th scope="col">球员</th><th scope="col">球队</th>${head(C,sort,asc)}</tr></thead><tbody>${d.athletes.map((r,j)=>{const a=r.athlete,t=full(code(a.teamShortName||''));return `<tr><td>${(page-1)*50+j+1}</td><th scope="row">${man(a.id,a.displayName)}</th><td>${link(t)}</td>${C.map(c=>`<td${c.k===sort?' class="on"':''}>${esc(r.categories[i]?.totals?.[nn.indexOf(c.k)]??'-')}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>${pages>1?`<div class="d-pg"><button type="button" data-pg="${page-1}"${page<2?' disabled':''}>上一页</button><span>第 ${page} / ${Math.min(pages,20)} 页</span><button type="button" data-pg="${page+1}"${page>=Math.min(pages,20)?' disabled':''}>下一页</button></div>`:''}<p class="tip">${year} 赛季常规赛${rate?'，只列出达到联盟最低出场标准的球员':''}。点表头可以换排序，点球员名字看个人资料。</p>`})}

  /* 赛程 */
  const shift=(d,n)=>new Date(Date.parse(d)+n*DAY).toISOString().slice(0,10),mon=d=>shift(d,-(new Date(d).getUTCDay()+6)%7),md=d=>`${+d.slice(5,7)}月${+d.slice(8)}日`;
  const line=(g,date)=>{const v=x.view(g),d=v.hs!=null,s=(a,b)=>d?`<strong class="${a>b?'w':''}">${a}</strong>`:'';
    const act=d?`<button type="button" data-id="${esc(g.id)}" data-to="stats">数据统计</button><button type="button" data-id="${esc(g.id)}" data-to="post">比赛战报</button>`:g.off?'已取消':watchLink(g);
    return `<tr><td>${date?`${dayOf(g.t).slice(5)} `:''}${g.tbd?'待定':clock(g.t)}</td><td class="a">${link(g.a)}</td><td class="v">${d?`${s(v.as,v.hs)}<i>${g.live?period(g.live):'-'}</i>${s(v.hs,v.as)}`:'vs'}</td><td class="h">${link(g.h)}</td><td class="n">${g.lg?esc(g.round):stage(g).replaceAll(' ','')}</td><td class="o">${act}</td></tr>`};
  const plan=rows=>`<table class="d-t sch"><thead><tr><th scope="col">北京时间</th><th scope="col">客队</th><th scope="col"></th><th scope="col">主队</th><th scope="col">轮次</th><th scope="col">相关</th></tr></thead>${rows}</table>`;
  const month=async ym=>{const g=parseMLB(await site(`scoreboard?dates=${ym}&limit=500`,'MLB'));x.add(g);return g};
  // 单支球队的整季赛程：MLB 从 ESPN 读取，NFL 用本页已有的赛程
  // 休赛期默认看刚结束的赛季，年份取最近一场打完的比赛
  const lastYear=()=>+dayOf(x.games('MLB').filter(g=>g.hs!=null).at(-1)?.t||Date.now()).slice(0,4);
  async function season(t,y=lastYear()){
    if(lgOf(t)==='NFL')return x.games('NFL').filter(g=>g.a===t||g.h===t);
    const d=await site(`teams/${api(t)}/schedule?season=${y}&seasontype=2`,'MLB');
    const l=parseMLB({events:(d.events||[]).map(e=>({...e,season:{type:2},competitions:e.competitions?.slice(0,1).map(c=>({...c,competitors:c.competitors.map(q=>({...q,score:typeof q.score==='object'?q.score?.displayValue:q.score}))}))}))});
    d.events?.forEach(e=>{const g=l.find(g=>g.id==='m'+e.id);if(g)g.st=e.competitions?.[0]?.venue?.fullName||''});x.add(l);return l}
  function schedule(arg){
    const t=team(arg),all=()=>x.games().filter(g=>!g.off||L()==='NFL');
    if(shown!==L()+'sched'){shown=L()+'sched';week=''}
    if(!week){const l=all(),n=l.find(g=>g.hs==null&&g.t>Date.now()-6*36e5&&g.t<Date.now()+14*DAY)||l.filter(g=>g.hs!=null).at(-1);week=mon(dayOf(n?n.t:Date.now()))}
    const nav=t?`<h2 class="d-h">${long(t)}赛程<span><a href="${url('team',t)}">球队资料 ›</a><a href="#/schedule">全部球队 ›</a></span></h2>`:`<div class="d-wk"><button type="button" data-wk="-7">‹ 前七天</button><b>${week.slice(0,4)}年${md(week)} 至 ${md(shift(week,6))}</b><button type="button" data-wk="7">后七天 ›</button><label>跳到日期<input type="date" id="d-day" value="${week}"></label></div>`;
    box().innerHTML=`<div class="d-l">${aside('schedule',t)}<div>${nav}<div id="d-in"></div></div></div>`;
    const draw=l=>{const g={};for(const q of l)(g[t?dayOf(q.t).slice(0,7):dayOf(q.t)]??=[]).push(q);const k=Object.keys(g).sort();
      return k.length?plan(k.map(d=>`<tbody><tr class="dd"><th colspan="6" scope="rowgroup">${t?`${d.slice(0,4)}年${+d.slice(5)}月`:label(d).replace('周','星期')}</th></tr>${g[d].sort((a,b)=>a.t-b.t).map(q=>line(q,!!t)).join('')}</tbody>`).join('')):none(t?'这个赛季的赛程还没有公布。':`这一周没有${L()}比赛，可以点“前七天”往前翻。`)};
    const cut=l=>l.filter(g=>{const d=dayOf(g.t);return d>=week&&d<=shift(week,6)});
    if(!M()){turn++;$('d-in').innerHTML=draw(t?all().filter(g=>g.a===t||g.h===t):cut(all()));return}
    if(!x.on){turn++;$('d-in').innerHTML=draw(t?all().filter(g=>g.a===t||g.h===t):cut(all()));return}
    // MLB 的日期按美国时间归档，跨月的一周要读两个月
    fill($('d-in'),async()=>{if(t){const y=lastYear(),on=yr===y+1?yr:y;return seg([[y,y+'赛季'],[y+1,y+1+'赛季']],on,'yr')+draw(await season(t,on).catch(e=>{if(on===y)throw e;return []}))}const l=await Promise.all([...new Set([shift(week,-1),shift(week,6)].map(d=>d.slice(0,7).replace('-','')))].map(month));return draw(cut([...new Map(l.flat().map(g=>[g.id,g])).values()]))})}

  /* 球队 */
  const team=a=>{const t=(a||'').replace('m-','m:');return TEAM[t]&&CITY[lgOf(t)][bare(t)]?t:''};
  function teams(){
    const draw=T=>DIVS[L()].map(([c,,ds])=>`<section class="d-conf"><h2>${c}</h2><div>${ds.map(([d,ts])=>`<h3><span>${d}</span></h3><div class="d-ts">${ts.map(b=>full(b)).map(t=>`<a href="${url('team',t)}">${mark(t)}<b>${long(t)}</b><small>${T?.[t]?wl(T[t]):M()?'':x.record(t,Date.now())}</small></a>`).join('')}</div>`).join('')}</div></section>`).join('');
    box().innerHTML='<div id="d-in"></div>';$('d-in').innerHTML=draw();const me=++turn;
    if(x.on)table().then(T=>{if(me===turn)$('d-in').innerHTML=draw(T)},()=>{})}
  const near=(l,t)=>l.length?plan(`<tbody>${l.map(g=>line(g,true)).join('')}</tbody>`):none('暂无比赛。');
  function detail(arg){
    const t=team(arg);if(!t)return teams();const b=bare(t),conf=DIVS[L()].find(c=>c[2].some(d=>d[1].includes(b)));
    box().innerHTML=`<p class="crumb"><a href="#/teams">球队</a><span>›</span><b>${long(t)}</b></p><div class="d-r"><div><div class="d-top"><h2>${long(t)}<small>${city(t)[1]}</small></h2><nav aria-label="球队栏目"><a href="${url('schedule',t)}">赛程</a><a href="${url('players',t)}">球员</a></nav></div><div id="d-in"></div></div><aside id="d-side" class="box"><h2>${conf[0]}战绩</h2><div></div></aside></div>`;
    fill($('d-in'),async()=>{
      const [T,S,G,R]=(await Promise.allSettled([table(),teamStats(),Promise.all([season(t),lgOf(t)==='MLB'?season(t,lastYear()+1).catch(()=>[]):[]]).then(r=>r.flat()),site(`teams/${api(t)}/roster`)])).map(r=>r.value);
      if(!T&&!S&&!R)throw Error('球队数据都没读到');
      const g=(G||[]).filter(g=>!g.off).sort((p,q)=>p.t-q.t),r=T?.[t],home=[...g].reverse().find(q=>q.h===t&&q.st)?.st,co=R?.coach?.[0],done=g.filter(q=>q.hs!=null).slice(-5).reverse(),next=g.filter(q=>q.hs==null&&!q.live&&q.t>Date.now()).slice(0,5);
      const info=[['分区',divOf(t)],['战绩',r&&wl(r)],['主场',home&&esc(home)],['主教练',co&&esc(`${co.firstName} ${co.lastName}`)],['主场战绩',r?.home],['客场战绩',r?.road],['目前状态',r&&streak(r.k)],['净胜分',r?.n]].filter(e=>e[1]);
      if(T)$('d-side').lastElementChild.innerHTML=`<table class="d-t"><thead><tr><th scope="col">排名</th><th scope="col">球队</th><th scope="col">胜</th><th scope="col">负</th></tr></thead><tbody>${order(conf[2].flatMap(d=>d[1]).map(q=>T[full(q)]).filter(Boolean)).map((q,i)=>`<tr${q.t===t?' class="me"':''}><td>${i+1}</td><th scope="row">${link(q.t)}</th><td>${q.w}</td><td>${q.l}</td></tr>`).join('')}</tbody></table>`;
      const place=(side,c)=>{const v=N(S.rows[t][side][c.k]);return 1+Object.values(S.rows).filter(o=>c.low?N(o[side][c.k])<v:N(o[side][c.k])>v).length};
      const stat=S?.rows[t]?SPEC[L()].map(([n,side,s])=>{const sd=side||'own';return `<tr class="hh"><th scope="col">${n}</th><th scope="col">数值</th><th scope="col">联盟排名</th></tr>${cols(s).map(c=>{const p=place(sd,c);return `<tr><th scope="row">${c.n}</th><td>${esc(S.rows[t][sd][c.k]??'-')}</td><td${p<=5?' class="hi"':''}>第 ${p}</td></tr>`}).join('')}`}):[];
      return `<div class="d-id">${mark(t)}<dl>${info.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${stat.length?`<h2 class="d-h">技术统计</h2><div class="d-2">${stat.map(s=>`<table class="d-t ts"><tbody>${s}</tbody></table>`).join('')}</div><p class="tip">${S.year} 赛季常规赛，红色为联盟前 5 名。</p>`:''}<h2 class="d-h">最近比赛<span><a href="${url('schedule',t)}">完整赛程 ›</a></span></h2>${near(done,t)}${next.length?`<h2 class="d-h">接下来</h2>${near(next,t)}`:''}`})}

  /* 球员 */
  const POS={QB:'四分卫',RB:'跑卫',FB:'全卫',WR:'外接手',TE:'近端锋',C:'中锋',G:'护锋',OT:'截锋',T:'截锋',OL:'进攻锋线',OG:'护锋',DE:'防守端锋',DT:'防守截锋',NT:'鼻截锋',DL:'防守锋线',LB:'线卫',ILB:'内线卫',OLB:'外线卫',MLB:'中线卫',CB:'角卫',S:'安全卫',FS:'游卫',SS:'强卫',DB:'防守后卫',PK:'踢球手',K:'踢球手',P:'弃踢手',LS:'长开球手',EDGE:'冲传手'},
    MP={SP:'先发投手',RP:'后援投手',CP:'终结者',P:'投手',C:'捕手','1B':'一垒手','2B':'二垒手','3B':'三垒手',SS:'游击手',IF:'内野手',OF:'外野手',LF:'左外野手',CF:'中外野手',RF:'右外野手',DH:'指定打击',UT:'工具人',TWP:'投打二刀流'};
  const pos=(p,k=L())=>(k==='MLB'?MP:POS)[p]||esc(p||'-'),cm=h=>h?Math.round(h*2.54)+' 厘米':'-',kg=w=>w?Math.round(w*.4536)+' 公斤':'-';
  const GROUP={offense:'进攻组',defense:'防守组',specialTeam:'特勤组',injuredReserveOrOut:'伤病名单',suspended:'禁赛',practiceSquad:'训练阵容',Pitchers:'投手',Catchers:'捕手',Infielders:'内野手',Outfielders:'外野手','Designated Hitter':'指定打击'};
  function players(arg){
    const t=team(arg)||full(M()?'LAD':'KC');
    box().innerHTML=`<div class="d-l">${aside('players',t)}<div><h2 class="d-h">${long(t)}球员名单<span><a href="${url('team',t)}">球队资料 ›</a><a href="#/ranks">数据排名 ›</a></span></h2><div id="d-in"></div></div></div>`;
    fill($('d-in'),async()=>{const d=await site(`teams/${api(t)}/roster`),g=(d.athletes||[]).filter(g=>g.items?.length);if(!g.length)throw Error('没有名单');
      return g.map(g=>`<table class="d-t ros"><thead><tr><th scope="col">${GROUP[g.position]||esc(g.position)}</th><th scope="col">姓名</th><th scope="col">号码</th><th scope="col">位置</th><th scope="col">身高</th><th scope="col">体重</th><th scope="col">生日</th><th scope="col">${M()?'投/打':'大学'}</th></tr></thead><tbody>${g.items.map(p=>`<tr><td>${face(p.headshot?.href)}</td><th scope="row">${man(p.id,p.displayName)}</th><td>${esc(p.jersey||'-')}</td><td>${pos(p.position?.abbreviation)}</td><td>${cm(p.height)}</td><td>${kg(p.weight)}</td><td>${esc((p.dateOfBirth||'-').slice(0,10))}</td><td>${M()?hand(p.throws?.abbreviation)+'/'+hand(p.bats?.abbreviation):esc(p.college?.shortName||p.college?.name||'-')}</td></tr>`).join('')}</tbody></table>`).join('')})}
  const hand=h=>({R:'右',L:'左',B:'左右',S:'左右'})[h]||'-';
  const MORE={gamesPlayed:'场次',gamesStarted:'先发',completions:'成功',passingAttempts:'传球',completionPct:'成功率',rushingFirstDowns:'首攻',receivingFirstDowns:'首攻',rushingFumbles:'掉球',receivingFumbles:'掉球',assistTackles:'协助擒抱',stuffs:'阻截',fumblesForced:'迫使掉球',fieldGoalsMade:'命中',fieldGoalAttempts:'射门',extraPointsMade:'附加分',doubles:'二垒打',triples:'三垒打',stolenBases:'盗垒',OPS:'OPS',WARBR:'WAR',wins:'胜',losses:'负',WHIP:'WHIP',innings:'局数',saves:'救援',holds:'中继',netAvgPuntYards:'净平均',passesDefended:'破坏传球',totalPoints:'得分'},
    PITCH={hits:'被安打',homeRuns:'被全垒打',runs:'失分'};
  const CATS={passing:'传球',rushing:'冲球',receiving:'接球',defensive:'防守',defense:'防守',interceptions:'抄截',defensiveInterceptions:'抄截',scoring:'得分',kicking:'射门',punting:'弃踢',returning:'回攻',kickReturns:'开球回攻',puntReturns:'弃踢回攻','career-batting':'打击',batting:'打击',pitching:'投球','career-pitching':'投球'};
  const zh=(k,pit)=>(pit&&PITCH[k])||MORE[k]||Center.KEY[k];
  const SUM={passingYards:'传球码',passingTouchdowns:'传球达阵',rushingYards:'冲球码',rushingTouchdowns:'冲球达阵',receivingYards:'接球码',receivingTouchdowns:'接球达阵',receptions:'接球',rushingAttempts:'冲球次数',yardsPerRushAttempt:'平均冲球码',yardsPerReception:'平均接球码'};
  function player(k,id){
    const M=k==='MLB';if(!/^\d+$/.test(id||''))return players();
    box().innerHTML='<div id="d-in"></div>';
    fill($('d-in'),async()=>{
      const [A,S,G,B]=(await Promise.allSettled([web(`athletes/${id}?lang=en&region=us`,k),web(`athletes/${id}/stats`,k),web(`athletes/${id}/gamelog`,k),teamStats(k)])).map(r=>r.value);
      const a=A?.athlete;if(!a)throw Error('没有球员资料');
      const t=a.team?full(code(a.team.abbreviation,k),k):'',in_=/^(\d+)' (\d+)"/.exec(a.displayHeight||''),born=/^(\d+)\/(\d+)\/(\d{4})$/.exec(a.displayDOB||''),dr=/^(\d{4}): (?:Rd|Round) (\d+), Pk (\d+)/.exec(a.displayDraft||''),yr=/^(\d+)/.exec(a.displayExperience||'');
      const info=[['球队',TEAM[t]?link(t,'team',long):'自由球员'],['位置',pos(a.position?.abbreviation,k)],['号码',esc(a.displayJersey||'').replace('#','')],['身高',in_&&cm(+in_[1]*12+ +in_[2])],['体重',kg(parseFloat(a.displayWeight))],['生日',born&&`${born[3]}年${born[1]}月${born[2]}日${a.age?`（${a.age}岁）`:''}`],['投/打',M&&(a.displayBatsThrows||'').split('/').reverse().map(h=>hand(h.trim()[0])).join('/')],['选秀',dr&&`${dr[1]}年第${dr[2]}轮第${dr[3]}顺位`],['年资',yr&&`第 ${yr[1]} 个赛季`],['大学',a.college?.name&&esc(a.college.name)]].filter(e=>e[1]&&e[1]!=='-');
      const pitcher=/^(SP|RP|CP|P)$/.test(a.position?.abbreviation);
      const sum=(a.statsSummary?.statistics||[]).map(s=>[(M?pitcher&&PITCH[s.name]:SUM[s.name])||zh(s.name)||s.shortDisplayName||s.name,s.displayValue,/(\d+)/.exec(s.rankDisplayValue||'')?.[1]]);
      const slug=Object.fromEntries(Object.entries(B?.rows||{}).map(([t,o])=>[o.slug,t]));
      const tab=c=>{const pit=/pitching/.test(c.name),K=c.names.map((n,i)=>[i,zh(n,pit)]).filter(e=>e[1]).slice(0,13),l=[...c.statistics].sort((p,q)=>q.season.year-p.season.year);
        return `<h3 class="d-s">${CATS[c.name]||esc(c.displayName||c.name)}</h3><div class="gw"><table class="d-t yr"><thead><tr><th scope="col">赛季</th><th scope="col">球队</th>${K.map(e=>`<th scope="col">${e[1]}</th>`).join('')}</tr></thead><tbody>${l.map(s=>`<tr><td>${s.season.year}</td><td>${slug[s.teamSlug]?link(slug[s.teamSlug]):'-'}</td>${K.map(e=>`<td>${esc(s.stats[e[0]]??'-')}</td>`).join('')}</tr>`).join('')}${c.totals?.length&&l.length>1?`<tr class="sum"><td>生涯</td><td></td>${K.map(e=>`<td>${esc(c.totals[e[0]]??'-')}</td>`).join('')}</tr>`:''}</tbody></table></div>`};
      const cs=(S?.categories||[]).filter(c=>c.statistics?.length&&!/postseason|opponent|expanded|fielding|advanced/i.test(c.name));
      const games=x.games(k),ev=(G?.seasonTypes||[]).filter(s=>!/preseason|spring/i.test(s.displayName)).flatMap(s=>s.categories.flatMap(c=>c.events||[])).map(e=>({...e,e:G.events[e.eventId]})).filter(e=>e.e).sort((p,q)=>Date.parse(q.e.gameDate)-Date.parse(p.e.gameDate)).slice(0,M?15:18),pit=G?.names?.includes('innings'),GK=(G?.names||[]).map((n,i)=>[i,zh(n,pit)]).filter(e=>e[1]).slice(0,11);
      const log=ev.length?`<h2 class="d-h">最近比赛</h2><div class="gw"><table class="d-t yr"><thead><tr><th scope="col">日期</th><th scope="col">对手</th><th scope="col">赛果</th>${GK.map(e=>`<th scope="col">${e[1]}</th>`).join('')}</tr></thead><tbody>${ev.map(({e,eventId,stats})=>{const o=full(code(e.opponent?.abbreviation||'',k),k),g=games.find(g=>g.espn===(M?'m':'')+eventId),r=`<b class="${e.gameResult==='W'?'w':''}">${{W:'胜',L:'负',T:'平'}[e.gameResult]||''} ${esc(e.score||'')}</b>`;return `<tr><td>${dayOf(Date.parse(e.gameDate)).slice(2)}</td><td>${e.atVs==='@'?'客 ':'主 '}${link(o)}</td><td>${g?`<button type="button" data-id="${esc(g.id)}" data-to="stats">${r}</button>`:r}</td>${GK.map(q=>`<td>${esc(stats[q[0]]??'-')}</td>`).join('')}</tr>`}).join('')}</tbody></table></div>`:'';
      return `<p class="crumb"><a href="${TEAM[t]?url('players',t):'#/players'}">球员</a><span>›</span><b>${esc(a.displayName)}</b></p><div class="d-p">${face(a.headshot?.href,'big')}<div><h2>${esc(a.displayName)}${TEAM[t]?mark(t):''}</h2><dl>${info.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>${sum.length?`<ul>${sum.map(([n,v,r])=>`<li><span>${esc(n)}</span><b>${esc(v)}</b><small>${r?`联盟第 ${r}`:''}</small></li>`).join('')}</ul>`:''}</div>${cs.length?`<h2 class="d-h">历年数据</h2>${cs.map(tab).join('')}`:''}${log||(cs.length?'':none('这名球员还没有正式比赛数据。'))}`})}

  /* 选秀（只有 NFL，ESPN 没有公开 MLB 选秀接口） */
  let round=1;
  function draft(){
    if(M()){box().innerHTML=none('棒球选秀没有可用的公开数据。');return}
    box().innerHTML='<div id="d-in"></div>';
    fill($('d-in'),async()=>{
      const d=await site('draft?season='+new Date(x.games('NFL')[0].t).getUTCFullYear()),tm=Object.fromEntries(d.teams.map(t=>[t.id,code(t.abbreviation)])),ps=Object.fromEntries(d.positions.map(p=>[p.id,p.abbreviation])),l=d.picks.filter(p=>p.round===round);
      return `<h2 class="d-h">${d.year} 年 NFL 选秀</h2>${seg(Array.from({length:d.rounds},(_,i)=>[i+1,`第${i+1}轮`]),round,'round')}<div class="gw"><table class="d-t ros"><thead><tr><th scope="col">顺位</th><th scope="col">球队</th><th scope="col">照片</th><th scope="col">球员</th><th scope="col">位置</th><th scope="col">身高</th><th scope="col">体重</th><th scope="col">大学</th></tr></thead><tbody>${l.map(p=>{const a=p.athlete||{},h=/(\d+)'\s*(\d+)/.exec(a.displayHeight||'');return `<tr><td>${p.overall}</td><td>${link(tm[p.teamId]||'')}</td><td>${face(a.headshot?.href)}</td><th scope="row">${a.alternativeId?man(a.alternativeId,a.displayName):esc(a.displayName||'待定')}</th><td>${pos(ps[a.position?.id])}</td><td>${h?cm(+h[1]*12+ +h[2]):'-'}</td><td>${kg(parseFloat(a.displayWeight))}</td><td>${esc(a.team?.shortDisplayName||'-')}</td></tr>`}).join('')}</tbody></table></div>`})}

  /* 搜索：球队支持中文和英文，球员由 ESPN 搜索，只认英文名 */
  const low=s=>s.toLowerCase().replace(/\s+/g,'');
  const findTeams=q=>{q=low(q);return q?Object.keys(TEAM).filter(t=>CITY[lgOf(t)][bare(t)]&&(low(long(t)+'|'+city(t)[1]).includes(q)||low(bare(t))===q)):[]};
  async function findMen(q){if(!/[a-z]{2}/i.test(q)||!x.on)return [];
    const d=await get(`${WEB}search?query=${encodeURIComponent(q)}&limit=40&type=player`);
    return (d.items||[]).filter(i=>i.league==='nfl'||i.league==='mlb').map(i=>{const k=i.league.toUpperCase(),n=i.teamRelationships?.[0]?.displayName,t=Object.keys(CITY[k]).find(c=>CITY[k][c][1]===n);return {id:i.id,n:i.displayName,k,t:t?full(t,k):'',pic:i.headshot?.href}})}
  const hitT=t=>`<a href="${url('team',t)}">${mark(t)}<b>${long(t)}</b><small>${lgOf(t)} 球队</small></a>`,hitP=p=>`<a href="#/player/${p.k.toLowerCase()}/${esc(p.id)}">${face(p.pic)}<b>${esc(p.n)}</b><small>${p.k} ${p.t?nm(p.t):'球员'}</small></a>`;
  function search(arg){
    let q='';try{q=decodeURIComponent(arg||'')}catch{}
    $('q').value=q;const ts=findTeams(q);
    box().innerHTML=`<h2 class="d-h">“${esc(q)}”的搜索结果</h2><h3 class="d-s">球队</h3><div class="d-hit">${ts.map(hitT).join('')||'<p class="tip">没有找到球队。</p>'}</div><h3 class="d-s">球员</h3><div id="d-in"></div>${ts.length?`<h3 class="d-s">相关比赛</h3>${near([...x.games('NFL'),...x.games('MLB')].filter(g=>ts.includes(g.a)||ts.includes(g.h)).filter(g=>g.hs!=null&&!g.off).sort((a,b)=>b.t-a.t).slice(0,8))}`:''}`;
    if(!/[a-z]{2}/i.test(q)){turn++;$('d-in').innerHTML='<p class="tip">球员请用英文名搜索，例如 Mahomes、Ohtani。</p>';return}
    fill($('d-in'),async()=>{const l=await findMen(q);return l.length?`<div class="d-hit">${l.map(hitP).join('')}</div>`:'<p class="tip">没有找到 NFL 或 MLB 球员，请检查英文拼写。</p>'})}
  function initSearch(){
    const f=$('find'),q=$('q'),s=$('sug');let timer=0,me=0;
    const hide=()=>{s.hidden=true;me++;clearTimeout(timer)};
    const show=(ts,ps,wait)=>{s.innerHTML=ts.map(hitT).join('')+ps.map(hitP).join('')||`<p>${wait?'正在搜索…':'没有找到，球员请输入英文名'}</p>`;s.hidden=false};
    q.oninput=()=>{const v=q.value.trim(),id=++me;clearTimeout(timer);if(!v)return hide();const ts=findTeams(v).slice(0,5),men=x.on&&/[a-z]{2}/i.test(v);show(ts,[],men);
      if(men)timer=setTimeout(()=>findMen(v).then(p=>{if(id===me)show(ts,p.slice(0,8))},()=>{if(id===me)show(ts,[])}),300)};
    q.onfocus=()=>{if(q.value.trim()&&document.body.dataset.view!=='search')q.oninput()};
    f.onsubmit=e=>{e.preventDefault();const v=q.value.trim();if(!v)return q.focus();hide();location.hash='#/search/'+encodeURIComponent(v)};
    s.onclick=e=>{if(e.target.closest('a')){hide();q.value=''}};
    f.onkeydown=e=>{if(e.key==='Escape')hide();if(e.key==='ArrowDown'||e.key==='ArrowUp'){const l=[q,...s.querySelectorAll('a')],i=l.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:-1);if(!s.hidden&&l[i]){e.preventDefault();l[i].focus()}}};
    document.addEventListener('pointerdown',e=>{if(!f.contains(e.target))hide()});f.addEventListener('focusout',e=>{if(e.relatedTarget&&!f.contains(e.relatedTarget))hide()})}

  const PAGE={draft,standings,ranks,sched:schedule,teams,team:detail,players,player:(k,id)=>player((k||'').toUpperCase()==='MLB'?'MLB':'NFL',id),search};
  let args=[],lastLg='';
  function draw(v,a){if(!x)return;if(a)args=a;v=v||document.body.dataset.view;if(!PAGE[v])return;
    if(lastLg!==L()){lastLg=L();cat=0;sort='';page=1}
    if(a)box().innerHTML='';PAGE[v](...args)}
  function init(ctx){x=ctx;initSearch();
    box().addEventListener('change',e=>{if(e.target.id==='d-day'&&e.target.value){week=mon(e.target.value);schedule()}});
    box().addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;let back='';
      if(d.by){by=d.by;back=`[data-by=${by}]`;standings()}else if(d.who){who=d.who;cat=0;sort='';page=1;back=`[data-who=${who}]`;ranks()}
      else if(d.cat){cat=+d.cat;sort='';page=1;back=`[data-cat="${cat}"]`;ranks()}
      else if(d.sort){asc=sort===d.sort?!asc:!!d.low;sort=d.sort;page=1;ranks()}
      else if(d.pg){page=+d.pg;ranks();scrollTo(0,0)}
      else if(d.wk){week=shift(week,+d.wk);back=`[data-wk="${d.wk}"]`;schedule()}
      else if(d.yr){yr=+d.yr;schedule(args[0])}
      else if(d.round){round=+d.round;back=`[data-round="${round}"]`;draft()}
      if(back)box().querySelector(back)?.focus({preventScroll:true})})}
  // 地址里带了球队或球员时，由它决定显示哪个联盟
  const league=(v,a)=>v==='player'?(a[0]==='mlb'?'MLB':'NFL'):a[0]&&v!=='search'&&team(a[0])?lgOf(team(a[0])):'';
  return {init,draw,league,clear:()=>cache.clear(),pages:Object.keys(PAGE)}})();
