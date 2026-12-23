// 自动配图：从维基百科和维基共享资源查找可自由使用的球员、球场照片，并取回作者和授权信息。
const Photos=(()=>{
  const API='https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&';
  const KEY='kq-photos-v1',DAY=864e5;
  const RULE={
    qb:{ok:/quarterback|american football/i,search:n=>`${n} American football quarterback`},
    stadium:{ok:/stadium|venue|arena/i,search:n=>`${n} stadium`}};
  let cache={};try{cache=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  const api=async p=>{const r=await fetch(API+new URLSearchParams(p),{signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json()};
  const PAGE={action:'query',prop:'pageimages|description',piprop:'name',pilicense:'free',pilimit:'50'};
  const plain=h=>new DOMParser().parseFromString(h||'','text/html').body.textContent.replace(/\s+/g,' ').trim();
  const key=s=>s.toLowerCase().replace(/\b(iii|ii|jr|sr)\b/g,'').replace(/[^a-z]/g,'');
  // 同名者很多，所以既核对词条简介，也核对姓名
  const fits=(kind,name,p)=>p.pageimage&&RULE[kind].ok.test(p.description||'')&&(kind!=='qb'||key(p.title).includes(key(name)));

  async function files(kind,names){
    const found={};
    for(let i=0;i<names.length;i+=50){
      const q=(await api({...PAGE,redirects:'1',titles:names.slice(i,i+50).join('|')})).query,step={};
      for(const x of [...(q.normalized||[]),...(q.redirects||[])])step[x.from]=x.to;
      for(const n of names.slice(i,i+50)){let t=n,k=0;while(step[t]&&k++<4)t=step[t];
        const p=(q.pages||[]).find(p=>p.title===t);if(p&&fits(kind,n,p))found[n]=p.pageimage}}
    for(const n of names.filter(n=>!found[n])){
      const q=(await api({...PAGE,generator:'search',gsrsearch:RULE[kind].search(n),gsrlimit:'4'})).query;
      const p=(q?.pages||[]).sort((a,b)=>a.index-b.index).find(p=>fits(kind,n,p));if(p)found[n]=p.pageimage}
    return found}

  async function get(kind,names){
    names=[...new Set(names.filter(Boolean))];const id=n=>kind+':'+n,now=Date.now();
    const need=names.filter(n=>!cache[id(n)]||now-cache[id(n)].at>30*DAY);
    if(need.length){
      const f=await files(kind,need),list=[...new Set(Object.values(f))],info={};
      for(let i=0;i<list.length;i+=50){
        const q=(await api({action:'query',prop:'imageinfo',iiprop:'url|extmetadata',iiurlwidth:'960',iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl',titles:list.slice(i,i+50).map(x=>'File:'+x).join('|')})).query;
        for(const p of q.pages||[]){const x=p.imageinfo?.[0],m=x?.extmetadata||{},lic=m.LicenseShortName?.value||'';
          if(x&&/^(cc|public domain|pd|no restrictions)/i.test(lic))info[p.title.slice(5).replace(/_/g,' ')]={src:x.thumburl||x.url,page:x.descriptionurl,by:plain(m.Artist?.value).slice(0,60)||'作者不详',lic}}}
      for(const n of need)cache[id(n)]={at:now,img:(f[n]&&info[f[n].replace(/_/g,' ')])||null};
      try{localStorage.setItem(KEY,JSON.stringify(cache))}catch{}}
    return Object.fromEntries(names.map(n=>[n,cache[id(n)]?.img]).filter(x=>x[1]))}
  return {get};
})();
