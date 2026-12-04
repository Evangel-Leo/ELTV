const {test}=require('node:test');
const assert=require('node:assert/strict');
const {controller,interval,currentEvent}=require('../app/sync.js');
const minute=60000;

test('foreground deduplicates checks, obeys TTL, retries failures, and stops in background',async()=>{
  let now=Date.parse('2026-12-04T00:00:00Z'), last=null, timer, calls=0, state;
  let answer;
  const active=controller({
    source:()=> 'https://example.test/current.json',
    lastChecked:()=>last, ttl:()=>5*minute, now:()=>now,random:()=>0,
    setTimer:(call,delay)=>(timer={call,delay}), clearTimer:()=>{timer=null;},
    download:()=>{calls++;return new Promise(resolve=>{answer=resolve;});},
    accept:raw=>{if(raw!=='published') throw Error('invalid');last=now;return true;},
    report:value=>{state=value;},
  });
  const first=active.wake();
  const second=active.wake();
  assert.equal(calls,1);
  answer('published');
  await Promise.all([first,second]);
  assert.equal(state,'current');
  assert.equal(timer.delay,5*minute);
  await active.wake();
  assert.equal(calls,1);
  now+=5*minute;
  const secondCheck=timer.call();
  answer('bad');
  await secondCheck;
  assert.equal(state,'failed');
  assert.equal(timer.delay,minute);
  now+=minute;
  const retry=timer.call();
  answer(null);
  await retry;
  assert.equal(timer.delay,2*minute);
  active.pause();
  assert.equal(timer,null);
  const reconnect=active.wake({force:true});
  answer('published');
  await reconnect;
  assert.equal(state,'current');
  assert.equal(timer.delay,5*minute);
});

test('an active edition takes priority and announced events can appear before seeds arrive',()=>{
  const current={id:'singapore',startsAt:'2026-11-24T00:00:00Z',endsAt:'2026-12-14T00:00:00Z'};
  const next={id:'later',startsAt:'2026-12-23T00:00:00Z',endsAt:'2026-12-30T00:00:00Z'};
  const events=[next,current,{id:'older'}];
  assert.equal(currentEvent(events,Date.parse('2026-12-04T00:00:00Z')),current);
  assert.equal(currentEvent(events,Date.parse('2026-12-15T00:00:00Z')),next);
  assert.equal(interval(events,Date.parse('2026-12-04T00:00:00Z')),5*minute);
  assert.equal(interval(events,Date.parse('2026-12-22T00:00:00Z')),15*minute);
});

test('a reconnect respects the server Retry-After window',async()=>{
  let now=0,timer,calls=0;
  const sync=controller({
    source:()=> 'https://example.test/finals.json',lastChecked:()=>null,ttl:()=>minute,now:()=>now,
    setTimer:(call,delay)=>(timer={call,delay}),clearTimer:()=>{timer=null;},random:()=>0,
    download:async()=>{
      if(++calls===1) throw Object.assign(Error('rate limited'),{retryAfterMs:3*minute});
      return 'published';
    },
    accept:()=>true,report:()=>{},
  });
  await sync.wake();
  now+=minute;
  await sync.wake({force:true});
  assert.equal(calls,1);
  assert.equal(timer.delay,2*minute);
  now+=2*minute;
  await timer.call();
  assert.equal(calls,2);
});
