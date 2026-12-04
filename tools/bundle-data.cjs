// Normalize the existing offline archive. Uses local files only.
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,'app',name+'.js'),'utf8').split(/=(.*)/s)[1].trim().replace(/;$/,''));
const archive=read('archive');
const {seeds,teams,snapshot}=read('event');
const days=snapshot.days;
const singapore={
  id:'singapore',title:'PGL Major Singapore',year:2026,city:'新加坡',cityEn:'Singapore',teams,
  startsAt:'2026-11-24T00:00:00+08:00',endsAt:'2026-12-14T00:00:00+08:00',
  source:'https://www.hltv.org/major/matches',rulesSource:'https://www.pglesports.com/cs2/pgl-major-singapore-2026/',
  seeding:'buchholz',series:'deciders',allBo3:[3],thirdPlace:true,finalBo:5,
  stages:[
    {kind:'swiss',seeds:seeds[0],rounds:[days[0].slice(0,8),days[0].slice(8,16),...days.slice(1,4)]},
    {kind:'swiss',seeds:seeds[1],rounds:[days[4].slice(0,8),days[4].slice(8,16),...days.slice(5,8)]},
    {kind:'swiss',seeds:seeds[2],rounds:days.slice(8,13)},
  ],
  playoffs:[[...days[13],...days[14]],days[15],days[16]],
};
for(const e of archive) {
  e.seeding=['atlanta','krakow','boston'].includes(e.id)?'draw':
    e.id==='london'?'london':['katowice19','berlin'].includes(e.id)?'elo':'buchholz';
  e.series=e.seeding==='draw'?'single':e.id==='london'?'last':'deciders';
  e.allBo3=e.id==='cologne'?[3]:[];
}
const meta={schemaVersion:1,version:1,generatedAt:snapshot.date,source:'Bundled historical archive'};
fs.writeFileSync(path.join(root,'app','bundled.js'),'window.ELTV_BUNDLE = '+JSON.stringify({...meta,events:[singapore,...archive]})+';\n');
fs.writeFileSync(path.join(root,'data','preview-snapshot.json'),JSON.stringify({...meta,source:'Bundled Singapore snapshot',events:[singapore]},null,2)+'\n');
