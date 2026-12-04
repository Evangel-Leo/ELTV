(function(root,factory){
  if(typeof module==='object') module.exports=factory(require('./engine.js'));
  else root.ELTVAnalysis=factory(root.Major);
})(this,function(engine){
  'use strict';

  function seedStrengths(event){
    const scores={};
    event.stages.forEach((stage,i)=>(stage.seeds||[]).forEach((id,j)=>{scores[id]=1500+i*44-j*5;}));
    return scores;
  }

  // Seed strength is only a weak prior. Provider Elo is used when both teams have it.
  function modelFor(event){
    const strengths=seedStrengths(event);
    return ({a,b,bo})=>{
      const aElo=event.teams[a]?.rating,bElo=event.teams[b]?.rating;
      const difference=Number.isFinite(aElo)&&Number.isFinite(bElo) ? aElo-bElo :
        (strengths[a]??1500)-(strengths[b]??1500);
      const p=1/(1+10**(-difference/400));
      if(bo===5) return p**3*(10-15*p+6*p*p);
      if(bo===3) return p*p*(3-2*p);
      return p;
    };
  }

  function chance(seed,trial,id){
    let out=(seed^Math.imul(trial+1,0x9e3779b1))>>>0;
    for(let i=0;i<id.length;i++) out=Math.imul(out^id.charCodeAt(i),0x01000193);
    out^=out>>>16;
    out=Math.imul(out,0x7feb352d);
    out^=out>>>15;
    out=Math.imul(out,0x846ca68b);
    out^=out>>>16;
    return (out>>>0)/4294967296;
  }
  function draw(strength,seed,trial,m){
    const p=strength(m),u=chance(seed,trial,m.id);
    return (m.a<m.b ? u<p : u>=1-p)?m.a:m.b;
  }

  function condition(edits,locks){
    return Object.fromEntries(Object.entries(edits).filter(([id,result])=>result?.source!=='probability'||locks[id]));
  }

  function reroll(event,stage,edits,locks,seed){
    const next=Object.fromEntries(Object.entries(edits).filter(([id,result])=>
      Number(id.split(':',1)[0])!==stage||result?.source!=='probability'||locks[id]));
    const sampled={};
    const strength=modelFor(event);
    engine.build(event,next,{locks,choose:match=>{
      if(match.s!==stage) return null;
      const winner=draw(strength,seed,0,match);
      sampled[match.id]={winner,source:'probability'};
      return winner;
    }});
    return {...next,...sampled};
  }

  function createSession({event,stage,edits={},locks={},seed=1,matchId}){
    const pinned=condition(edits,locks);
    const base=engine.build(event,pinned,{locks});
    const current=base.stages[stage-1];
    if(current?.kind!=='swiss'||!current.teams) throw Error('Swiss stage must have a known field');
    const strength=modelFor(event);
    const ids=Object.keys(current.teams);
    const target=current.rounds.flatMap(r=>r.matches).find(m=>m.id===matchId);
    if(matchId&&(!target?.a||!target.b||target.locked)) throw Error('What-if requires an available unlocked match');
    const statistics=()=>Object.fromEntries(ids.map(id=>[id,{advance:0,eliminated:0,champion:0,records:{},paths:{}}]));
    const left=statistics(),right=target?statistics():null;
    function collect(result,totals){
      const completed=result.stages[stage-1];
      if(!completed?.complete) throw Error('Simulation did not complete this stage');
      const qualified=new Set(completed.qualified);
      const sequences=Object.fromEntries(ids.map(id=>[id,'']));
      for(const round of completed.rounds){
        if(round.r>5) continue;
        for(const {winner,loser} of round.matches){
          if(sequences[winner]!=null) sequences[winner]+='W';
          if(sequences[loser]!=null) sequences[loser]+='L';
        }
      }
      for(const t of completed.ranking){
        const stat=totals[t.id];
        if(!stat) continue;
        if(qualified.has(t.id)) stat.advance++;
        else stat.eliminated++;
        if(result.champion===t.id) stat.champion++;
        const record=t.w+'–'+t.l;
        stat.records[record]=(stat.records[record]||0)+1;
        const sequence=sequences[t.id];
        stat.paths[sequence]=(stat.paths[sequence]||0)+1;
      }
    }
    function run(trial,winner,totals){
      const fixed=target?{...pinned,[target.id]:{winner,source:'manual'}}:pinned;
      const simulated=engine.build(event,fixed,{locks,choose:m=>draw(strength,seed,trial,m)});
      collect(simulated,totals);
    }
    return {
      step(trial){
        run(trial,target?.a,left);
        if(target) run(trial,target.b,right);
      },
      result(trials){return {trials,teams:ids,left,right,target};},
    };
  }
  function forecast(config,trials){
    if(!Number.isInteger(trials)||trials<1||trials>10000) throw Error('Invalid sample count');
    const session=createSession(config);
    for(let i=0;i<trials;i++) session.step(i);
    return session.result(trials);
  }

  return {modelFor,chance,condition,reroll,createSession,forecast};
});
