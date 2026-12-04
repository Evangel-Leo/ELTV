const test=require('node:test');
const assert=require('node:assert/strict');
const {repository}=require('../app/providers.js');
const {parse}=require('../app/live-score.js');
const {retryDelay}=require('../app/sync.js');
const D=require('../app/data.js');
const {bundled}=require('../tools/update-data.cjs');
const {importCompleted}=require('../tools/pandascore.cjs');
const BO3=require('../app/bo3-results.js');
const snapshot=require('../data/preview-snapshot.json');
const release=()=>structuredClone(snapshot);
const primary='https://example.test/primary.json';
const wiki='https://example.test/wiki.html';
const round=e=>e.stages[2].rounds[2];
const firstOpen=e=>round(e).find(row=>row.length===2);
const fixtureScore=(e,a,b)=>round(e).find(r=>r.includes(a)&&r.includes(b)).slice(2,4);

test('two sources keep independent caches and lower priority only fills missing results',()=>{
  const storage=new Map();
  const local={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
  const repo=repository(bundled,local);
  const good=release(), secondary=release();
  const shared=firstOpen(good.events[0]);
  const [a,b]=shared;
  shared.push(2,0);
  firstOpen(secondary.events[0]).push(0,2);
  const next=firstOpen(secondary.events[0]);
  const [c,d]=next;
  next.push(0,2);
  repo.accept(JSON.stringify(good),primary);
  repo.accept(JSON.stringify(secondary),wiki);
  assert.throws(()=>repo.accept('{',primary));
  const recovered=repository(bundled,local);
  assert.ok(recovered.cached(primary)&&recovered.cached(wiki));
  const event=recovered.catalogue([primary,wiki]).find(e=>e.id==='singapore');
  assert.deepEqual(fixtureScore(event,a,b),[2,0]);
  assert.deepEqual(fixtureScore(event,c,d),[0,2]);
});

test('a final must belong to the configured tournament and agree with results and winner',()=>{
  const base=release().events[0];
  const [a,b]=firstOpen(base);
  const row={
    id:12345,tournament_id:5678,status:'finished',number_of_games:3,winner_id:42,
    end_at:'2026-12-04T14:45:00Z',
    opponents:[{opponent:{id:42,name:base.teams[a].name}},{opponent:{id:43,name:base.teams[b].name}}],
    results:[{team_id:43,score:0},{team_id:42,score:2}],
  };
  const update=rows=>importCompleted(base,[{stage:3,tournamentId:5678,rows}]);
  for(const ignored of [{status:'running'},{winner_id:43},{tournament_id:9000},{forfeit:true},
    {results:[{team_id:42,score:1},{team_id:43,score:0}]}]){
    assert.deepEqual(update([{...row,...ignored}]),base);
  }
  const next=update([row]);
  assert.deepEqual(fixtureScore(next,a,b),[2,0]);
  assert.equal(next.schedule[D.key(3,3,a,b)].status,'completed');
  D.validate({...snapshot,events:[next]},bundled,null);
});

test('live results expire and may never contain a completed series',()=>{
  const now=Date.parse('2026-12-04T15:00:00Z');
  const match={event:'singapore',stage:3,round:3,teams:['TS','FUT'],bestOf:3,series:[1,0],map:'de_dust2',roundScore:[7,4]};
  const packet={schemaVersion:1,generatedAt:new Date(now).toISOString(),matches:[match]};
  assert.equal(parse(JSON.stringify(packet),now).matches.get('singapore:3:3:FUT:TS').map,'de_dust2');
  assert.throws(()=>parse(JSON.stringify(packet),now+120000),/expired/);
  assert.throws(()=>parse(JSON.stringify({...packet,matches:[{...match,series:[2,0]}]}),now),/Invalid live match/);
  assert.equal(retryDelay('90',now),90000);
  assert.equal(retryDelay('Fri, 04 Dec 2026 15:03:00 GMT',now),180000);
});

test('BO3 accepts only verified finals for the current tournament and preserves the result on refresh',()=>{
  const base=release().events[0];
  const [a,b]=firstOpen(base);
  const one={id:21,name:base.teams[a].name},two={id:22,name:base.teams[b].name};
  const item={tournament:{id:4226},discipline_id:1,status:'finished',bo_type:3,
    start_date:'2026-12-04T10:00:00Z',end_date:'2026-12-04T15:00:00Z',
    winner_team_id:21,team1_id:21,team2_id:22,team1:one,team2:two,team1_score:2,team2_score:1};
  const at=Date.parse('2026-12-04T15:10:00Z');
  const parse=(results,previous)=>BO3.overlay(JSON.stringify({results}),bundled,previous,at);
  assert.throws(()=>parse([{...item,tournament:{id:999}}]),/tournament/);
  assert.throws(()=>parse([{...item,status:'current'}]),/no verified outcomes/);
  assert.throws(()=>parse([{...item,team1_score:1,team2_score:0}]),/no verified outcomes/);
  const updated=parse([item]);
  assert.deepEqual(fixtureScore(updated.events[0],a,b),[2,1]);
  assert.equal(updated.events[0].scoreSource,BO3.article);
  assert.equal(parse([{...item,winner_team_id:22,team1_score:1,team2_score:2}],updated),updated);
  D.validate(updated,bundled,null);
});
