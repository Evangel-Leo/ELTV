(function(root,factory){
  if(typeof module==='object') module.exports=factory();
  else root.ELTVMatchContext=factory();
})(this,function(){
  'use strict';

  // A stable boundary for later match analysis and organizer-specific map veto rules.
  function context(event,match){
    const schedule=event.schedule?.[match.id];
    return {
      eventId:event.id, matchId:match.id, stage:match.s, round:match.r,
      teams:[match.a,match.b], bestOf:match.bo, startsAt:schedule?.startsAt||null,
      providerMatchId:schedule?.externalId||null, rulesSource:event.rulesSource||null,
      status:match.realWinner?'completed':schedule?.status||null,
      outcome:match.source, winner:match.winner, score:match.score,
    };
  }
  return {context};
});
