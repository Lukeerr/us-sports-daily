const a=require(process.argv[2]+'/app.js'),fs=require('fs'),as=require('assert');global.window={};require(process.argv[2]+'/snapshot.js');
const D=a.build(window.SNAP.games,window.SNAP.standings);
// 战绩与官方数据逐队核对
for(const s of D.stand){const r=a.record(D,s.team,Infinity);as.deepEqual([r.w,r.l,r.d],[+s.wins,+s.losses,+s.ties],s.team)}
as.equal(a.bj(a.etToUtc('2026-09-13','13:00')).slice(0,16),'2026-09-14T01:00');
as.equal(a.bj(a.etToUtc('2026-11-01','13:00')).slice(0,16),'2026-11-02T02:00');
as.equal(a.bj(a.etToUtc('2026-12-21','20:15')).slice(0,16),'2026-12-22T09:15');
for(const d of D.days.slice(-3)){const g=D.done.filter(x=>a.dayOf(x.t)===d),l=a.lead(D,g);console.log(d,g.length,a.nm(l.a),l.as,l.hs,a.nm(l.h),a.facts(D,g))}
console.log('data ok',D.done.length)
