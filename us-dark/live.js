// 实时数据：ESPN 公开的比分板、排名和球员榜；以及每场比赛在腾讯体育（NFL 中国官方数字媒体平台）的直播间地址。
const ESPN='https://site.api.espn.com/apis/',FIX={WSH:'WAS',LAR:'LA'},UNFIX={WAS:'wsh',LA:'lar'};
const abbr=a=>FIX[a]||a,TYPES={3:{1:'WC',2:'DIV',3:'CON',5:'SB'}};
// 把 ESPN 比分板整理成本页的比赛格式
function parseBoard(d){
  return (d?.events||[]).flatMap(e=>{const c=e.competitions?.[0],st=c?.status||e.status,side=s=>c?.competitors?.find(x=>x.homeAway===s),a=side('away'),h=side('home');
    const type=e.season?.type===2?'REG':TYPES[e.season?.type]?.[e.week?.number];if(!a||!h||!type||!st)return [];
    return [{espn:String(e.id),type,week:e.week.number,t:Date.parse(e.date),a:abbr(a.team.abbreviation),h:abbr(h.team.abbreviation),as:+a.score||0,hs:+h.score||0,state:st.type.state,name:st.type.name,done:!!st.type.completed,period:st.period||0,clock:st.displayClock||'',tbd:c.timeValid===false}]})}
// 用实时比分补齐赛程：刚结束的写入比分，进行中的记在 live 里，不计入战绩
function overlay(games,board,known){
  for(const b of board){if(!known(b.a)||!known(b.h))continue;
    let g=games.find(g=>g.espn===b.espn||(g.type===b.type&&g.a===b.a&&g.h===b.h));
    if(!g)games.push(g={id:'e'+b.espn,type:b.type,week:b.type==='REG'?b.week:0,a:b.a,h:b.h,as:null,hs:null,ot:false,aq:'',hq:'',st:'',espn:b.espn});
    g.t=b.t;g.tbd=b.tbd;g.live=null;g.off=/POSTPONED|CANCELED/.test(b.name);
    if(b.state==='in')g.live={as:b.as,hs:b.hs,period:b.period,clock:b.clock,name:b.name};
    else if(b.done&&g.hs==null){g.as=b.as;g.hs=b.hs;g.ot=b.period>4}}
  return games.sort((x,y)=>x.t-y.t)}
const period=l=>l.name==='MLB'?`第${l.period||1}局`:l.name==='STATUS_HALFTIME'?'中场':l.period>4?'加时':`第${l.period||1}节`;

// 腾讯体育直播间编号，2026-12-22 从其赛程页读取：客队-主队:编号
const ROOM=Object.fromEntries(`NE-SEA:88 SF-LA:89 TB-CIN:91 NO-DET:92 BUF-HOU:93 CHI-CAR:90 BAL-IND:94 CLE-JAX:95 ATL-PIT:96 NYJ-TEN:97 ARI-LAC:98 GB-MIN:100 WAS-PHI:101 MIA-LV:99 DAL-NYG:102 DEN-KC:103 DET-BUF:104 MIN-CHI:107 CIN-HOU:108 PIT-NE:109 CAR-ATL:105 NO-BAL:106 GB-NYJ:110 CLE-TB:111 PHI-TEN:112 JAX-DEN:113 LV-LAC:114 SEA-ARI:115 WAS-DAL:116 MIA-SF:117 IND-KC:118 NYG-LA:119 ATL-GB:120 NE-JAX:125 CIN-PIT:128 SEA-WAS:129 LAC-BUF:121 CAR-CLE:122 NYJ-DET:123 HOU-IND:124 KC-MIA:126 TEN-NYG:127 ARI-SF:130 MIN-TB:131 BAL-DAL:132 LV-NO:133 LA-DEN:134 PHI-CHI:135 PIT-CLE:136 IND-WAS:137 NE-BUF:139 DAL-HOU:142 LA-PHI:144 TEN-BAL:138 NYJ-CHI:140 JAX-CIN:141 ARI-NYG:143 GB-TB:145 MIA-MIN:146 KC-LV:147 LAC-SEA:148 DEN-SF:149 DET-CAR:150 ATL-NO:151 TB-DAL:152 PHI-JAX:153 LV-NE:155 MIN-NO:156 CHI-GB:163 CIN-MIA:154 CLE-NYJ:157 IND-PIT:158 HOU-TEN:159 NYG-WAS:160 DEN-LAC:161 DET-ARI:162 SF-SEA:164 BAL-ATL:165 BUF-LA:166 SEA-DEN:167 HOU-JAX:168 BAL-CLE:170 NO-NYG:173 CAR-PHI:174 CHI-ATL:169 TEN-IND:171 NYJ-NE:172 PIT-TB:175 ARI-LA:176 LAC-KC:177 BUF-LV:178 DAL-GB:179 WAS-SF:180 NE-CHI:181 PIT-NO:182 SF-ATL:183 CIN-BAL:184 IND-MIN:187 TB-CAR:185 NYG-HOU:186 MIA-NYJ:188 CLE-TEN:189 DEN-ARI:190 GB-DET:191 LA-LV:192 KC-SEA:193 DAL-PHI:194 CAR-GB:195 BAL-BUF:196 MIN-DET:199 CLE-PIT:202 TEN-CIN:197 ARI-DAL:198 IND-JAX:200 LV-NYJ:201 ATL-TB:203 LAC-LA:204 KC-DEN:205 NE-MIA:206 PHI-WAS:207 CHI-SEA:208 JAX-BAL:209 CIN-ATL:210 NYJ-KC:213 DET-MIA:214 LA-WAS:217 DEN-CAR:211 DAL-IND:212 CLE-NO:215 NYG-PHI:216 HOU-LAC:218 LV-SF:219 GB-NE:220 ARI-SEA:221 TB-CHI:222 BUF-MIN:223 WAS-NYG:224 NE-DET:225 KC-ATL:226 MIN-GB:228 BUF-NYJ:231 HOU-CLE:227 MIA-IND:229 CAR-NO:230 JAX-TEN:232 LA-ARI:233 SEA-LV:234 SF-DAL:235 PIT-CIN:236 LAC-BAL:237 IND-HOU:238 MIA-BUF:239 TB-DET:243 ARI-KC:244 BAL-CAR:240 NO-CHI:241 TEN-DAL:242 PIT-PHI:248 NYJ-LAC:246 JAX-NYG:245 LV-DEN:247 MIN-SF:249 CIN-WAS:250 GB-LA:251 CHI-DET:252 PHI-DAL:253 KC-BUF:254 DEN-PIT:255 NO-CIN:256 NYG-IND:259 ATL-MIN:261 BAL-HOU:258 NYJ-MIA:260 TEN-JAX:262 NE-LAC:265 WAS-ARI:263 SEA-SF:264 LV-CLE:257 CAR-TB:266 KC-LA:267 JAX-CHI:269 CIN-CLE:270 SF-NYG:272 DET-ATL:268 GB-NO:271 LAC-TB:273 WAS-TEN:274 MIA-DEN:276 PHI-ARI:275 CAR-MIN:277 BUF-NE:278 HOU-PIT:279 DAL-SEA:280 MIN-NE:281 TEN-DET:285 HOU-WAS:289 KC-CIN:291 TB-BAL:282 NO-CAR:283 ATL-CLE:284 CHI-MIA:286 DEN-NYJ:287 IND-PHI:288 LAC-LV:290 NYG-SEA:292 LA-SF:293 BUF-GB:294 PIT-JAX:295 SF-LAC:296 SEA-PHI:297 CHI-BUF:298 CIN-CAR:299 JAX-HOU:301 CLE-NYG:302 MIA-GB:300 BAL-PIT:303 NO-TB:304 IND-TEN:305 ATL-WAS:306 NYJ-ARI:307 DAL-LA:308 DEN-LV:309 DET-MIN:310 NE-KC:311 HOU-PHI:312 GB-CHI:313 BUF-DEN:314 LA-SEA:315 CIN-IND:325 WAS-MIN:326 CLE-BAL:316 LAC-MIA:317 ARI-NO:318 NE-NYJ:319 TB-ATL:324 CAR-PIT:327 TEN-LV:320 SF-KC:321 JAX-DAL:322 NYG-DET:323 BAL-CIN:328 NO-ATL:329 SEA-CAR:330 IND-CLE:331 NYG-DAL:332 BUF-MIA:333 MIN-NYJ:334 PIT-TEN:335 LV-ARI:336 DET-CHI:337 PHI-SF:338 HOU-GB:339`.split(' ').map(x=>x.split(':')));
const VIDEO='HOU-PHI LA-SEA CIN-IND WAS-MIN CLE-BAL NE-NYJ CAR-PIT TEN-LV SF-KC JAX-DAL NYG-DET'.split(' '),TEXT='GB-CHI BUF-DEN LAC-MIA ARI-NO TB-ATL'.split(' '),FREE='HOU-PHI NYG-DET'.split(' ');
function watch(g){
  if(g.lg)return {url:'https://www.espn.com/mlb/game/_/gameId/'+g.id.slice(1),text:'ESPN 详情',vip:false};
  const k=g.a+'-'+g.h,id=g.type==='REG'&&ROOM[k],url='https://sports.qq.com/kbsweb/'+(id?'game.htm?mid=100005:'+(2105226000+ +id):'index.htm#nfl');
  const wk=g.type==='REG'&&g.week===16,over=g.hs!=null&&!g.live;
  return {url,text:!id?(over?'腾讯赛程':'找直播'):over?'集锦回放':wk&&VIDEO.includes(k)?'视频直播':wk&&TEXT.includes(k)?'图文直播':'看直播',vip:!over&&wk&&VIDEO.includes(k)&&!FREE.includes(k)}}
const watchLink=(g,c='')=>{const w=watch(g);return `<a class="watch ${c}" href="${w.url}" target="_blank" rel="noopener noreferrer">${w.text}${w.vip?'<i>会员</i>':''}</a>`};
const logo=(lg,t,on)=>{if(t.startsWith('m:')){lg='mlb';t=t.slice(2)}const f=(UNFIX[t]||t).toLowerCase(),u=`https://a.espncdn.com/i/teamlogos/${lg}/500/${f}.png`;
  return `<span class="logo">${on&&!PUB&&/^[a-z]+$/.test(f)?`<img alt="" src="${u}" loading="lazy">`:''}</span>`};

/* 数据排行 */
const MLB=Object.fromEntries('ARI 响尾蛇,ATL 勇士,BAL 金莺,BOS 红袜,CHC 小熊,CHW 白袜,CIN 红人,CLE 守护者,COL 洛基,DET 老虎,HOU 太空人,KC 皇家,LAA 天使,LAD 道奇,MIA 马林鱼,MIL 酿酒人,MIN 双城,NYM 大都会,NYY 洋基,ATH 运动家,PHI 费城人,PIT 海盗,SD 教士,SEA 水手,SF 巨人,STL 红雀,TB 光芒,TEX 游骑兵,TOR 蓝鸟,WSH 国民'.split(',').map(x=>x.split(' ')));
function parseStand(d){
  return Object.fromEntries((d?.children||[]).map(c=>[c.abbreviation,(c.standings?.entries||[]).map(e=>{const s=Object.fromEntries(e.stats.map(x=>[x.name,x.value]));
    return {t:e.team.abbreviation,w:s.wins||0,l:s.losses||0,d:s.ties||0,p:s.winPercent||0,seed:s.playoffSeed||99}}).sort((x,y)=>x.seed-y.seed||y.p-x.p)]))}
function parseLeaders(d){return Object.fromEntries((d?.leaders?.categories||[]).map(c=>[c.name,(c.leaders||[]).map(l=>({n:l.athlete?.displayName||'',t:l.team?.abbreviation||'',v:l.value,p:typeof PUB!=='undefined'&&PUB?'':l.athlete?.headshot?.href||''}))]))}
const Rank=(()=>{
  const BOARDS={NFL:[['美联','AFC'],['国联','NFC'],['传球榜','passingYards','码数'],['冲球榜','rushingYards','码数'],['接球榜','receivingYards','码数'],['擒杀榜','sacks','次数']],
    MLB:[['美联','AL'],['国联','NL'],['打击率','avg','打击率'],['全垒打','homeRuns','支数'],['防御率','ERA','防御率']]};
  const D={NFL:{},MLB:{}},$=i=>document.getElementById(i);let lg='NFL',tab=0,full=false,on=false,busy={};
  const name=t=>lg==='NFL'?nm(abbr(t)):MLB[t]||esc(t),mark=t=>logo(lg.toLowerCase(),lg==='NFL'?abbr(t):t,on);
  const fmt=(k,v)=>k==='avg'?v.toFixed(3).replace(/^0/,''):k==='ERA'?v.toFixed(2):String(Math.round(v*10)/10);
  let hook=()=>{};
  function draw(){hook();
    const B=BOARDS[lg],[,key,unit]=B[tab],rows=D[lg][key];
    $('rk-lg').innerHTML=Object.keys(BOARDS).map(k=>`<button type="button" data-lg="${k}" aria-pressed="${k===lg}">${k}</button>`).join('');
    $('rk-tab').innerHTML=B.map((b,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===tab}">${b[0]}</button>`).join('');
    if(!rows?.length){$('rk').innerHTML=`<p class="tip">${busy[lg]?'正在读取排行…':'没能读取这份排行，请检查网络后点右上角“刷新”。'}</p>`;$('rk-more').hidden=true;return}
    const l=full?rows:rows.slice(0,8),ties=!unit&&lg==='NFL';
    $('rk').innerHTML=unit?`<table class="rk"><thead><tr><th scope="col" colspan="2">球员</th><th scope="col">球队</th><th scope="col">${unit}</th></tr></thead><tbody>${l.map((r,i)=>`<tr class="${i<3?'top':''}"><td>${i+1}</td><td>${esc(r.n)}</td><td>${name(r.t)}</td><td>${fmt(key,r.v)}</td></tr>`).join('')}</tbody></table>`
      :`<table class="rk"><thead><tr><th scope="col" colspan="2">球队</th><th scope="col">胜</th><th scope="col">负</th>${ties?'<th scope="col">平</th>':''}<th scope="col">胜率</th></tr></thead><tbody>${l.map((r,i)=>`<tr class="${i<3?'top':''}"><td>${i+1}</td><td><span class="tm">${mark(r.t)}${name(r.t)}</span></td><td>${r.w}</td><td>${r.l}</td>${ties?`<td>${r.d}</td>`:''}<td>${(r.p*100).toFixed(1)}</td></tr>`).join('')}</tbody></table>`;
    $('rk-note').textContent=lg==='MLB'?'2026 赛季最终数据':unit?'本赛季常规赛':'按季后赛排位，每联前 7 名晋级';
    $('rk-more').hidden=rows.length<=8;$('rk-more').textContent=full?'收起':'查看完整榜单'}
  function init(){
    $('rk-lg').onclick=e=>{const b=e.target.closest('button');if(!b)return;lg=b.dataset.lg;tab=0;full=document.body.dataset.view!=='home';draw();$('rk-lg').querySelector(`[data-lg=${lg}]`).focus()};
    $('rk-tab').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=+b.dataset.tab;full=document.body.dataset.view!=='home';draw();$('rk-tab').children[tab].focus()};
    $('rk-more').onclick=()=>{full=!full;draw()}}
  // 联网失败时用打包的 NFL 战绩兜底
  function base(stand){if(D.NFL.live)return;for(const c of ['AFC','NFC'])D.NFL[c]=stand.filter(s=>s.conf===c).map(s=>{const w=+s.wins,l=+s.losses,d=+s.ties;return {t:s.team,w,l,d,p:w+l+d?(w+d/2)/(w+l+d):0,seed:+s.seed||99}}).sort((x,y)=>x.seed-y.seed||y.p-x.p);draw()}
  async function load(){on=true;busy={NFL:true,MLB:true};draw();
    await Promise.all([['NFL','football/nfl'],['MLB','baseball/mlb']].map(async([k,path])=>{
      const [s,l]=await Promise.allSettled([getJSON(`v2/sports/${path}/standings`),getJSON(`site/v3/sports/${path}/leaders`)]);
      if(s.value){const p=parseStand(s.value);if(k==='MLB')Object.values(p).forEach(x=>x.sort((a,b)=>b.p-a.p));if(Object.values(p).some(x=>x.length)){Object.assign(D[k],p);D[k].live=true}}
      if(l.value)Object.assign(D[k],parseLeaders(l.value));busy[k]=false;draw()}))}
  // 排行栏目默认展开完整榜单；首页侧栏只显示前 8 名
  function mode(k,all){if(k&&k!==lg){lg=k;tab=0}full=all;draw()}
  return {init,load,base,mode,fmt,top:(k,c)=>D[k][c]||[],busy:k=>!!busy[k],watch:f=>{hook=f}}})();
async function getJSON(p){const r=await fetch(ESPN+p,{cache:'no-cache',signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
const getBoard=async q=>parseBoard(await getJSON('site/v2/sports/football/nfl/scoreboard'+(q||'')));
if(typeof module!=='undefined')module.exports={parseBoard,overlay,parseStand,parseLeaders,watch,ROOM};
