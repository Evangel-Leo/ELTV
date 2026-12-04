const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const engine=require('../app/engine.js');
const A=require('../app/analysis.js');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/bundled.js'),'utf8'),context);
const {events}=structuredClone(context.window.ELTV_BUNDLE);
const event=events.find(e=>e.id==='singapore');
const get=(s,r)=>engine.build(event).stages[s-1].rounds[r-1].matches;
const match=get(3,3).find(m=>!m.realWinner);

test('official, manual and simulated outcomes are distinct, including explicitly locked picks',()=>{
  const original=get(3,1)[0];
  assert.equal(original.source,'official');
  assert.equal(match.source,'pending');
  const fixed={[match.id]:{winner:match.a,source:'manual'}};
  let model=engine.build(event,fixed);
  assert.equal(model.stages[2].rounds[2].matches.find(m=>m.id===match.id).source,'manual');
  model=engine.build(event,{}, {choose:m=>m.a,locks:{[match.id]:true}});
  const sampled=model.stages[2].rounds[2].matches.find(m=>m.id===match.id);
  assert.equal(sampled.source,'probability');
  assert.equal(sampled.locked,true);
  assert.equal(model.stages[2].rounds[0].matches[0].source,'official');
});
test('reroll preserves manual and locked values and does not invent or change official records',()=>{
  const stage=engine.build(event).stages[2];
  const [first,second]=stage.rounds.flatMap(r=>r.matches).filter(m=>!m.realWinner);
  const locked={[first.id]:true};
  const picks={[first.id]:{winner:first.a,source:'probability'},[second.id]:{winner:second.b,source:'manual'}};
  const one=A.reroll(event,3,picks,locked,10),two=A.reroll(event,3,one,locked,11);
  assert.deepEqual(two[first.id],picks[first.id]);
  assert.deepEqual(two[second.id],picks[second.id]);
  assert.ok(Object.keys(two).length>2);
  assert.equal(Object.keys(A.condition(two,locked)).length,2);
  assert.equal(engine.build(event,two).stages[2].qualified.length,8);
  for(const actual of engine.build(event,two).stages[2].rounds[0].matches) assert.equal(actual.source,'official');
});
test('a locked official result survives an earlier change if its two teams still play',()=>{
  const initial=get(3,1).find(m=>m.a==='FLC'&&m.b==='100T');
  const real=get(3,2).find(m=>m.a==='FUR'&&m.b==='NAVI');
  const edits={[initial.id]:{winner:initial.loser,source:'manual'}};
  const following=(options)=>engine.build(event,edits,options).stages[2].rounds[1].matches.find(m=>m.id===real.id);
  assert.equal(following().winner,null);
  const fixed=following({locks:{[real.id]:{source:real.source,winner:real.winner,a:real.a,score:real.score}}});
  assert.equal(fixed.winner,real.winner);
  assert.equal(fixed.source,'official');
  assert.equal(fixed.locked,true);
  assert.deepEqual(fixed.score, fixed.a===real.a ? real.score : [...real.score].reverse());
});
test('Monte Carlo is reproducible and all rates, records, paths and champions reconcile',()=>{
  const setup={event,stage:3,seed:137};
  const forecast=A.forecast(setup,150);
  assert.deepEqual(forecast,A.forecast(setup,150));
  const teams=Object.values(forecast.left);
  assert.equal(teams.length,16);
  assert.equal(teams.reduce((n,t)=>n+t.advance,0),8*150);
  assert.equal(teams.reduce((n,t)=>n+t.champion,0),150);
  for(const team of teams){
    const sum=counts=>Object.values(counts).reduce((n,x)=>n+x,0);
    assert.equal(team.advance+team.eliminated,150);
    assert.equal(sum(team.records),150);
    assert.equal(sum(team.paths),150);
  }
});
test('what-if compares two paired trials and respects lock and available participants',()=>{
  const setup={event,stage:3,matchId:match.id,seed:321};
  const forecast=A.forecast(setup,180);
  assert.equal(forecast.target.id,match.id);
  assert.notDeepEqual(forecast.left,forecast.right);
  assert.ok(forecast.teams.some(id=>id!==match.a&&id!==match.b&&forecast.left[id].advance!==forecast.right[id].advance));
  assert.throws(()=>A.forecast({...setup,locks:{[match.id]:true}},4),/unlocked/);
  assert.throws(()=>A.forecast({...setup,stage:4},4),/Swiss stage/);
});
test('match probabilities are symmetric and use BO length consistently',()=>{
  const win=A.modelFor(event);
  const bo1=win({a:'MOUZ',b:'NIP',bo:1});
  assert.ok(bo1>0.5);
  assert.ok(win({a:'MOUZ',b:'NIP',bo:3})>bo1);
  for(const bo of [1,3,5]){
    assert.ok(Math.abs(win({a:'MOUZ',b:'NIP',bo})+win({a:'NIP',b:'MOUZ',bo})-1)<1e-12);
  }
});
test('each modern edition reproduces its Swiss fixtures using its own seeds and official outcomes',()=>{
  for(const record of events.filter(e=>e.year>=2024)){
    const independent={...record,stages:record.stages.map(s=>({...s,rounds:s.rounds.map(()=>[])})),playoffs:[[],[],[]]};
    const edits={};
    let rounds=0;
    for(const [s,stage] of record.stages.entries()){
      for(const [r,fixtures] of stage.rounds.entries()){
        if(!fixtures.length) break;
        const actual=engine.build(independent,edits).stages[s]?.rounds[r]?.matches;
        assert.ok(actual,record.id+' '+s+'/'+r);
        const ids=actual.map(m=>[m.a,m.b].sort().join('/')).sort();
        const expected=fixtures.map(row=>row.slice(0,2).sort().join('/')).sort();
        assert.deepEqual(ids,expected,record.id+' '+s+'/'+r);
        for(const row of fixtures){
          const winner=engine.winnerOf(row);
          if(winner){
            const match=actual.find(m=>(m.a===row[0]&&m.b===row[1])||(m.a===row[1]&&m.b===row[0]));
            edits[match.id]=winner;
          }
        }
        rounds++;
        if(fixtures.some(row=>!engine.winnerOf(row))) break;
      }
    }
    assert.ok(rounds>=10,record.id);
  }
});
