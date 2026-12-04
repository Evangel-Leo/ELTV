(function(root,factory){
  if(typeof module==='object') module.exports=factory();
  else root.ELTVWikipedia=factory();
})(this,function(){
  'use strict';
  const article='https://en.wikipedia.org/wiki/PGL_Major_Singapore_2026';
  const url='https://en.wikipedia.org/w/rest.php/v1/page/PGL_Major_Singapore_2026/html';
  const license='https://creativecommons.org/licenses/by-sa/4.0/';
  const aliases={'PVISION':'PVI','GOSH':'BC','THE ONE':'1WIN','BB TEAM':'BB','FUT ESPORTS':'FUT',
    'NEMIGA GAMING':'NMG','G2 ESPORTS':'G2','TEAM VITALITY':'VIT','AURORA GAMING':'AUR','TEAM FALCONS':'FLC'};
  const months={November:'11',December:'12'};

  function overlay(raw,bundle,key,document){
    if(typeof raw!=='string'||raw.length>1024*1024) throw Error('Invalid article response');
    const html=document.createElement('template');
    html.innerHTML=raw;
    const root=html.content;
    const revision=raw.slice(0,1500).match(/about="[^"]*Special:Redirect\/revision\/(\d+)"/);
    const version=Number(revision?.[1]);
    const generatedAt=root.querySelector('meta[property="dc:modified"]')?.getAttribute('content');
    if(!Number.isSafeInteger(version)||version<1||!Number.isFinite(Date.parse(generatedAt))||
        root.querySelector('[rel="dc:isVersionOf"]')?.getAttribute('href')!=='//en.wikipedia.org/wiki/PGL_Major_Singapore_2026'){
      throw Error('Unexpected article revision');
    }
    const event=JSON.parse(JSON.stringify(bundle.events.find(e=>e.id==='singapore')));
    const teamIds=new Map(Object.entries(event.teams).flatMap(([id,t])=>[[t.name.toUpperCase(),id],[id.toUpperCase(),id]]));
    const team=cell=>{
      const copy=cell.cloneNode(true);
      copy.querySelectorAll('sup.reference').forEach(node=>node.remove());
      const text=copy.textContent.trim().toUpperCase();
      return Object.prototype.hasOwnProperty.call(aliases,text)?aliases[text]:teamIds.get(text);
    };
    let stage=0,round=0,matched=0;
    const schedule=event.schedule={};
    for(const node of root.querySelectorAll('h2,h3,h4,table')){
      if(node.matches('h2')){
        stage=Number(node.textContent.trim().match(/^Stage ([123])$/)?.[1]||0);
        round=0;
      }else if(node.matches('h3,h4')){
        round=Number(node.textContent.trim().match(/^Round ([1-5])$/)?.[1]||0);
      }else if(stage&&round&&node.classList.contains('wikitable')){
        const [header,timing]=node.rows;
        const cells=header?.cells;
        if(!cells||cells.length!==9||!timing||!/^\d[–-]\d$/.test(cells[0].textContent.trim())) continue;
        const a=team(cells[2]),b=team(cells[6]);
        const day=cells[1].textContent.trim().match(/^(November|December) (\d{1,2})$/);
        const time=timing.cells[1]?.textContent.trim().match(/^(\d{2}:\d{2}) SGT$/);
        if(!a||!b||a===b||!day||!time) continue;
        const startsAt=`${event.year}-${months[day[1]]}-${day[2].padStart(2,'0')}T${time[1]}:00+08:00`;
        if(!Number.isFinite(Date.parse(startsAt))) continue;
        const rows=event.stages[stage-1].rounds[round-1];
        const index=rows.findIndex(row=>(row[0]===a&&row[1]===b)||(row[0]===b&&row[1]===a));
        const exists=rows[index];
        const score=[cells[3],cells[5]].map(cell=>cell.textContent.trim());
        const winsNeeded=event.allBo3.includes(stage)||cells[0].textContent.includes('2')?2:1;
        const finished=score.every(value=>/^\d$/.test(value))&&score[0]!==score[1]&&
          Math.max(...score.map(Number))===winsNeeded;
        if(!exists&&rows.length>=[8,8,8,6,3][round-1]) continue;
        if(exists?.length>=4&&finished){
          const order=exists[0]===a?score:[...score].reverse();
          const sameWinner=(exists[2]>exists[3])===(Number(order[0])>Number(order[1]));
          const archivedMapScore=Math.max(exists[2],exists[3])>3&&Math.max(...order.map(Number))===1;
          if(!sameWinner||!archivedMapScore&&(exists[2]!==Number(order[0])||exists[3]!==Number(order[1]))) continue;
        }
        if(!exists||exists.length===2&&finished){
          const row=finished?[a,b,...score.map(Number)]:[a,b];
          if(exists) rows[index]=row;
          else rows.push(row);
        }
        schedule[key(stage,round,a,b)]={startsAt};
        matched++;
      }
    }
    if(matched<16) throw Error('Article no longer exposes the expected fixture tables');
    event.supplementalSource=article;
    event.supplementalLicense=license;
    return {schemaVersion:1,version,generatedAt,source:'Wikipedia contributors (CC BY-SA 4.0)',events:[event]};
  }

  return {overlay,url,article,license};
});
