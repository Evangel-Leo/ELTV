(function(root,factory){
  if(typeof module==='object') module.exports=factory(require('./engine.js'));
  else root.ELTVData=factory(root.Major);
})(this,function(engine){
  'use strict';
  const schemaVersion=1;
  const maxBytes=1024*1024;
  const cacheKey='eltv-event-cache-v1';
  const formats={
    'valve24-bo3':{stages:2,finalBo:3,allBo3:[],thirdPlace:false},
    'valve32-bo3':{stages:3,finalBo:3,allBo3:[],thirdPlace:false},
    'valve32-bo5':{stages:3,finalBo:5,allBo3:[],thirdPlace:false},
    'valve32-full-bo3':{stages:3,finalBo:5,allBo3:[3],thirdPlace:false},
    'valve32-bronze':{stages:3,finalBo:5,allBo3:[3],thirdPlace:true},
  };
  const counts=[8,8,8,6,3];
  const text=(v,max=140)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  const id=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,63}$/i.test(v)&&!['__proto__','constructor','prototype'].includes(v.toLowerCase());
  const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
  function endpoint(value){
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||url.hash) throw Error('Invalid HTTPS source');
    return url.href;
  }
  function ok(test,message){if(!test) throw Error(message);}
  const key=(stage,round,a,b)=>[stage,round,...[a,b].sort()].join(':');
  const flatten=model=>model.stages.flatMap(s=>s.rounds.flatMap(r=>r.matches));
  const realResults=event=>new Set(flatten(engine.build(event)).filter(m=>m.realWinner).map(m=>m.id));

  function parse(textValue){
    ok(typeof textValue==='string'&&new TextEncoder().encode(textValue).length<=maxBytes,'Invalid JSON size');
    return JSON.parse(textValue);
  }
  function verifyEvent(event, trusted){
    ok(object(event)&&id(event.id)&&text(event.title)&&text(event.city)&&text(event.cityEn),'Invalid event');
    ok(Number.isInteger(event.year)&&event.year>=2013&&event.year<=2100,'Invalid year');
    if(event.startsAt!=null||event.endsAt!=null){
      ok(text(event.startsAt)&&text(event.endsAt)&&Date.parse(event.startsAt)<Date.parse(event.endsAt),'Invalid event dates');
    }
    endpoint(event.source);
    if(event.scoreSource) endpoint(event.scoreSource);
    if(event.supplementalSource) endpoint(event.supplementalSource);
    if(event.supplementalLicense) endpoint(event.supplementalLicense);
    const base=trusted.find(x=>x.id===event.id);
    const format=event.format&&formats[event.format];
    const profile=base||format;
    ok(profile&&Array.isArray(event.stages)&&event.stages.length===(base?base.stages.length:format.stages),'Unknown rules profile');
    if(!base) endpoint(event.rulesSource);
    ok(event.finalBo===profile.finalBo&&event.thirdPlace===profile.thirdPlace&&
      JSON.stringify(event.allBo3)===JSON.stringify(profile.allBo3)&&
      event.seeding===(base?base.seeding:'buchholz')&&event.series===(base?base.series:'deciders'),'Rules profile mismatch');
    ok(object(event.teams)&&Object.keys(event.teams).length<=64,'Invalid teams');
    const roster=new Set(Object.keys(event.teams));
    for(const [team,t] of Object.entries(event.teams)){
      ok(id(team)&&object(t)&&text(t.name)&&text(t.tag,24),'Invalid team');
      if(t.logo!=null) ok(id(t.logo),'Invalid local logo');
      if(t.logoImage!=null){
        const img=t.logoImage;
        ok(object(img)&&text(img.data,18000)&&/^data:image\/(png|webp);base64,[a-z0-9+/]+={0,2}$/i.test(img.data)&&
          text(img.credit,120),'Invalid licensed logo');
        endpoint(img.license);
      }
      if(t.rating!=null) ok(Number.isFinite(t.rating)&&t.rating>=400&&t.rating<=3000&&event.ratingSource,'Invalid Elo rating');
    }
    if(event.ratingSource) endpoint(event.ratingSource);

    const expected=new Map(), scheduled=new Map(), allSeeds=[];
    function validateRound(rows,limit,s,r,gsl=false){
      ok(Array.isArray(rows)&&rows.length<=limit,'Invalid round length');
      const participants=new Set();
      for(const row of rows){
        ok(Array.isArray(row)&&[2,4,5].includes(row.length)&&row[0]!==row[1]&&roster.has(row[0])&&roster.has(row[1]),'Invalid round matchup');
        ok(gsl||(!participants.has(row[0])&&!participants.has(row[1])),'Duplicate team in round');
        participants.add(row[0]); participants.add(row[1]);
        const matchId=key(s,r,row[0],row[1]);
        scheduled.set(matchId,row);
        if(row.length>=4){
          ok(row.slice(2,4).every(x=>Number.isInteger(x)&&x>=0&&x<=100)&&row[2]!==row[3],'Invalid score');
          if(row.length===5) ok([1,3,5].includes(row[4]),'Invalid series length');
          if(!gsl) expected.set(matchId,row);
        }
      }
    }
    for(const [i,s] of event.stages.entries()){
      const previous=base?.stages[i];
      ok(object(s)&&s.kind===(previous?.kind||'swiss'),'Invalid stage');
      if(s.kind!=='swiss'){
        ok(JSON.stringify(s)===JSON.stringify(previous),'Historic stage structure is fixed');
        continue;
      }
      ok(Array.isArray(s.seeds)&&s.seeds.every(t=>roster.has(t)),'Invalid seed list');
      if(previous&&(previous.seeds.length||previous.rounds.some(rows=>rows.length))){
        ok(JSON.stringify(s.seeds)===JSON.stringify(previous.seeds),'Seed order differs from verified archive');
      }else{
        ok(s.seeds.length===(i?8:16) || (s.seeds.length===0&&event.startsAt&&s.rounds?.every(rows=>!rows.length)),
          'Invalid seed count');
      }
      allSeeds.push(...s.seeds);
      ok(Array.isArray(s.rounds)&&s.rounds.length===5,'Invalid Swiss structure');
      s.rounds.forEach((rows,j)=>validateRound(rows,counts[j],i+1,j+1));
      if(s.extra!=null) ok(JSON.stringify(s.extra)===JSON.stringify(previous?.extra),'Unverified extra round');
      if(s.order!=null) ok(Array.isArray(s.order)&&s.order.length<=16&&s.order.every(t=>roster.has(t)),'Invalid archived ordering');
    }
    ok(new Set(allSeeds).size===allSeeds.length,'Duplicate event seed');
    ok(Array.isArray(event.playoffs)&&event.playoffs.length===3,'Invalid playoff structure');
    event.playoffs.forEach((round,i)=>validateRound(round,[4,2,event.thirdPlace?2:1][i],event.stages.length+1,i+1));
    if(event.schedule){
      ok(object(event.schedule),'Invalid schedule');
      for(const [matchId,slot] of Object.entries(event.schedule)){
        ok(scheduled.has(matchId)&&object(slot),'Invalid scheduled fixture');
        if(slot.startsAt!=null) ok(text(slot.startsAt)&&Number.isFinite(Date.parse(slot.startsAt)),'Invalid scheduled time');
        if(slot.externalId!=null) ok(id(slot.externalId),'Invalid provider match ID');
        if(slot.status!=null){
          ok(['scheduled','live','completed','postponed','cancelled'].includes(slot.status),'Invalid match status');
          ok((slot.status==='completed')===(scheduled.get(matchId).length>=4),'Match status conflicts with score');
        }
      }
    }
    const replayModel=engine.build(event,{}, {verifyPairing:event.year>=2024});
    const replay=flatten(replayModel);
    const available=new Map(replay.filter(m=>m.realWinner).map(m=>[m.id,m]));
    for(const [matchId,row] of expected){
      const fixture=available.get(matchId);
      ok(fixture&&fixture.realWinner===engine.winnerOf(row),'Result cannot be replayed with this event’s rules');
      const [a,b]=row.slice(2,4);
      ok(fixture.bo===1||Math.max(a,b)===(fixture.bo+1)/2,'Score does not fit series length');
      if(event.year>=2024) ok(fixture.bo===fixture.ruleBo,'Series length conflicts with the verified format');
    }
    if(event.year>=2024) for(const stage of replayModel.stages){
      if(stage.kind!=='swiss') continue;
      for(const {r,matches} of stage.rounds){
        const generated=new Set(matches.map(m=>m.id));
        const fixtures=event.stages[stage.s-1].rounds[r-1];
        ok(fixtures.every(([a,b])=>generated.has(key(stage.s,r,a,b))),'Fixture conflicts with Swiss pairing');
      }
    }
    if(event.ranks!=null){
      ok(Array.isArray(event.ranks)&&event.ranks.length===3&&event.ranks.every(row=>Array.isArray(row)&&row.length<=2&&row.every(x=>roster.has(x))),'Invalid podium');
      const final=engine.build(event);
      ok(final.champion===event.ranks[0][0]&&final.runnerUp===event.ranks[1][0]&&
        final.third.slice().sort().join(',')===event.ranks[2].slice().sort().join(','),'Podium disagrees with real results');
    }
    return event;
  }
  function validate(value,base,previous){
    ok(object(value)&&value.schemaVersion===schemaVersion,'Unsupported data format');
    ok(Number.isSafeInteger(value.version)&&value.version>0&&text(value.source)&&text(value.generatedAt)&&
      Number.isFinite(Date.parse(value.generatedAt)),'Invalid data version or provenance');
    ok(Array.isArray(value.events)&&value.events.length>0&&value.events.length<=40,'Invalid event catalogue');
    const trusted=base.events.concat(previous?.events||[]);
    const seen=new Set();
    for(const event of value.events){
      verifyEvent(event,trusted);
      ok(!seen.has(event.id),'Duplicate event');
      seen.add(event.id);
      const incoming=realResults(event);
      for(const old of trusted.filter(x=>x.id===event.id)){
        ok([...realResults(old)].every(k=>incoming.has(k)),'Published result missing from update');
      }
    }
    if(previous) ok(previous.events.every(e=>seen.has(e.id)),'Previously cached event is missing');
    return value;
  }

  function repository(bundled,storage){
    let cache=null;
    try {
      const stored=parse(storage.getItem(cacheKey));
      if(stored&&text(stored.url,2000)){
        validate(stored.data,bundled,null);
        cache=stored;
      }
    } catch {}
    function accept(raw,url){
      const data=parse(raw);
      const previous=cache?.url===url?cache.data:null;
      // Existing releases remain authoritative until a newer, valid release arrives.
      if(previous){
        ok(data.version>=previous.version,'Remote data is older than the cache');
        ok(data.version!==previous.version||JSON.stringify(data)===JSON.stringify(previous),'Version reused for different content');
        ok(Date.parse(data.generatedAt)>=Date.parse(previous.generatedAt),'Remote timestamp is older than the cache');
      }
      validate(data,bundled,previous);
      const entry={url,data,checkedAt:new Date().toISOString()};
      let persistent=true;
      try {storage.setItem(cacheKey,JSON.stringify(entry));} catch {persistent=false;}
      cache=entry;
      return persistent;
    }
    function catalogue(){
      const events=new Map(bundled.events.map(e=>[e.id,e]));
      for(const event of cache?.data.events||[]) events.set(event.id,event);
      return [...events.values()].sort((a,b)=>{
        // Stable newest-event order, preserving the packaged ordering within a year.
        return b.year-a.year||(a.id==='singapore'?-1:b.id==='singapore'?1:0);
      });
    }
    return {accept,catalogue,cached:()=>cache,bundled};
  }
  return {endpoint,parse,validate,repository,maxBytes,schemaVersion,formats,key};
});
