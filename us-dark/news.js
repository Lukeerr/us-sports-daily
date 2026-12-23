// 新闻：读取 ESPN 公开的新闻列表，只显示标题、摘要和配图，点开跳到 ESPN 原文。
function parseNews(d){const https=u=>/^https:\/\//.test(u||'')?u:'';
  return (d?.articles||[]).map(a=>({id:'n'+a.id,h:a.headline||'',d:HOSTED||PUB?'':a.description||'',by:a.byline||'',video:a.type==='Media',t:Date.parse(a.published),url:https(a.links?.web?.href),img:PUB?'':https([...(a.images||[])].sort((x,y)=>(y.width||0)-(x.width||0))[0]?.url)})).filter(a=>a.h&&a.url&&a.t).sort((x,y)=>y.t-x.t)}
const News={NFL:[],MLB:[],async load(lg){const l=parseNews(await getJSON(`site/v2/sports/${lg==='MLB'?'baseball/mlb':'football/nfl'}/news?limit=50`));if(l.length)this[lg]=l;return l}};
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+'分钟前':m<1440?Math.floor(m/60)+'小时前':Math.floor(m/1440)+'天前'};
if(typeof module!=='undefined')module.exports={parseNews};
