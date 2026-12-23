// 单场比赛数据：按比赛编号读取 ESPN 比赛页的公开数据，整理出现场图地址、逐节得分、球队统计和球员统计。
// 图片只显示、不保存，版权归 ESPN 及原图片社所有，仅供作业展示，请勿公开发布或商用。
// HOSTED：放在 github.io 上，照常联网。PUB：网址加 ?public 时，不显示 ESPN 的照片、头像、新闻图和联盟队标。
const HOSTED=typeof location!=='undefined'&&/\.github\.io$/.test(location.hostname);
const PUB=typeof location!=='undefined'&&/[?&]public\b/.test(location.search);
function parseBox(d){
  const comp=d.header?.competitions?.[0],b=d.boxscore;if(!comp||!b?.teams?.length||!b.players?.length)return null;
  const side={},out={line:{},team:{},players:{away:[],home:[]},tot:{away:{},home:{}}};
  const gi=d.gameInfo||{};out.info={venue:gi.venue?.fullName||'',crowd:gi.attendance||0,dur:gi.gameDuration||'',rec:Object.fromEntries(comp.competitors.map(c=>[c.homeAway,c.record?.find(r=>r.type==='total')?.summary||'']))};
  for(const c of comp.competitors)out.line[c.homeAway]=(c.linescores||[]).map(l=>+l.displayValue||0);
  const mlb=b.teams.some(t=>t.statistics?.some(s=>s.stats)),KEEP='batting.hits batting.homeRuns batting.walks batting.strikeouts batting.runnersLeftOnBase batting.stolenBases batting.avg batting.OPS pitching.pitches'.split(' ');
  if(mlb){out.rhe={};for(const c of comp.competitors)out.rhe[c.homeAway]=[c.hits??0,c.errors??0]}
  for(const t of b.teams){side[t.team.id]=t.homeAway;out.team[t.homeAway]=Object.fromEntries(mlb?(t.statistics||[]).flatMap(s=>(s.stats||[]).map(x=>[s.name+'.'+x.name,x.displayValue])).filter(x=>KEEP.includes(x[0])):(t.statistics||[]).map(s=>[s.name,s.displayValue]))}
  for(const p of b.players){const list=out.players[side[p.team.id]];if(!list)continue;
    for(const s of p.statistics||[]){if(s.totals?.length&&s.keys)out.tot[side[p.team.id]][s.name||s.type]=Object.fromEntries(s.keys.map((k,i)=>[k,s.totals[i]]));for(const x of s.athletes||[]){
      const a=x.athlete;if(!a?.id||!x.stats?.length)continue;
      let e=list.find(q=>q.id===a.id);if(!e)list.push(e={id:a.id,name:a.displayName,no:a.jersey||'',pic:PUB?'':a.headshot?.href||'',pos:x.position?.abbreviation||'',s:{}});
      e.s[s.name||s.type]=Object.fromEntries(s.keys.map((k,i)=>[k,x.stats[i]]))}}}
  return out.team.away&&out.team.home?out:null}
const GamePhotos=(()=>{
  const API='https://site.api.espn.com/apis/site/v2/sports/',KEY=PUB?'kq-game-pub-v2':'kq-game-v4',path=id=>id[0]==='m'?'baseball/mlb/summary?event='+id.slice(1):'football/nfl/summary?event='+id;
  let cache={};try{cache=JSON.parse(localStorage.getItem(KEY))||{};localStorage.removeItem('kq-game-photos-v1');localStorage.removeItem('kq-game-v2');localStorage.removeItem('kq-game-v3')}catch{}
  const https=u=>/^https:\/\//.test(u||''),wait={};
  async function load(id){
    const r=await fetch(API+path(id),{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);
    const d=await r.json(),seen=new Set;
    const list=[...(d.article?.images||[]).slice(0,1).map(i=>({src:i.url,text:i.name||i.caption||'',by:i.credit||''})),
      ...(d.videos||[]).map(v=>({src:v.thumbnail,text:v.headline||'',by:''}))]
      .filter(p=>https(p.src)&&!seen.has(p.text)&&seen.add(p.text));
    // “全场集锦”的封面常是远景转播画面，排到最后
    const wide=p=>/game highlights/i.test(p.text)?1:0;
    const out={photos:PUB?[]:list.sort((a,b)=>wide(a)-wide(b)).slice(0,5),box:parseBox(d)};
    if((out.photos.length||PUB)&&out.box&&d.header.competitions[0].status?.type?.completed){cache[id]=out;const ids=Object.keys(cache);if(ids.length>80)delete cache[ids[0]];
      try{localStorage.setItem(KEY,JSON.stringify(cache))}catch{}}
    return out}
  const all=id=>!id?Promise.resolve({photos:[],box:null}):cache[id]?Promise.resolve(cache[id]):wait[id]??=load(id).finally(()=>delete wait[id]);
  return {get:async id=>(await all(id)).photos,box:async id=>(await all(id)).box};
})();
if(typeof module!=='undefined')module.exports={parseBox};
