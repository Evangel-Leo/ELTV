(function(root,factory){
  if(typeof module==='object') module.exports=factory(require('./data.js'));
  else root.ELTVLiveScore=factory(root.ELTVData);
})(this,function(data){
  'use strict';
  const maxAge=120000;
  const validId=id=>typeof id==='string'&&/^[a-z\d][a-z\d_-]{0,63}$/i.test(id);
  const score=(value,max)=>Array.isArray(value)&&value.length===2&&
    value.every(n=>Number.isInteger(n)&&n>=0&&n<=max);

  function parse(raw,now=Date.now()){
    const packet=data.parse(raw);
    const timestamp=Date.parse(packet.generatedAt);
    if(packet.schemaVersion!==1||!Number.isFinite(timestamp)||timestamp>now+30000||
        now-timestamp>=maxAge||!Array.isArray(packet.matches)||packet.matches.length>64){
      throw Error('Invalid or expired live packet');
    }
    const matches=new Map();
    for(const item of packet.matches){
      const {event,stage,round,teams,bestOf,series,map,roundScore}=item;
      const range=(value,max)=>Number.isInteger(value)&&value>0&&value<=max;
      if(!validId(event)||!range(stage,6)||!range(round,7)||!Array.isArray(teams)||
          teams.length!==2||!teams.every(validId)||teams[0]===teams[1]||![1,3,5].includes(bestOf)||
          !score(series,(bestOf-1)/2)||map!=null&&!validId(map)||
          roundScore!=null&&(!map||!score(roundScore,100))){
        throw Error('Invalid live match');
      }
      const key=event+':'+data.key(stage,round,...teams);
      if(matches.has(key)) throw Error('Duplicate live match');
      matches.set(key,{teams,series,map,roundScore,bestOf});
    }
    return {timestamp,expiresAt:timestamp+maxAge,matches};
  }

  return {parse};
});
