(function (global) {
  'use strict';
  const priority = [
    [1,6,2,5,3,4], [1,6,2,4,3,5], [1,5,2,6,3,4],
    [1,5,2,4,3,6], [1,4,2,6,3,5], [1,4,2,5,3,6],
    [1,6,2,3,4,5], [1,5,2,3,4,6], [1,3,2,6,4,5],
    [1,3,2,5,4,6], [1,4,2,3,5,6], [1,3,2,4,5,6],
    [1,2,3,6,4,5], [1,2,3,5,4,6], [1,2,3,4,5,6],
  ];
  const key = (s, r, a, b) => [s, r, ...[a, b].sort()].join(':');
  const samePair = (m, a, b) => (m[0] === a && m[1] === b) || (m[0] === b && m[1] === a);

  function teamsForStage(ids) {
    return Object.fromEntries(ids.map((id, i) => [id, {id, seed:i+1, elo:1800-i*40, w:0, l:0, bh:0, opponents:[]}]));
  }

  function standings(teams, seeding, round) {
    for (const team of Object.values(teams)) {
      team.bh = team.opponents.reduce((sum, id) => sum + teams[id].w - teams[id].l, 0);
    }
    return Object.values(teams).sort((a,b) => b.w-a.w || a.l-b.l || (seeding==='elo' ? b.elo-a.elo : seeding==='draw' || (seeding==='london' && round<3) ? 0 : b.bh-a.bh) || a.seed-b.seed);
  }

  function pairGroup(group, round) {
    const played = (a,b) => a.opponents.includes(b.id);
    if (round >= 4) {
      const all = priority.map(row => [0,2,4].map(i => [group[row[i]-1], group[row[i+1]-1]]));
      const count = pairs => pairs.filter(([a,b]) => played(a,b)).length;
      return all.reduce((best, pairs) => count(pairs) < count(best) ? pairs : best);
    }

    // Try lowest-seeded opponents first. Backtrack if a choice would force a rematch later.
    function bestPairs(pool, allowedRematches) {
      if (!pool.length) return [];
      const [first, ...rest] = pool;
      for (let i=rest.length-1; i>=0; i--) {
        const repeats = Number(played(first, rest[i]));
        if (repeats > allowedRematches) continue;
        const tail = bestPairs(rest.filter((_, j) => j !== i), allowedRematches - repeats);
        if (tail) return [[first, rest[i]], ...tail];
      }
      return null;
    }

    for (let allowed=0; allowed<=group.length/2; allowed++) {
      const pairs = bestPairs(group, allowed);
      if (pairs) return pairs;
    }
    throw new Error('Invalid group size');
  }

  function swissPairs(ranking, round, seeding='buchholz') {
    if (round === 1) {
      return ranking.slice(0,8).map((team,i) => [team.id, ranking[i+8].id, '0–0']);
    }
    const groups = new Map();
    for (const team of ranking) {
      if (team.w === 3 || team.l === 3) continue;
      const record = team.w + '–' + team.l;
      if (!groups.has(record)) groups.set(record, []);
      groups.get(record).push(team);
    }
    return Array.from(groups).flatMap(([record, group]) =>
      pairGroup(group, seeding==='buchholz' ? round : Math.min(round,3)).map(([a,b]) => [a.id,b.id,record]));
  }

  const winnerOf = row => row?.length>=4 && row[2]!==row[3] ? row[row[2]>row[3]?0:1] : null;
  const loserOf = row => winnerOf(row) === row[0] ? row[1] : row[0];
  const idsIn = rows => [...new Set(rows.flatMap(row => row.slice(0,2)))];

  function match(s,r,a,b,record,caption,bo,actual,edits,options) {
    const id = key(s,r,a||caption,b||record);
    const lock = options.locks?.[id];
    const pinned = lock?.source==='official' && (lock.winner===a || lock.winner===b) ? lock : null;
    const archivedWinner = winnerOf(actual);
    const realWinner = archivedWinner || pinned?.winner || null;
    const edit = a && b ? edits[id] : null;
    const candidate = typeof edit === 'string' ? edit : edit?.winner;
    const choice = candidate && (candidate===a || candidate===b) ? candidate : null;
    const fixture={id,s,r,a,b,record,caption,ruleBo:bo,bo:actual?.[4]||bo,realWinner,locked:Boolean(lock)};
    const sampled=(!choice&&!realWinner&&a&&b&&options.choose)?options.choose(fixture):null;
    const winner = choice || realWinner || sampled;
    const changed = Boolean(winner && winner!==realWinner);
    const officialScore = archivedWinner ? actual.slice(2,4) : pinned?.score;
    const score = officialScore && !changed ?
      (a===(archivedWinner ? actual[0] : pinned.a) ? officialScore : [...officialScore].reverse()) : null;
    const source = changed ? (sampled||edit?.source==='probability'?'probability':'manual') : realWinner?'official':'pending';
    return {...fixture,score,winner,changed,source,loser:winner ? (winner===a?b:a) : null};
  }

  function swissBo(event,s,r,record) {
    if (event.allBo3?.includes(s)) return 3;
    if (event.series==='last') return r===5?3:1;
    if (event.series==='single') return 1;
    return record.includes('2')?3:1;
  }

  function update(teams, m) {
    if (!m.winner) return;
    const win=teams[m.winner], loss=teams[m.loser];
    win.w++;
    loss.l++;
    win.opponents.push(loss.id);
    loss.opponents.push(win.id);
    const delta = 32*(1-1/(1+10**((loss.elo-win.elo)/400)));
    win.elo+=delta;
    loss.elo-=delta;
  }

  function officialSeeds(config, preceding, qualified) {
    if (config.seeds.length) return [...config.seeds,...qualified];
    const first=config.rounds[0];
    const order=[...first.map(r=>r[0]),...first.map(r=>r[1])];
    if (!preceding) return order;
    const priorTeams=new Set(idsIn(preceding.rounds[0]));
    const reserved=order.filter(id=>priorTeams.has(id));
    const old=(preceding.order||[]).filter(id=>reserved.includes(id));
    const ordered=[...old,...reserved.filter(id=>!old.includes(id))];
    const replacement=Object.fromEntries(ordered.map((id,i)=>[id,qualified[i]]));
    return order.map(id=>priorTeams.has(id)?replacement[id]:id);
  }

  function swiss(event, stage, config, preceding, qualified, officialPath, decide, verifyPairing) {
    const seeds=officialSeeds(config,preceding,qualified);
    if (seeds.length!==16 || new Set(seeds).size!==16 || seeds.some(id=>!id)) return {qualified:[], officialPath:false};
    const teams=teamsForStage(seeds);
    const method=event.seeding;
    stage.teams=teams;
    stage.ranking=standings(teams,method,1);
    for(let r=1;r<=5;r++) {
      const actual=officialPath ? (config.rounds[r-1]||[]) : [];
      const scheduled=!verifyPairing && actual.length===[8,8,8,6,3][r-1] &&
        new Set(idsIn(actual)).size===actual.length*2 &&
        actual.every(([a,b])=>teams[a]&&teams[b]&&teams[a].w===teams[b].w&&teams[a].l===teams[b].l);
      const pairs=scheduled ?
        actual.map(([a,b])=>[a,b,teams[a].w+'–'+teams[a].l]).sort((x,y)=>teams[y[0]].w-teams[x[0]].w) :
        swissPairs(stage.ranking,r,method);
      const matches=pairs.map(([a,b,record])=>decide(stage.s,r,a,b,record,'',swissBo(event,stage.s,r,record),
        actual.find(row=>samePair(row,a,b))));
      stage.rounds.push({r,matches});
      for(const m of matches) update(teams,m);
      stage.ranking=standings(teams,method,r+1);
      officialPath=officialPath&&matches.every(m=>m.winner&&!m.changed);
      if(matches.some(m=>!m.winner)) return {qualified:[],officialPath};
    }
    const advancing=stage.ranking.filter(t=>t.w===3).map(t=>t.id);
    if (config.extra?.length) {
      const ordered=stage.ranking.filter(t=>t.w===2&&t.l===3).map(t=>t.id);
      const recorded=idsIn(config.extra);
      const replaces=Object.fromEntries(recorded.map((id,i)=>[id,ordered[i]]));
      const [a,b]=officialPath?config.extra[0]:config.extra[0].slice(0,2).map(id=>replaces[id]);
      const first=decide(stage.s,6,a,b,'2–3','extra',1,officialPath?config.extra[0]:null);
      stage.rounds.push({r:6,matches:[first]});
      if(!first.winner) return {qualified:[],officialPath:false};
      const c=officialPath?config.extra[1][0]:replaces[config.extra[1][0]];
      const final=decide(stage.s,7,c,first.winner,'2–3','extra',1,officialPath&&!first.changed?config.extra[1]:null);
      stage.rounds.push({r:7,matches:[final]});
      if(!final.winner) return {qualified:[],officialPath:false};
      officialPath=officialPath&&!first.changed&&!final.changed;
      advancing.push(final.winner);
    }
    return {qualified:advancing,officialPath};
  }

  function gsl(stage, config, decide) {
    const roundCount=config.kind==='redraw'?4:3;
    const rounds=Array.from({length:roundCount},(_,i)=>({r:i+1,matches:[]}));
    stage.rounds=rounds;
    const advancing=[], archiveAdvance=[], slots={};
    const normal=config.groups.slice(0,4);
    let pristine=true;
    const add=(r,a,b,label,caption,archive)=>{
      const row=archive.find(x=>samePair(x,a,b));
      const bo=row?.[4] || (caption==='decider' ? archive[archive.length-1]?.[4] : 1);
      const m=decide(stage.s,r,a,b,label,caption,bo||1,row);
      rounds[r-1].matches.push(m);
      if(m.changed) pristine=false;
      return m;
    };
    normal.forEach((g,i)=>{
      const label='ABCD'[i];
      const op=g.slice(0,2).map(row=>add(1,row[0],row[1],label,'opening',g.slice(0,2)));
      const realWin=g.slice(0,2).map(winnerOf);
      const winnersRow=g.slice(2).find(row=>realWin.every(id=>row.slice(0,2).includes(id)));
      const upper=add(2,...op.map(m=>m.winner),label,'winners',[winnersRow].filter(Boolean));
      advancing.push(upper.winner);
      archiveAdvance.push(winnerOf(winnersRow));
      if(config.kind==='redraw') {
        for(const [idx,row] of g.slice(0,2).entries()) slots[loserOf(row)]=op[idx].loser;
        slots[loserOf(winnersRow)]=upper.loser;
      } else {
        const lower=add(2,...op.map(m=>m.loser),label,'elimination',g.slice(2,4).filter(row=>row!==winnersRow));
        const decider=add(3,upper.loser,lower.winner,label,'decider',g.slice(4));
        advancing.push(decider.winner);
        archiveAdvance.push(winnerOf(g[4]));
      }
    });
    if(config.kind==='redraw') config.groups.slice(4).forEach((g,i)=>{
      const label='EFGH'[i];
      const lower=add(3,slots[g[0][0]],slots[g[0][1]],label,'elimination',g.slice(0,1));
      const other=g[1].slice(0,2).find(id=>!g[0].slice(0,2).includes(id));
      const final=add(4,slots[other],lower.winner,label,'decider',g.slice(1));
      advancing.push(final.winner);
      archiveAdvance.push(winnerOf(g[1]));
    });
    return {qualified:advancing.every(Boolean)?advancing:[],officialPath:pristine&&advancing.every(Boolean),
      substitutes:Object.fromEntries(archiveAdvance.map((id,i)=>[id,advancing[i]]))};
  }

  function build(event, edits={}, options={}) {
    const stages=[];
    let qualified=[], officialPath=true, substitutes;
    let champion=null, runnerUp=null, third=[], dirty=false;
    const decide=(...args)=>{
      const m=match(...args,edits,options);
      dirty=dirty||m.changed;
      return m;
    };
    for(const [i,config] of event.stages.entries()){
      const stage={s:i+1,kind:config.kind,rounds:[],complete:false};
      stages.push(stage);
      const result=config.kind==='swiss' ?
        swiss(event,stage,config,event.stages[i-1],qualified,officialPath,decide,options.verifyPairing) : gsl(stage,config,decide);
      ({qualified,officialPath,substitutes}=result);
      if(!qualified.length) return {stages,champion,runnerUp,third,dirty};
      stage.complete=true;
      stage.qualified=qualified;
    }
    const s=stages.length+1;
    const stage={s,kind:'playoffs',rounds:[],complete:false};
    stages.push(stage);
    const rankPairs=[[0,7],[3,4],[1,6],[2,5]];
    const real=r=>event.playoffs?.[r-1]||[];
    let quarter=rankPairs.map(([a,b])=>[qualified[a],qualified[b]]);
    const factual=real(1);
    if(factual.length===4&&factual.every(row=>row.slice(0,2).every(id=>qualified.includes(id)))&&(officialPath||substitutes)) {
      quarter=factual.map(row=>row.slice(0,2));
    } else if (substitutes && factual.length===4) {
      quarter=factual.map(row=>row.slice(0,2).map(id=>substitutes[id]));
    } else if (factual.length===4&&event.seeding!=='buchholz'){
      const config=event.stages[event.stages.length-1];
      const old=(config.order||[]).filter(id=>idsIn(factual).includes(id));
      if(old.length===8) quarter=factual.map(row=>row.slice(0,2).map(id=>qualified[old.indexOf(id)]));
    }
    const play=(r,pairs)=>{
      const matches=pairs.map(([a,b,caption],i)=>decide(s,r,a,b,i%2?'B':'A',caption,caption==='final'?event.finalBo:3,
        real(r).find(row=>samePair(row,a,b))));
      stage.rounds.push({r,matches});
      return matches;
    };
    const [a,b,c,d]=play(1,quarter.map(([x,y])=>[x,y,'quarter']));
    const [top,bottom]=play(2,[[a.winner,b.winner,'semi'],[c.winner,d.winner,'semi']]);
    const finals=[[top.winner,bottom.winner,'final']];
    if(event.thirdPlace) finals.push([top.loser,bottom.loser,'third']);
    const [final,bronze]=play(3,finals);
    champion=final.winner;
    runnerUp=final.loser;
    third=bronze?(bronze.winner?[bronze.winner]:[]):[top.loser,bottom.loser].filter(Boolean);
    stage.complete=Boolean(champion&&(!bronze||bronze.winner));
    return {stages,champion,runnerUp,third,dirty};
  }

  const api={build,swissPairs,standings,idsIn,winnerOf};
  if(typeof module!=='undefined') module.exports=api;
  else global.Major=api;
})(this);
