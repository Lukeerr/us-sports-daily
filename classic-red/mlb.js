// MLB：读取 ESPN 比分板，整理成与 NFL 相同的比赛格式；球队代码加 m: 前缀，避免与 NFL 重名。
const MCOL=Object.fromEntries('ARI a71930,ATL ce1141,BAL df4601,BOS bd3039,CHC 0e3386,CHW 27251f,CIN c6011f,CLE 0c2340,COL 333366,DET 0c2340,HOU 002d62,KC 004687,LAA ba0021,LAD 005a9c,MIA 0077a8,MIL 12284b,MIN 002b5c,NYM 002d72,NYY 1c2841,ATH 003831,PHI e81828,PIT 8a6a00,SD 2f241d,SEA 005c5c,SF c2410c,STL c41e3a,TB 2f6fb5,TEX 003278,TOR 134a8e,WSH ab0003'.split(',').map(x=>x.split(' ')));
const MROUND={ALWC:'美联外卡赛',NLWC:'国联外卡赛',ALDS:'美联分区赛',NLDS:'国联分区赛',ALCS:'美联冠军赛',NLCS:'国联冠军赛',WS:'世界大赛'};
const mstage=s=>{const m=/^(\w+?)(?:\.(\d))?$/.exec(s.replace('World Series','WS').replace(' - Game ','.')),r=m&&MROUND[m[1]];return r?r+(m[2]?` 第${m[2]}场`:''):''};
const mgame=(id,t,a,as,h,hs,round,inn)=>({lg:'MLB',id:'m'+id,espn:'m'+id,type:'MLB',week:0,t,a:'m:'+a,h:'m:'+h,as,hs,ot:inn>9,round,aq:'',hq:'',st:'',tbd:false});
// 离线备用：2026 季后赛赛果
const MSNAP=`907973 10-02T00:00 PHI 2 ATL 6 NLWC.3 9|907990 10-03T17:00 CHW 3 CLE 0 ALDS.1 9|908007 10-03T20:00 ATL 3 LAD 5 NLDS.1 9|907985 10-03T22:30 NYY 0 TB 1 ALDS.1 9|908002 10-04T00:30 SD 2 MIL 3 NLDS.1 9|908003 10-04T20:00 SD 3 MIL 4 NLDS.2 9|908014 10-05T00:00 ATL 3 LAD 2 NLDS.2 9|907991 10-05T21:00 CHW 4 CLE 3 ALDS.2 9|907986 10-06T00:00 NYY 2 TB 5 ALDS.2 9|908015 10-06T22:00 LAD 3 ATL 1 NLDS.3 9|908004 10-07T01:30 MIL 3 SD 4 NLDS.3 9|907992 10-07T20:00 CLE 9 CHW 3 ALDS.3 9|908016 10-07T22:00 LAD 4 ATL 1 NLDS.4 9|907987 10-08T00:00 TB 4 NYY 3 ALDS.3 9|908005 10-08T02:00 MIL 3 SD 1 NLDS.4 9|907993 10-09T00:00 CLE 9 CHW 5 ALDS.4 9|907994 10-11T00:00 CHW 0 CLE 2 ALDS.5 9|908030 10-12T00:00 LAD 1 MIL 2 NLCS.1 9|908031 10-12T21:00 LAD 4 MIL 7 NLCS.2 9|908023 10-13T00:00 CLE 7 TB 3 ALCS.1 9|908024 10-14T00:00 CLE 1 TB 3 ALCS.2 9|908032 10-15T00:00 MIL 6 LAD 2 NLCS.3 9|908025 10-15T17:00 TB 2 CLE 3 ALCS.3 9|908033 10-16T00:00 MIL 6 LAD 4 NLCS.4 9|908027 10-18T00:00 TB 7 CLE 3 ALCS.4 9|930515 10-18T21:00 TB 3 CLE 1 ALCS.5 9|908028 10-20T00:00 CLE 3 TB 7 ALCS.6 9|908042 10-24T00:00 TB 2 MIL 3 WS.1 9|908043 10-25T00:00 TB 4 MIL 5 WS.2 9|908044 10-27T00:00 MIL 10 TB 1 WS.3 9|908045 10-28T00:00 MIL 3 TB 4 WS.4 12|908046 10-29T00:00 MIL 4 TB 1 WS.5 9`.split('|').map(l=>{const [id,d,a,x,h,y,r,n]=l.split(' ');return mgame('401'+id,Date.parse(`2026-${d}Z`),a,+x,h,+y,mstage(r),+n)});
function parseMLB(d){
  return (d?.events||[]).flatMap(e=>{const c=e.competitions?.[0],st=c?.status||e.status,f=s=>c?.competitors?.find(x=>x.homeAway===s),a=f('away'),h=f('home');
    if(!a||!h||!st||!MLB[a.team.abbreviation]||!MLB[h.team.abbreviation]||/POSTPONED|CANCELED|SUSPENDED/.test(st.type.name))return [];
    const s=st.type.state,g=mgame(e.id,Date.parse(e.date),a.team.abbreviation,null,h.team.abbreviation,null,mstage(c.notes?.[0]?.headline||'')||(e.season?.type===1?'春训':'常规赛'),st.period||0);
    if(s==='in')g.live={as:+a.score||0,hs:+h.score||0,period:st.period,clock:'',name:'MLB'};else if(st.type.completed){g.as=+a.score||0;g.hs=+h.score||0}
    g.tbd=c.timeValid===false;return [g]})}
// 从本月往前找，直到有打完的比赛；同时带上下个月的赛程
async function loadMLB(){
  const now=new Date,ym=k=>{const d=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+k,1));return d.toISOString().slice(0,7).replace('-','')};
  const get=async k=>parseMLB(await getJSON(`site/v2/sports/baseball/mlb/scoreboard?dates=${ym(k)}&limit=500`));
  let all=(await Promise.all([get(0),get(1)])).flat();
  for(let k=-1;k>-6&&all.filter(g=>g.hs!=null).length<12;k--)all.push(...await get(k));
  all=[...new Map(all.map(g=>[g.id,g])).values()].sort((x,y)=>x.t-y.t);
  if(!all.length)throw Error('没有 MLB 比赛');return all}
if(typeof module!=='undefined')module.exports={parseMLB,MSNAP,mstage};
