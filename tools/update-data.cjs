const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const D=require('../app/data.js');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'app/bundled.js'),'utf8'),context);
const bundled=context.window.ELTV_BUNDLE;
const stable=value=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?
  Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value;
const fingerprint=d=>JSON.stringify(stable({source:d.source,events:d.events}));

function normalize(input){
  if(input.schemaVersion===1) return {source:input.source,generatedAt:input.generatedAt,events:input.events};
  if(input.format!=='eltv-organizer-v1'||!Array.isArray(input.events)) throw Error('Unrecognized authorized feed');
  const events=input.events.map(event=>{
    const {entrantSeeds,fixtures,...description}=event;
    const profile=D.formats[event.format];
    if(!profile||!Array.isArray(entrantSeeds)||!Array.isArray(fixtures)) throw Error('Unknown event profile or missing entrants');
    const stages=Array.from({length:profile.stages},()=>({kind:'swiss',seeds:[],rounds:Array.from({length:5},()=>[])}));
    const playoffs=Array.from({length:3},()=>[]);
    const schedule={};
    const slots=new Set();
    for(const {teamId,stage,seed} of entrantSeeds){
      const group=stages[stage-1];
      if(!group||!Number.isInteger(seed)||seed<1||seed>(stage===1?16:8)||group.seeds[seed-1]) throw Error('Invalid seed slot');
      group.seeds[seed-1]=teamId;
    }
    for(const list of stages.map(x=>x.seeds)){
      if([...list].some(t=>!t)) throw Error('Missing seed');
    }
    for(const fixture of fixtures){
      const {stage,round,slot,teams,score,bestOf,startsAt,id,status}=fixture;
      if(!Array.isArray(teams)||teams.length!==2) throw Error('Both teams are required in a published fixture');
      const list=stage===profile.stages+1?playoffs[round-1]:stages[stage-1]?.rounds[round-1];
      if(!list||!Number.isInteger(slot)||slot<1||slot>8||slots.has([stage,round,slot].join(':'))) throw Error('Invalid fixture slot');
      slots.add([stage,round,slot].join(':'));
      if(score!=null&&(!Array.isArray(score)||score.length!==2||score[0]===score[1])) throw Error('Invalid completed fixture');
      const row=score?(bestOf?[...teams,...score,bestOf]:[...teams,...score]):[...teams];
      list[slot-1]=row;
      if(startsAt||id||status) schedule[D.key(stage,round,...teams)]={startsAt,status,externalId:id};
    }
    for(const list of [...stages.flatMap(s=>s.rounds),...playoffs]){
      if([...list].some(row=>!row)) throw Error('Missing match in a published sequence');
    }
    return {...description,stages,playoffs,schedule,seeding:'buchholz',series:'deciders',
      allBo3:profile.allBo3,thirdPlace:profile.thirdPlace,finalBo:profile.finalBo};
  });
  return {source:input.source,generatedAt:input.generatedAt,events};
}

function publish(input,output){
  const next=normalize(input);
  const previous=fs.existsSync(output)?D.parse(fs.readFileSync(output,'utf8')):null;
  if(previous&&fingerprint(next)===fingerprint(previous)) return false;
  const version=Math.max(bundled.version,previous?.version||0)+1;
  const stamped={schemaVersion:D.schemaVersion,version,...next};
  if(previous&&Date.parse(stamped.generatedAt)<Date.parse(previous.generatedAt)) throw Error('Producer supplied older data');
  D.validate(stamped,bundled,previous);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  const temp=output+'.'+process.pid+'.tmp';
  fs.writeFileSync(temp,JSON.stringify(stamped,null,2)+'\n');
  fs.renameSync(temp,output);
  return true;
}

async function fetchFromSource(address,token){
  const response=await fetch(D.endpoint(address),{
    redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{})},
  });
  if(!response.ok) throw Error('Authorized source returned HTTP '+response.status);
  let size=0;
  const chunks=[];
  for await(const bytes of response.body){
    size+=bytes.length;
    if(size>D.maxBytes) throw Error('Feed is too large');
    chunks.push(bytes);
  }
  return D.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}
async function main(){
  const [file,rel]=process.argv.slice(2);
  const output=path.resolve(rel||path.join(root,'data/published/current.json'));
  const address=process.env.ELTV_SOURCE_URL;
  if(!file&&!address) throw Error('ELTV_SOURCE_URL is not configured');
  const data=file?D.parse(fs.readFileSync(file,'utf8')):await fetchFromSource(address,process.env.ELTV_DATA_TOKEN);
  console.log(publish(data,output)?'Validated and saved tournament JSON.':'No new tournament content.');
}
if(require.main===module) main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={normalize,publish,fetchFromSource,bundled};
