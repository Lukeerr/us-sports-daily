const as=require('assert'),d=process.argv[2];const L=require(d+'/live.js');global.overlay=L.overlay;const a=require(d+'/app.js');global.window={};require(d+'/snapshot.js');
const ev=(id,ty,wk,date,A,H,x,y,state,per,name)=>({id,date,season:{type:ty},week:{number:wk},competitions:[{status:{period:per,displayClock:'5:20',type:{state,name:name||'S',completed:state==='post'}},competitors:[{homeAway:'home',score:''+y,team:{abbreviation:H}},{homeAway:'away',score:''+x,team:{abbreviation:A}}]}]});
const B=L.parseBoard({events:[ev('401873140',2,16,'2026-12-25T01:15Z','HOU','PHI',10,7,'in',2),ev('x1',2,16,'2026-12-26T01:15Z','LAR','SEA',30,27,'post',5),ev('p1',3,1,'2027-01-10T01:15Z','WSH','DAL',0,0,'pre',0),ev('pb',3,4,'2027-02-01T01:15Z','AFC','NFC',0,0,'pre',0)]});
as.equal(B.length,3);const D0=a.build(SNAPg(),window.SNAP.standings),D=a.build(SNAPg(),window.SNAP.standings,B);function SNAPg(){return window.SNAP.games}
as.equal(D.done.length,D0.done.length+1);const g=D.games.find(g=>g.a==='LA'&&g.h==='SEA'&&g.week===16);as(g.ot&&g.as===30);as(D.games.find(g=>g.a==='HOU'&&g.h==='PHI').live.as===10);
as.equal(D.games.filter(g=>g.type==='WC').length,1);as.equal(D.games.length,D0.games.length+1);
// 每场常规赛的腾讯编号
const miss=D0.games.filter(g=>g.type==='REG'&&!L.ROOM[g.a+'-'+g.h]);console.log('无直播编号',miss.length,miss.map(g=>g.week+g.a+'-'+g.h).slice(0,24).join(' '));
as.equal(L.watch(D0.games.find(g=>g.a==='NE'&&g.h==='KC')).url,'https://sports.qq.com/kbsweb/game.htm?mid=100005:2105226311');console.log('ok2');
