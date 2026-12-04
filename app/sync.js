(function(root,factory){
  if(typeof module==='object') module.exports=factory();
  else root.ELTVSync=factory();
})(this,function(){
  'use strict';
  const minute=60000;
  function retryDelay(value,now=Date.now()){
    if(!value) return 0;
    const ms=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value)-now;
    return Number.isFinite(ms)?Math.min(24*60*minute,Math.max(0,ms)):0;
  }

  function currentEvent(events,now=Date.now()){
    const active=events.filter(event=>event.startsAt&&Date.parse(event.startsAt)<=now&&
      Date.parse(event.endsAt)>now&&!event.ranks);
    active.sort((a,b)=>Date.parse(b.startsAt)-Date.parse(a.startsAt));
    const upcoming=events.filter(event=>Date.parse(event.startsAt)>now)
      .sort((a,b)=>Date.parse(a.startsAt)-Date.parse(b.startsAt));
    if(active.length) return active[0];
    if(upcoming.length&&Date.parse(upcoming[0].startsAt)-now<=14*24*60*minute) return upcoming[0];
    return events.find(event=>!event.startsAt||Date.parse(event.startsAt)<=now)||upcoming[0];
  }

  function interval(events,now=Date.now()){
    if(events.some(event=>event.startsAt&&!event.ranks&&now>=Date.parse(event.startsAt)&&now<Date.parse(event.endsAt))) return 5*minute;
    if(events.some(event=>Math.abs(now-Date.parse(event.startsAt))<=24*60*minute ||
      (!event.ranks&&now>=Date.parse(event.endsAt)&&now-Date.parse(event.endsAt)<=24*60*minute))) return 15*minute;
    return 60*minute;
  }

  function controller({source,lastChecked,ttl,download,accept,report,now=Date.now,
    setTimer=setTimeout,clearTimer=clearTimeout,random=Math.random}){
    let enabled=false,timer=null,pending=null,failed=0,retryAt=0,serverRetryAt=0,seenSource;
    const stopTimer=()=>{if(timer!==null) clearTimer(timer);timer=null;};
    function arm(at){
      stopTimer();
      if(enabled) timer=setTimer(()=>wake(),Math.max(0,at-now()));
    }
    async function wake({force=false}={}){
      enabled=true;
      stopTimer();
      const url=source();
      if(url!==seenSource){
        seenSource=url;
        failed=0;
        retryAt=0;
        serverRetryAt=0;
      }
      if(pending) return pending;
      if(!url){report('bundled');return;}
      const next=failed ? retryAt : (lastChecked(url)??-Infinity)+ttl();
      if(now()<serverRetryAt||!force&&now()<next){arm(Math.max(next,serverRetryAt));return;}
      pending=(async()=>{
        try{
          report('updating');
          const raw=await download(url);
          if(url!==source()) return;
          const saved=accept(raw,url);
          failed=0;
          retryAt=0;
          serverRetryAt=0;
          report(saved?'current':'volatile');
        }catch(error){
          if(url!==source()) return;
          const delay=Number(error?.retryAfterMs);
          serverRetryAt=now()+(Number.isFinite(delay)?Math.max(0,delay):0);
          retryAt=Math.max(serverRetryAt,now()+Math.min(30*minute,minute*2**Math.min(failed,5))*(1+random()*0.15));
          failed++;
          report('failed');
        }
      })();
      try{await pending;}
      finally{
        pending=null;
        if(enabled){
          if(url!==source()) await wake({force:true});
          else arm(failed?retryAt:now()+ttl());
        }
      }
    }
    return {wake,pause(){enabled=false;stopTimer();}};
  }

  return {currentEvent,interval,controller,retryDelay};
});
