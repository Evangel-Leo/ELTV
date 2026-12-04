(function(root,factory){
  if(typeof module==='object') module.exports=factory(require('./data.js'));
  else root.ELTVProviders=factory(root.ELTVData);
})(this,function(data){
  'use strict';
  const storageKey='eltv-event-cache-v1';
  const copy=value=>JSON.parse(JSON.stringify(value));

  function supplement(preferred,fallback){
    if(preferred.stages.length!==fallback.stages.length) return preferred;
    const merged=copy(preferred);
    merged.schedule||={};
    // Keep complete brackets intact. Swiss opponents are identified by stage, round and both teams.
    for(const [index,stage] of merged.stages.entries()){
      const other=fallback.stages[index];
      if(stage.kind!=='swiss'||other.kind!=='swiss'||JSON.stringify(stage.seeds)!==JSON.stringify(other.seeds)) continue;
      for(const [round,fixtures] of stage.rounds.entries()){
        for(const row of other.rounds[round]){
          const id=data.key(index+1,round+1,row[0],row[1]);
          const existing=fixtures.findIndex(r=>data.key(index+1,round+1,r[0],r[1])===id);
          if(existing<0) fixtures.push(row);
          else if(fixtures[existing].length===2&&row.length>=4) fixtures[existing]=row;
          const slot=fallback.schedule?.[id];
          if(slot&&!merged.schedule[id]){
            const effective=existing<0?row:fixtures[existing];
            const metadata={...slot};
            if((metadata.status==='completed')!==(effective.length>=4)) delete metadata.status;
            merged.schedule[id]=metadata;
          }
          if(merged.schedule[id]?.status&&fixtures[existing]?.length>=4) merged.schedule[id].status='completed';
        }
      }
    }
    if(fallback.supplementalSource&&!merged.supplementalSource){
      merged.supplementalSource=fallback.supplementalSource;
      merged.supplementalLicense=fallback.supplementalLicense;
    }
    if(fallback.scoreSource&&!merged.scoreSource) merged.scoreSource=fallback.scoreSource;
    return merged;
  }

  function repository(bundled,storage){
    const sources=new Map();
    function provider(url){
      if(!sources.has(url)){
        sources.set(url,data.repository(bundled,{
          getItem(key){
            const stored=storage.getItem(key+':'+url);
            if(stored) return stored;
            const legacy=storage.getItem(storageKey);
            return legacy&&JSON.parse(legacy)?.url===url?legacy:null;
          },
          setItem(key,value){storage.setItem(key+':'+url,value);},
        }));
      }
      return sources.get(url);
    }

    function catalogue(order){
      const events=new Map(bundled.events.map(event=>[event.id,event]));
      const populated=new Set();
      for(const url of order){
        const entry=provider(url).cached();
        if(!entry) continue;
        for(const event of entry.data.events){
          if(!populated.has(event.id)){
            events.set(event.id,event);
            populated.add(event.id);
            continue;
          }
          const candidate=supplement(events.get(event.id),event);
          try{
            data.validate({...entry.data,events:[candidate]},bundled,null);
            events.set(event.id,candidate);
          }catch{
            // An inconsistent lower-priority branch must not overwrite the primary snapshot.
          }
        }
      }
      return [...events.values()].sort((a,b)=>b.year-a.year||
        (a.id==='singapore'?-1:b.id==='singapore'?1:0));
    }

    return {bundled,catalogue,cached:url=>provider(url).cached(),
      accept:(raw,url)=>provider(url).accept(raw,url)};
  }

  return {repository};
});
