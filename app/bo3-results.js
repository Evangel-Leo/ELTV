(function(root,factory){
  if(typeof module==='object') module.exports=factory(require('./data.js'),require('./engine.js'));
  else root.ELTVBO3=factory(root.ELTVData,root.Major);
})(this,function(data,engine){
  'use strict';
  const tournamentId=4226;
  const article='https://bo3.gg/tournaments/pgl-major-singapore-2026';
  const url='https://api.bo3.gg/api/v1/matches?'+new URLSearchParams({
    scope:'widget-matches','page[limit]':'100',sort:'-start_date',
    'filter[matches.status][in]':'finished','filter[matches.discipline_id][eq]':'1',
    'filter[matches.tournament_id][eq]':String(tournamentId),with:'teams,tournament',
  });
  const stages=[
    [3,Date.parse('2026-12-02T00:00:00+08:00'),Date.parse('2026-12-07T00:00:00+08:00')],
    [4,Date.parse('2026-12-10T00:00:00+08:00'),Date.parse('2026-12-14T00:00:00+08:00')],
  ];
  const spelling=name=>String(name??'').normalize('NFKD').toLowerCase()
    .replace(/\b(team|esports|gaming)\b/g,'').replace(/[^a-z0-9]/g,'');
  const aliases={'theone':'1WIN','bb':'BB','betboomteam':'BB','pv':'PVI','pvision':'PVI','gosh':'BC'};

  function overlay(raw,bundle,previous,now=Date.now()){
    const {results}=data.parse(raw);
    if(!Array.isArray(results)||!results.length||results.length>100||
        results.some(match=>match?.tournament?.id!==tournamentId||match.discipline_id!==1)){
      throw Error('Unrecognized BO3.gg tournament response');
    }
    const seed=previous?.events.find(event=>event.id==='singapore')||bundle.events.find(event=>event.id==='singapore');
    const event=JSON.parse(JSON.stringify(seed));
    const names=new Map();
    for(const [id,team] of Object.entries(event.teams)){
      for(const name of [id,team.name]){
        const key=spelling(name);
        names.set(key,names.has(key)&&names.get(key)!==id?null:id);
      }
    }
    const teamId=team=>{
      const name=spelling(team?.name);
      return names.get(name)||Object.prototype.hasOwnProperty.call(aliases,name)&&aliases[name];
    };
    let count=0;
    let updated=Date.parse(previous?.generatedAt||bundle.generatedAt);
    for(const record of [...results].sort((a,b)=>Date.parse(a.end_date)-Date.parse(b.end_date))){
      const start=Date.parse(record.start_date),end=Date.parse(record.end_date);
      const window=stages.find(([,from,until])=>from<=start&&end<until);
      if(record.status!=='finished'||!window||end<start||end>now+30000||![1,3,5].includes(record.bo_type)) continue;
      const stage=window[0];
      const ids=[teamId(record.team1),teamId(record.team2)];
      if(ids.some(id=>!id)||ids[0]===ids[1]||!Number.isSafeInteger(record.team1_id)||
          !Number.isSafeInteger(record.team2_id)||record.team1_id===record.team2_id||
          record.team1?.id!==record.team1_id||record.team2?.id!==record.team2_id) continue;
      const scores=[record.team1_score,record.team2_score];
      const wins=(record.bo_type+1)/2;
      if(!scores.every(score=>Number.isInteger(score)&&score>=0&&score<=wins)||
          Math.max(...scores)!==wins||scores[0]===scores[1]||
          record.winner_team_id!==(scores[0]>scores[1]?record.team1_id:record.team2_id)) continue;
      const rounds=engine.build(event,{}, {verifyPairing:true}).stages[stage-1]?.rounds||[];
      const matches=rounds.flatMap(round=>round.matches.filter(match=>match.a&&match.b&&
        (match.a===ids[0]&&match.b===ids[1]||match.a===ids[1]&&match.b===ids[0])));
      if(matches.length!==1||matches[0].ruleBo!==record.bo_type) continue;
      const [match]=matches;
      if(match.realWinner){
        // Keep a previously verified final if an upstream correction disagrees.
        if(match.realWinner===ids[scores[0]>scores[1]?0:1]) count++;
        continue;
      }
      const rows=stage===4?event.playoffs[match.r-1]:event.stages[stage-1].rounds[match.r-1];
      const index=rows.findIndex(([a,b])=>data.key(stage,match.r,a,b)===match.id);
      const row=[...ids,...scores,record.bo_type];
      const before=rows.slice();
      if(index<0){
        // Quarterfinal input also defines bracket order. Preserve generated pairing order.
        if(stage===4&&match.r===1){
          const order=rounds[0].matches.map((fixture,i)=>[fixture.id,i]);
          const indices=new Map(order);
          rows.push(row);
          rows.sort((a,b)=>indices.get(data.key(stage,match.r,a[0],a[1]))-indices.get(data.key(stage,match.r,b[0],b[1])));
        }else rows.push(row);
      }else rows[index]=row;
      const nextTime=Math.max(updated,end);
      try{
        data.validate({schemaVersion:1,version:nextTime,generatedAt:new Date(nextTime).toISOString(),
          source:'BO3.gg',events:[event]},bundle,null);
      }catch{
        rows.splice(0,rows.length,...before);
        continue;
      }
      count++;
      updated=nextTime;
    }
    if(!count&&!previous) throw Error('BO3.gg has no verified outcomes for this event');
    event.scoreSource=article;
    const unchanged=previous&&JSON.stringify(event)===JSON.stringify(seed);
    if(unchanged) return previous;
    return {schemaVersion:1,version:Math.max(updated, (previous?.version||0)+1),
      generatedAt:new Date(updated).toISOString(),source:'BO3.gg',events:[event]};
  }

  return {url,article,overlay};
});
