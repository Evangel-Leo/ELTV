const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const E=require('../app/engine.js');
const D=require('../app/data.js');
const I=require('../tools/update-data.cjs');
function readBundle(){
  const world={window:{}};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/bundled.js'),'utf8'),world);
  return structuredClone(world.window.ELTV_BUNDLE);
}
const bundle=readBundle();
const remote=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/preview-snapshot.json'),'utf8'));
const duplicate=x=>JSON.parse(JSON.stringify(x));
function memory(){
  const map=new Map();
  return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
}
test('offline archive replays every published match and podium independently for each edition',()=>{
  assert.equal(bundle.events.length,25);
  for(const edition of bundle.events){
    const model=E.build(edition);
    const actual=model.stages.flatMap(s=>s.rounds.flatMap(r=>r.matches.filter(x=>x.realWinner)));
    const fixtures=edition.stages.flatMap(s=>s.kind==='swiss'?[...s.rounds.flat(),...(s.extra||[])]:s.groups.flat())
      .concat(edition.playoffs.flat()).filter(row=>row.length>=4);
    assert.equal(actual.length,fixtures.length,edition.id);
    if(edition.ranks){
      assert.deepEqual([[model.champion],[model.runnerUp],model.third.slice().sort()],[
        ...edition.ranks.slice(0,2),edition.ranks[2].slice().sort()],edition.id);
    }
  }
});
test('preview data validates and a cached release survives restarts, invalid data and stale updates',()=>{
  const fs=memory(), db=D.repository(bundle,fs);
  const first={...remote,version:2};
  assert.equal(db.catalogue().length,25);
  assert.equal(db.accept(JSON.stringify(first),'https://example.test/current.json'),true);
  const loaded=D.repository(bundle,fs);
  assert.equal(loaded.cached().data.version,2);
  assert.throws(()=>loaded.accept('{corrupt','https://example.test/current.json'));
  assert.throws(()=>loaded.accept(JSON.stringify(remote),'https://example.test/current.json'),/older/);
  assert.throws(()=>loaded.accept(JSON.stringify({...first,source:'Different'}),'https://example.test/current.json'),/reused/);
  const bad=duplicate(first);
  bad.version++;
  bad.events[0].stages[0].rounds[0][0]=bad.events[0].stages[0].rounds[0][0].slice(0,2);
  assert.throws(()=>loaded.accept(JSON.stringify(bad),'https://example.test/current.json'),/Result|Published/);
  assert.equal(D.repository(bundle,fs).cached().data.version,2);
  assert.equal(db.accept(JSON.stringify({...first,version:3}),'https://example.test/current.json'),true);
  assert.equal(D.repository(bundle,fs).cached().data.version,3);
});
test('a storage failure keeps the valid release available in memory',()=>{
  const db=D.repository(bundle,{getItem:()=>null,setItem:()=>{throw Error('Quota');}});
  assert.equal(db.accept(JSON.stringify(remote),'https://example.test/current.json'),false);
  assert.equal(db.cached().data.version,remote.version);
});
test('remote Swiss fixtures must match independently calculated pairings',()=>{
  const conflicting=duplicate(remote);
  const [a,b]=conflicting.events[0].stages[2].rounds[2].slice(-2);
  [a[1],b[1]]=[b[1],a[1]];
  assert.throws(()=>D.validate(conflicting,bundle),/replayed|Swiss pairing/);
});
test('provider record import preserves all real participations, seed slots and match results',()=>{
  const event=remote.events[0], fixtures=[];
  const entrantSeeds=event.stages.flatMap((s,i)=>s.seeds.map((teamId,j)=>({teamId,stage:i+1,seed:j+1})));
  function addMatches(rounds,stage){
    rounds.forEach((rows,r)=>rows.forEach((row,i)=>fixtures.push({
      stage,round:r+1,slot:i+1,teams:row.slice(0,2),score:row.length>=4?row.slice(2,4):null,
    })));
  }
  event.stages.forEach((s,i)=>addMatches(s.rounds,i+1));
  addMatches(event.playoffs,4);
  const description={...event,format:'valve32-bronze',entrantSeeds,fixtures};
  delete description.stages;
  delete description.playoffs;
  const input={format:'eltv-organizer-v1',source:remote.source,generatedAt:remote.generatedAt,events:[description]};
  const result=I.normalize(input).events[0];
  assert.deepEqual(result.stages,event.stages);
  assert.deepEqual(result.playoffs,event.playoffs);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'eltv-data-test-'));
  try{
    const out=path.join(dir,'current.json');
    assert.equal(I.publish(input,out),true);
    assert.equal(I.publish(input,out),false);
    const prior=fs.readFileSync(out,'utf8');
    const broken=duplicate(input);
    broken.events[0].entrantSeeds[0].teamId='UNKNOWN';
    assert.throws(()=>I.publish(broken,out));
    assert.equal(fs.readFileSync(out,'utf8'),prior);
  } finally {fs.rmSync(dir,{recursive:true});}
});
test('transport rejects cleartext URLs, credentials, fragments and oversized or invalid releases',()=>{
  for(const url of ['http://example.test','https://a:b@example.test','https://example.test/a#token']){
    assert.throws(()=>D.endpoint(url));
  }
  assert.throws(()=>D.parse(' '.repeat(D.maxBytes+1)),/size/);
  assert.throws(()=>D.validate({...remote,schemaVersion:99},bundle),/format/);
});
test('a validated release carries an announced event and independent match status',()=>{
  const current=duplicate(remote);
  const source=current.events[0];
  const [a,b]=source.stages[2].rounds[2].find(row=>row.length===2);
  const id=D.key(3,3,a,b);
  source.schedule={[id]:{status:'live',externalId:'match-123'}};
  const upcoming={
    id:'test-future',title:'Test fixture',city:'Test',cityEn:'Test',year:2027,
    startsAt:'2027-01-01T00:00:00Z',endsAt:'2027-01-14T00:00:00Z',
    source:source.source,rulesSource:source.rulesSource,format:'valve32-bronze',teams:{},
    finalBo:5,thirdPlace:true,allBo3:[3],seeding:'buchholz',series:'deciders',
    stages:Array.from({length:3},()=>({kind:'swiss',seeds:[],rounds:[[],[],[],[],[]]})),
    playoffs:[[],[],[]],
  };
  current.events.push(upcoming);
  assert.equal(D.validate(current,bundle).events[1].id,upcoming.id);
  source.schedule[id].status='completed';
  assert.throws(()=>D.validate(current,bundle),/status conflicts/);
});
