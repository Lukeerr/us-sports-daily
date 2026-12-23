// 战报文字：根据比分和单场统计写标题、要点和正文，总首页和两个分站共用。
const Story=(()=>{
  const extra=g=>g.lg?'延长赛':'加时';
  /* 战报列表：先用比分写一句，单场统计到了再补上球员表现 */
  function star(list){return list.map(p=>{
      if(p.s.batting||p.s.pitching){const b=p.s.batting||{},t=p.s.pitching,n=k=>+b[k]||0,q=k=>+t?.[k]||0,ip=q('fullInnings.partInnings');
        const x=t?ip*1.1+q('strikeouts')*.6-q('earnedRuns')*2:0,y=n('homeRuns')*4+n('RBIs')*2+n('hits')*1.2+n('runs')*.5;
        return x>y?{p:x,t:`${p.name} 投 ${t['fullInnings.partInnings']} 局、${q('strikeouts')} 次三振、失 ${q('runs')} 分`}:{p:y,t:`${p.name} ${n('hits')} 支安打${n('homeRuns')?`、${n('homeRuns')} 支全垒打`:''}${n('RBIs')?`、${n('RBIs')} 分打点`:''}`}}
      const a=p.s.passing,b=p.s.rushing,c=p.s.receiving,n=(o,k)=>+(o?.[k])||0;
      const o=[[n(a,'passingYards')/25+n(a,'passingTouchdowns')*4-n(a,'interceptions')*2,()=>`传球 ${a.passingYards} 码、${a.passingTouchdowns} 次达阵`],[n(b,'rushingYards')/10+n(b,'rushingTouchdowns')*6,()=>`冲球 ${b.rushingYards} 码${n(b,'rushingTouchdowns')?`、${b.rushingTouchdowns} 次达阵`:''}`],[n(c,'receivingYards')/10+n(c,'receivingTouchdowns')*6,()=>`接球 ${c.receivingYards} 码${n(c,'receivingTouchdowns')?`、${c.receivingTouchdowns} 次达阵`:''}`]].sort((x,y)=>y[0]-x[0])[0];
      return {p:o[0],t:`${p.name} ${o[0]>0?o[1]():''}`}}).filter(x=>x.p>0).sort((x,y)=>y.p-x.p)}
  const title=(data,g)=>{const W=win(g),X=lose(g),tie=!gap(g),v=g.live?(tie?'战平':'领先'):(g.ot&&!tie?extra(g):'')+verb(g);
    return `${nm(W)}${hi(g)}-${lo(g)}${v}${nm(X)}`+(g.live?`，${period(g.live)}进行中`:g.lg?'，'+g.round.replaceAll(' ',''):g.type==='REG'?`，战绩来到${record(data,W,g.t).s}`:'，'+stage(g))};
  // 标题下的四行：有单场统计时写球员表现，没有时写开赛时间和战绩
  function lines(data,g,b){
    const W=win(g),X=lose(g),k=W===g.a?'away':'home',o=k==='away'?'home':'away';
    if(b){const me=star(b.players[k]),op=star(b.players[o]),out=[me[0]&&`${nm(W)}：${me[0].t}`,me[1]&&`${nm(W)}：${me[1].t}`,op[0]&&`${nm(X)}：${op[0].t}`];
      if(b.rhe)out.push(`安打 ${nm(g.a)} ${b.rhe.away[0]} 支、${nm(g.h)} ${b.rhe.home[0]} 支，失误 ${b.rhe.away[1]} 比 ${b.rhe.home[1]}`);
      else if(b.line.away?.length)out.push(`各节得分：${nm(g.a)} ${b.line.away.join('-')}，${nm(g.h)} ${b.line.home.join('-')}`);
      return out.filter(Boolean)}
    return [`${label(dayOf(g.t))} ${clock(g.t)}，${nm(g.a)}客场对阵${nm(g.h)}`,g.type==='REG'&&!g.live?`赛后${nm(X)}战绩为 ${record(data,X,g.t).s}`:'',g.aq&&g.hq?`首发四分卫：${g.aq} 对 ${g.hq}`:'',`两队合计 ${g.as+g.hs} 分，分差 ${gap(g)} 分`].filter(Boolean)}
  // 帖子正文：比上面多写一句比赛经过
  function body(data,g,b){
    const W=win(g),X=lose(g),t=dayOf(g.t),head=`${+t.slice(5,7)}月${+t.slice(8)}日，${g.lg?'MLB '+g.round:'NFL '+stage(g).replaceAll(' ','')}，${nm(g.a)}客场对阵${nm(g.h)}。${gap(g)?`${nm(W)}${g.live?'暂时':g.ot?extra(g)+'后':''}以 ${hi(g)} 比 ${lo(g)} ${g.live?'领先':'战胜'}${nm(X)}`:`两队 ${hi(g)} 比 ${lo(g)} ${g.live?'暂时':''}战平`}。`;
    return [head,...lines(data,g,b).filter(l=>!l.includes('客场对阵')),g.type==='REG'&&!g.live?`赛后${nm(W)} ${record(data,W,g.t).s}，${nm(X)} ${record(data,X,g.t).s}。`:'',b?.info?.venue?`比赛在 ${b.info.venue} 进行${b.info.crowd?`，现场观众 ${b.info.crowd} 人`:''}。`:''].filter(Boolean)}
  return {extra,star,title,lines,body}})();
