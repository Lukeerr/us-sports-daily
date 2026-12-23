const as=require('assert'),{parseBox}=require(process.argv[2]+'/gamephoto.js');
const side=(homeAway,id,s)=>({homeAway,linescores:s.map(x=>({displayValue:''+x})),record:[{type:'home',summary:'1-1'},{type:'total',summary:'9-5'}],team:{id}});
const cat=(name,keys,rows,totals)=>({name,keys,totals,athletes:rows.map(([id,...stats])=>({position:{abbreviation:'QB'},athlete:{id,displayName:'P'+id},stats}))});
const d={gameInfo:{venue:{fullName:'Test Field'},attendance:73418,gameDuration:'3:05'},header:{competitions:[{competitors:[side('home','2',[7,7]),side('away','1',[3,10])]}]},
  boxscore:{teams:[{team:{id:'1'},homeAway:'away',statistics:[]},{team:{id:'2'},homeAway:'home',statistics:[]}],players:[{team:{id:'1'},statistics:[cat('rushing',['rushingAttempts','rushingYards'],[['5','10','40'],['6','3','9']],['13','49'])]},{team:{id:'2'},statistics:[cat('rushing',['rushingAttempts','rushingYards'],[],[])]}]}};
const b=parseBox(d);
as.deepEqual(b.info,{venue:'Test Field',crowd:73418,dur:'3:05',rec:{home:'9-5',away:'9-5'}});
as.deepEqual(b.tot,{away:{rushing:{rushingAttempts:'13',rushingYards:'49'}},home:{}});
as.equal(b.players.away[0].pos,'QB');as.equal(b.players.away[1].s.rushing.rushingYards,'9');as.deepEqual(b.line.away,[3,10]);
delete d.gameInfo;as.equal(parseBox(d).info.venue,'');console.log('box ok');
