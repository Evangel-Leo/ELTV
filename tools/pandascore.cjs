const fs=require('node:fs');
const D=require('../app/data.js');
const E=require('../app/engine.js');
const {fetchFromSource,publish,bundled}=require('./update-data.cjs');

const nameKey=value=>String(value??'').normalize('NFKD').toLowerCase()
  .replace(/\b(team|gaming|esports)\b/g,'').replace(/[^a-z0-9]/g,'');
const builtInAliases={'theone':'1WIN','bb':'BB','betboomteam':'BB','pvision':'PVI','gosh':'BC','future':'FUT'};

function importCompleted(base,groups,aliases={}){
  const event=JSON.parse(JSON.stringify(base));
  const names=new Map();
  for(const [id,team] of Object.entries(event.teams)){
    for(const label of [id,team.name]) {
      const key=nameKey(label);
      names.set(key,names.has(key)&&names.get(key)!==id?null:id);
    }
  }
  for(const [alias,id] of Object.entries({...builtInAliases,...aliases})){
    if(event.teams[id]) names.set(nameKey(alias),id);
  }
  const candidates=[];
  for(const {stage,tournamentId,rows} of groups){
    if(!Array.isArray(rows)||rows.length>100||event.stages[stage-1]?.kind!=='swiss') throw Error('Invalid PandaScore tournament batch');
    for(const match of rows){
      if((match.tournament_id??match.tournament?.id)!==tournamentId||match.status!=='finished'||
          match.forfeit||match.draw||!Number.isSafeInteger(match.id)||match.id<=0||
          ![1,3,5].includes(match.number_of_games)||match.opponents?.length!==2||match.results?.length!==2||
          !Number.isFinite(Date.parse(match.end_at))||
          Date.parse(match.end_at)<Date.parse(event.startsAt)||Date.parse(match.end_at)>=Date.parse(event.endsAt)) continue;
      const opponents=match.opponents.map(entry=>entry.opponent);
      const ids=opponents.map(item=>names.get(nameKey(item?.name)));
      if(ids.some(id=>!id)||ids[0]===ids[1]||!opponents.every(team=>Number.isSafeInteger(team?.id))||
          opponents[0].id===opponents[1].id) continue;
      const score=opponents.map(item=>match.results.find(row=>row.team_id===item.id)?.score);
      const target=(match.number_of_games+1)/2;
      if(!score.every(value=>Number.isInteger(value)&&value>=0&&value<=target)||Math.max(...score)!==target||
          score[0]===score[1]||(match.winner_id??match.winner?.id)!==opponents[score[0]>score[1]?0:1].id) continue;
      candidates.push({stage,id:String(match.id),teams:ids,score,bestOf:match.number_of_games,endedAt:Date.parse(match.end_at)});
    }
  }
  candidates.sort((a,b)=>a.endedAt-b.endedAt);
  event.schedule||={};
  for(const candidate of candidates){
    const {stage,id,teams,score,bestOf}=candidate;
    const rounds=E.build(event,{}, {verifyPairing:true}).stages[stage-1]?.rounds||[];
    const pair=teams.slice().sort().join(':');
    const matching=rounds.flatMap(round=>round.matches.filter(match=>[match.a,match.b].sort().join(':')===pair));
    // Refuse unknown and ambiguous pairs, including rematches without a publisher fixture id.
    if(matching.length!==1) continue;
    const [fixture]=matching;
    if(fixture.realWinner||fixture.ruleBo!==bestOf||
        Object.values(event.schedule).some(slot=>slot.externalId===id)) continue;
    const fixtures=event.stages[stage-1].rounds[fixture.r-1];
    const index=fixtures.findIndex(row=>D.key(stage,fixture.r,row[0],row[1])===fixture.id);
    const row=[...teams,...score,bestOf];
    if(index<0) fixtures.push(row);
    else fixtures[index]=row;
    event.schedule[fixture.id]={...event.schedule[fixture.id],externalId:id,status:'completed'};
  }
  if(!Object.keys(event.schedule).length&&!base.schedule) delete event.schedule;
  return event;
}

async function main(){
  const token=process.env.ELTV_PANDASCORE_TOKEN;
  if(!token) throw Error('ELTV_PANDASCORE_TOKEN is required');
  const config=JSON.parse(process.env.ELTV_PANDASCORE_CONFIG||'{}');
  const {eventId,tournaments,aliases}=config;
  const baseEvent=bundled.events.find(event=>event.id===eventId);
  const entries=Object.entries(tournaments||{});
  if(!baseEvent||!entries.length||entries.some(([stage,id])=>
    !/^[1-5]$/.test(stage)||baseEvent.stages[Number(stage)-1]?.kind!=='swiss'||
    !Number.isSafeInteger(id)||id<=0)||new Set(Object.values(tournaments)).size!==entries.length){
    throw Error('PandaScore config needs a bundled event and distinct tournament ids by Swiss stage');
  }
  const output=process.argv[2]||'data/published/current.json';
  const previous=fs.existsSync(output)?D.parse(fs.readFileSync(output,'utf8')):null;
  const base=previous?.events.find(event=>event.id===eventId)||baseEvent;
  const groups=[];
  for(const [stage,tournamentId] of entries){
    const url=new URL('https://api.pandascore.co/csgo/matches/past');
    url.search=new URLSearchParams({'filter[tournament_id]':String(tournamentId),'page[size]':'100'});
    const rows=await fetchFromSource(url.href,token);
    if(!Array.isArray(rows)||rows.length>=100||rows.some(row=>(row.tournament_id??row.tournament?.id)!==tournamentId)){
      throw Error('Invalid, unscoped or truncated PandaScore response');
    }
    groups.push({stage:Number(stage),tournamentId,rows});
  }
  const event=importCompleted(base,groups,aliases);
  if(JSON.stringify(event)===JSON.stringify(base)&&!previous){
    throw Error('No verified new final score from PandaScore');
  }
  const events=(previous?.events||[]).filter(existing=>existing.id!==eventId).concat(event);
  const changed=publish({schemaVersion:1,source:'PandaScore / ELTV',generatedAt:new Date().toISOString(),events},output);
  console.log(changed?'Published validated PandaScore finals.':'No new verified finals.');
}

if(require.main===module) main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={importCompleted};
