'use strict';
const $=id=>document.getElementById(id);
const E=window.Major;
const D=window.ELTVData;
const A=window.ELTVAnalysis;
const S=window.ELTVSync;
const W=window.ELTVWikipedia;
const B=window.ELTVBO3;
const repository=window.ELTVProviders.repository(window.ELTV_BUNDLE,localStorage);
const storage='eltv-v2';
const copy={
  menu:['导航','Navigation'],archive:['赛事档案','Major archive'],rules:['赛制图解','Format guide'],settings:['设置','Settings'],board:['Major 模拟','Major simulator'],
  official:['真实赛况','Official results'],recorded:['历史赛果','Archived results'],scenario:['正在推演','What-if scenario'],reset:['复原赛况','Restore results'],
  updating:['正在同步','Syncing'],offline:['离线快照','Offline snapshot'],picture:['封面来源','Cover source'],resultsSource:['赛果来源','Results source'],
  champion:['冠军','Champion'],runner:['亚军','Runner-up'],third:['季军','Third place'],simChampion:['推演冠军','Simulated champion'],
  stages:['比赛阶段','Tournament stages'],stage:['阶段','Stage'],round:['第 {n} 轮','Round {n}'],rounds:['轮次','rounds'],playoffs:['淘汰赛','Playoffs'],
  group:['小组赛','Groups'],swiss:['瑞士轮','Swiss bracket'],quarter:['四分之一决赛','Quarterfinals'],semi:['半决赛','Semifinals'],final:['总决赛','Grand final'],
  thirdMatch:['季军赛','Third-place match'],groupLetter:['{n} 组','Group {n}'],opening:['首轮','Openers'],winners:['胜者战','Winners’ match'],elimination:['淘汰战','Elimination match'],
  decider:['决胜战','Decider'],redraw:['重抽签','Redraw'],extra:['第九名附加赛','Ninth-place decider'],toAdvance:['晋级','Advanced'],out:['淘汰','Eliminated'],
  tbd:['待定','TBD'],prev:['上一阶段','Previous stage'],next:['下一阶段','Next stage'],makePick:['选择 {n} 获胜','Pick {n} to win'],games:['场已结束','played'],
  tap:['点击任意战队改写胜负','Tap a team to change the winner'],bracketEmpty:['完成前一阶段后生成对阵','Complete the previous stage to generate these matchups.'],
  score:['已结束比赛比分','Completed match scores'],show:['显示','Show'],hide:['隐藏','Hide'],accent:['主题色','Theme color'],language:['语言','Language'],
  nav:['导航方式','Navigation layout'],drawer:['侧边栏','Side drawer'],bottom:['底部导航','Bottom navigation'],
  cyan:['冰蓝','Ice blue'],jade:['翡翠','Jade'],amber:['琥珀','Amber'],violet:['紫罗兰','Violet'],pink:['樱花粉','Blossom pink'],
  guideIntro:['从四队小组到三阶段瑞士轮，按年代查看 Major 如何晋级、淘汰和配对。','Explore how teams advanced, were eliminated and were paired, from four-team groups to three Swiss stages.'],
  guideNote:['ELTV 保留历史实录。早期抽签的推演沿原签位递补或按种子重配；2019 的赛果分支用存档首轮顺序作为 Elo 起点。','ELTV retains the historical fixtures. Simulations of early draws use recorded slots or reseed; 2019 branches use the archived opening order as the Elo starting point.'],
  rulesNow:['本届赛制','This edition'],archiveHint:['选择赛事','Choose an event'],restoreDone:['已恢复真实赛果','Official results restored'],
  bundled:['离线档案','Offline archive'],cached:['本地缓存','Cached data'],current:['已同步','Synced'],failed:['数据更新暂不可用','Updates temporarily unavailable'],
  volatile:['已同步 · 当前会话','Synced · this session'],dataSource:['自定义赛事地址','Custom tournament feed'],advanced:['高级设置','Advanced settings'],
  sourceHint:['留空时使用应用的默认数据源。','Leave blank to use the app’s default feed.'],
  updated:['数据更新于 {n}','Data updated {n}'],checkingNext:['即将开赛','Upcoming'],community:['维基百科赛程','Wikipedia fixtures'],
  fallback:['备用赛况 · {n}','Fallback data · {n}'],
  liveMatch:['进行中','Live'],postponed:['延期','Postponed'],cancelled:['取消','Cancelled'],realWinner:['实赛胜者：{n}','Official winner: {n}'],
  saveSource:['保存数据源','Save feed'],badSource:['请输入有效的 HTTPS 数据地址','Enter a valid HTTPS feed address'],
  manual:['手选','Manual'],probability:['概率模拟','Sampled'],pending:['待赛','Pending'],officialShort:['实赛','Official'],
  lock:['锁定赛果','Lock result'],unlock:['解锁赛果','Unlock result'],locked:['这场赛果已锁定','This result is locked'],
  undo:['撤销','Undo'],reroll:['模拟本阶段','Simulate stage'],rerolled:['本阶段已生成模拟赛果','Simulated results generated'],
  analysis:['晋级分析','Advancement analysis'],matchups:['赛程','Bracket'],forecast:['晋级概率','Qualification odds'],
  runForecast:['运行 1,000 次模拟','Run 1,000 trials'],scenarioMatch:['对比单场胜负','Compare a match'],overall:['总体概率','Overall probabilities'],
  advance:['晋级','Advance'],eliminate:['淘汰','Eliminated'],records:['最终战绩','Final records'],paths:['晋级路径','Advancement paths'],
  probabilityHint:['以真实、手选和锁定赛果为条件。优先使用数据源提供的 Elo，否则以种子作弱先验。结果为模型估计。','Conditions on official, manual and locked results. Uses supplied Elo when available, otherwise a weak seed prior. These are model estimates.'],
  analysisUnavailable:['请切换到参赛队伍已确定的瑞士轮。若名单由推演产生，请先锁定上一阶段的模拟赛果。','Select a Swiss stage with a known field. If it depends on a simulated stage, lock the upstream simulated results first.'],
  running:['正在抽样','Simulating'],failedAnalysis:['无法完成该分支模拟','This scenario could not be simulated'],
  impact:['晋级变化（百分点）','Advance change (pp)'],wonBy:['{n} 胜出','{n} wins'],chooseTeam:['选择战队','Choose a team'],
  winStep:['胜','W'],lossStep:['负','L'],
  finishedAt:['赛程时间','Scheduled start'],

  historicBadge:['已完赛','Completed'],ongoingBadge:['进行中','In progress'],version:['Counter-Strike Major 档案','Counter-Strike Major archive'],
};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let store={};
try { store=JSON.parse(localStorage.getItem(storage))||{}; } catch {}
const prefs=store.prefs={lang:'zh',accent:'cyan',nav:'bottom',score:true,...store.prefs};
if(store.layoutVersion!==3){prefs.nav='bottom';store.layoutVersion=3;}
store.edits ||= {};
store.locks ||= {};
store.undo ||= {};

let catalogue=repository.catalogue(resultsUrls());
let followCurrent=true;
let event=S.currentEvent(catalogue);
let selected=0,model,officialMatches,officialFixtures,requestId=0;
const nativeRequests=new Map();
const resultSyncs=new Map(), resultStatuses=new Map();
let livePacket,liveExpiry;
let noticeTimer;
let analysisOpen=false,forecastResult=null,analysisRun=0,analysisTarget='',analysisTeam='';
const drawer=$('drawer');
const destinations={board:'▥',archive:'☷',rules:'▤',settings:'⚙︎'};
const pageFromLocation=()=>['archive','rules','settings'].find(key=>'#'+key===location.hash)||'';
let page=pageFromLocation();
let boardPosition={x:0,y:0};
history.scrollRestoration='manual';

function tr(key,n) {return copy[key][prefs.lang==='en'?1:0].replace('{n}',n??'');}
function bilingual(row) {return row[prefs.lang==='en'?1:0];}
function save() {
  store.event=event.id;
  try {localStorage.setItem(storage,JSON.stringify(store));} catch {}
}
function picks() {return store.edits[event.id]||{};}
function locks() {return store.locks[event.id]||{};}
function stateHistory(){return store.undo[event.id] ||= [];}
function recalc() {
  model=E.build(event,picks(),{locks:locks()});
  const fixtures=E.build(event).stages.flatMap(stage=>stage.rounds.flatMap(round=>round.matches)).filter(m=>m.a&&m.b);
  officialFixtures=new Set(fixtures.map(match=>match.id));
  officialMatches=new Map(fixtures.filter(match=>match.realWinner).map(match=>[match.id,match.realWinner]));
}
function clearAnalysis(){analysisRun++;forecastResult=null;analysisTarget='';analysisTeam='';}
function changeState(edits,locked){
  const stack=stateHistory();
  stack.push({edits:picks(),locks:locks()});
  if(stack.length>20) stack.shift();
  store.edits[event.id]=edits;
  store.locks[event.id]=locked;
  clearAnalysis();
  recalc();
  save();
  renderBoard();
}
function undo(){
  const state=stateHistory().pop();
  if(!state) return;
  store.edits[event.id]=state.edits;
  store.locks[event.id]=state.locks;
  clearAnalysis();
  recalc();
  save();
  renderBoard();
}
function lastReady() {return Math.max(0,model.stages.length-1);}
function tell(key) {
  $('notice').textContent=tr(key);
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('notice').textContent='',2600);
}
function name(id) {return id?esc(event.teams[id]?.name||id):tr('tbd');}
function logo(id) {
  const team=event.teams[id];
  if(team?.logoImage) return `<img src="${esc(team.logoImage.data)}" class="team-logo" title="${esc(team.logoImage.credit)}" alt="">`;
  const key=team?.logo||id;
  const ext=window.LOGOS[key];
  return ext?`<img src="logos/${esc(key)}.${ext}" class="team-logo" alt="">`:
    `<span aria-hidden="true" class="team-logo team-letters">${id?esc(team?.tag||id.slice(0,4)):'?'}</span>`;
}
function label(stageIndex) {
  if(stageIndex===event.stages.length) return tr('playoffs');
  if(event.stages[stageIndex].kind!=='swiss') return tr('group');
  const labels=event.year===2024?['Opening','Elimination']:
    event.year<=2023&&event.stages.length===2?
    (prefs.lang==='zh'?['挑战者阶段','传奇阶段']:['Challengers','Legends']):[];
  return labels[stageIndex]||'Stage '+(stageIndex+1);
}
function stamp(value) {
  return new Intl.DateTimeFormat(prefs.lang==='en'?'en-GB':'zh-CN',{
    month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
  }).format(new Date(value));
}

function renderNavigation() {
  document.documentElement.lang=prefs.lang==='en'?'en':'zh-CN';
  document.documentElement.dataset.accent=prefs.accent;
  document.body.dataset.nav=prefs.nav;
  const chromeColor=getComputedStyle(document.documentElement).getPropertyValue('--top').trim();
  document.querySelector('meta[name="theme-color"]').content=chromeColor;
  window.MajorAndroid?.setChromeColor?.(chromeColor);
  $('menu').setAttribute('aria-label',tr('menu'));
  $('mast-status').hidden=Boolean(page);
  drawer.setAttribute('aria-label',tr('menu'));
  const links=Object.entries(destinations).map(([key,mark])=>
    `<button data-act="page" data-value="${key}" aria-current="${key===(page||'board')?'page':'false'}"><span aria-hidden="true">${mark}</span>${tr(key)}</button>`).join('');
  $('drawer-links').innerHTML=links;
  $('dock').setAttribute('aria-label',tr('menu'));
  $('dock').hidden=prefs.nav!=='bottom';
  $('dock').innerHTML=links;
}

function renderBoard() {
  const lastX=$('board-scroll')?.scrollLeft||0;
  const focused=document.activeElement?.dataset;
  const artwork=window.COVERS[event.id];
  const official=event.ranks?null:E.build(event);
  const upcoming=Date.parse(event.startsAt)>Date.now();
  const ongoing=Boolean(official&&!official.champion);
  const fullTitle=esc(event.title)+' <span>'+event.year+'</span>';
  $('mast-status').innerHTML=`<span class="status-led ${model.dirty?'branch':ongoing?'live':''}"></span>${tr(model.dirty?'scenario':ongoing?'official':'recorded')}`;
  $('hero').innerHTML=`
    ${artwork?.path?`<img class="hero-image ${esc(artwork.kind)}" src="${esc(artwork.path)}" alt="">`:''}
    <div class="hero-shade"></div>
    <div class="hero-content">
      <div class="event-meta"><span>${event.year>=2024?'CS2':'CS:GO'}</span><span>${esc(prefs.lang==='en'?event.cityEn:event.city)}</span><span>${tr(upcoming?'checkingNext':ongoing?'ongoingBadge':'historicBadge')}</span></div>
      <h1 id="event-title">${fullTitle}</h1>
    </div>`;
  const baseline=event.ranks||(ongoing?null:[[official.champion],[official.runnerUp],official.third]);
  const podium=baseline?`<div class="podium">${baseline.map((list,i)=>`<div class="medal medal-${i}">
    <span class="medal-caption">${tr(['champion','runner','third'][i])}</span>
    <div class="medal-teams">${list.filter(Boolean).map(id=>`<span>${logo(id)} <b>${name(id)}</b></span>`).join('')||'—'}</div>
  </div>`).join('')}</div>`:'';
  const predicted=model.dirty&&model.champion?`<div class="sim-champ">${tr('simChampion')} · ${logo(model.champion)} <b>${name(model.champion)}</b></div>`:'';
  $('podium').innerHTML=podium+predicted;
  $('stages').setAttribute('aria-label',tr('stages'));
  $('stages').innerHTML=Array.from({length:event.stages.length+1},(_,i)=>`<button data-act="stage" data-value="${i}" aria-current="${i===selected?'step':'false'}">${label(i)}</button>`).join('');
  $('stage-action').innerHTML=`<button class="restore" data-act="restore" ${Object.keys(picks()).length||Object.keys(locks()).length?'':'disabled'}><span aria-hidden="true">↺</span> ${tr('reset')}</button>`;
  const shown=model.stages[selected];
  const stageTitle=tr(selected===event.stages.length?'playoffs':event.stages[selected].kind==='swiss'?'swiss':'group');
  const eligible=shown?.rounds.some(r=>r.matches.some(m=>m.a&&m.b&&(!m.winner||m.source==='probability'&&!m.locked)));
  $('board-section').innerHTML=`<div class="board-head">
    <div><h2>${analysisOpen?tr('analysis'):stageTitle}</h2><p>${analysisOpen?label(selected):tr('tap')}</p></div>
    <div class="board-controls">
      <button data-act="navigate" data-value="-1" aria-label="${tr('prev')}" ${selected===0?'disabled':''}>‹</button>
      <button data-act="navigate" data-value="1" aria-label="${tr('next')}" ${selected===event.stages.length?'disabled':''}>›</button>
    </div></div>
    <div class="scenario-tools">
      <div class="view-tabs" role="group" aria-label="${tr('board')}">
        <button data-act="analysis" data-value="off" aria-pressed="${!analysisOpen}">${tr('matchups')}</button>
        <button data-act="analysis" data-value="on" aria-pressed="${analysisOpen}">${tr('analysis')}</button>
      </div>
      <div class="scenario-actions">
        <button data-act="undo" ${stateHistory().length?'':'disabled'}>${tr('undo')}</button>
        <button data-act="reroll" ${eligible?'':'disabled'}>${tr('reroll')}</button>
      </div>
    </div>
    ${analysisOpen?`<div id="analysis-panel">${renderAnalysis()}</div>`:
      `<div class="board-scroll" id="board-scroll" tabindex="0">${formatBoard(shown)}</div>`}`;
  if($('board-scroll')) {
    $('board-scroll').scrollLeft=lastX;
    paintFlows();
  }
  if(focused?.match) Array.from(document.querySelectorAll('[data-match]')).find(el=>el.dataset.match===focused.match&&
    el.dataset.act===focused.act&&el.dataset.value===focused.value)?.focus({preventScroll:true});
  $('footer').innerHTML=`<span>${syncBadge()}</span>
    <span><a href="${esc(event.source)}">${tr('resultsSource')}</a>${event.scoreSource?` <i>·</i> <a href="${esc(event.scoreSource)}">BO3.gg</a>`:''}${event.supplementalSource?` <i>·</i> <a href="${esc(event.supplementalSource)}">${tr('community')}</a> <a href="${esc(event.supplementalLicense||W.license)}">CC</a>`:''}${artwork?.source?` <i>·</i> <a href="${esc(artwork.source)}">${tr('picture')}</a>`:''}</span>`;
}

const swissLanes=[
  [['0–0',8]],
  [['1–0',4],['0–1',4]],
  [['2–0',2],['1–1',4],['0–2',2]],
  [['2–1',3],['1–2',3]],
  [['2–2',3]],
];

function card(m,bo) {
  const side=id=>{
    const result=m?.winner===id&&id?' win':m?.loser===id&&id?' loss':'';
    const attrs=m&&m.a&&m.b?`data-act="pick" data-match="${esc(m.id)}" data-value="${esc(id)}" aria-label="${esc(tr('makePick',event.teams[id]?.name||id))}" ${m.locked?'aria-disabled="true"':''}`:'disabled';
    return `<button class="team${result}" ${attrs} title="${name(id)}">${logo(id)}<span>${name(id)}</span></button>`;
  };
  const score=prefs.score&&m?.score?m.score.join(' : '):'';
  const context=m&&window.ELTVMatchContext.context(event,m);
  const start=context?.startsAt;
  const matchStatus={live:'liveMatch',cancelled:'cancelled',postponed:'postponed'};
  const status=m?.source==='official'?'officialShort':m?.source==='pending'?(matchStatus[context?.status]||'pending'):m?.source;
  const real=m&&officialMatches.get(m.id);
  const conflict=real&&m.winner&&real!==m.winner;
  const label=m?tr(m.locked?'unlock':'lock')+' · '+name(m.a)+' / '+name(m.b):'';
  const detail=[start&&tr('finishedAt')+' · '+stamp(start),conflict&&tr('realWinner',event.teams[real]?.name||real)].filter(Boolean).join(' · ');
  const matchTime=start&&!m.winner?new Intl.DateTimeFormat(prefs.lang==='en'?'en-GB':'zh-CN',{
    hour:'2-digit',minute:'2-digit',hourCycle:'h23',
  }).format(new Date(start)):'';
  const live=m&&officialFixtures.has(m.id)&&!real&&livePacket?.expiresAt>Date.now()?livePacket.matches.get(event.id+':'+m.id):null;
  const liveText=live&&bo===live.bestOf?[tr('liveMatch'),
    (live.teams[0]===m.a?live.series:[...live.series].reverse()).join('–'),
    live.map?.replace(/^de_/,''),
    live.roundScore&&(live.teams[0]===m.a?live.roundScore:[...live.roundScore].reverse()).join('–'),
  ].filter(Boolean).join(' · '):'';
  return `<div class="fixture ${m?.changed?'edited':''}" data-outcome="${m?.source||'pending'}" ${detail?`title="${esc(detail)}"`:''}>
    ${side(m?.a)}<div class="fixture-mid">${score?`<b>${score}</b>`:''}<small>${bo?'BO'+bo:'VS'}</small>
    ${matchTime?`<small><time datetime="${esc(start)}" aria-label="${esc(stamp(start))}">${esc(matchTime)}</time></small>`:''}
    ${liveText?`<small class="outcome-label" data-live-score>${esc(liveText)}</small>`:''}
    ${status&&status!=='pending'?`<small class="outcome-label">${tr(status)}</small>`:''}
    ${conflict?`<small class="outcome-label result-conflict">${esc(tr('realWinner',event.teams[real]?.tag||real))}</small>`:''}
    ${m?.winner?`<button class="lock-pick" aria-label="${label}" aria-pressed="${m.locked}" data-act="lock" data-match="${esc(m.id)}"><i aria-hidden="true"></i></button>`:''}
    </div>${side(m?.b)}
  </div>`;
}

const sampleCount=1000;
const pct=(wins,total)=>(100*wins/total).toLocaleString(prefs.lang==='en'?'en':'zh-CN',{maximumFractionDigits:1})+'%';

function renderAnalysis(){
  const certain=E.build(event,A.condition(picks(),locks()),{locks:locks()});
  const current=certain.stages[selected];
  if(current?.kind!=='swiss'||!current.teams) return `<p class="analysis-lead">${tr('analysisUnavailable')}</p>`;
  const candidates=current.rounds.flatMap(r=>r.matches).filter(m=>m.a&&m.b&&!m.locked)
    .sort((a,b)=>Number(Boolean(a.realWinner))-Number(Boolean(b.realWinner)));
  return `<p class="analysis-lead">${tr('probabilityHint')}</p>
    <div class="analysis-controls">
      <label for="analysis-match">${tr('scenarioMatch')}
        <select id="analysis-match"><option value="">${tr('overall')}</option>
          ${candidates.map(m=>`<option value="${esc(m.id)}" ${analysisTarget===m.id?'selected':''}>
          ${tr('round',m.r)} · ${name(m.a)} / ${name(m.b)}</option>`).join('')}
        </select>
      </label>
      <button data-act="forecast">${tr('runForecast')}</button>
    </div>
    <div class="analysis-progress" role="status"></div>
    <div class="analysis-output">${forecastResult?renderForecast(forecastResult):''}</div>`;
}

function renderForecast(data){
  const {left,right,teams,trials,target}=data;
  const meter=wins=>`<div class="forecast-meter">${pct(wins,trials)}<progress max="${trials}" value="${wins}" aria-label="${pct(wins,trials)}"></progress></div>`;
  const team=id=>`<span class="forecast-team">${logo(id)}<b>${name(id)}</b></span>`;
  const table=(head,rows)=>`<div class="forecast-scroll"><table class="forecast-table">
    <thead><tr><th scope="col">${tr('chooseTeam')}</th>${head.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead>
    <tbody>${rows}</tbody></table></div>`;
  if(right){
    const delta=id=>right[id].advance-left[id].advance;
    const others=teams.filter(id=>id!==target.a&&id!==target.b).sort((a,b)=>Math.abs(delta(b))-Math.abs(delta(a)));
    const body=others.map(id=>{
      const d=100*delta(id)/trials;
      return `<tr><td>${team(id)}</td><td>${meter(left[id].advance)}</td><td>${meter(right[id].advance)}</td>
        <td class="${d>0?'delta-plus':d<0?'delta-minus':''}">${d>0?'+':''}${d.toFixed(1)}</td></tr>`;
    }).join('');
    return table([tr('wonBy',name(target.a)),tr('wonBy',name(target.b)),tr('impact')],body);
  }
  const sorted=[...teams].sort((a,b)=>left[b].advance-left[a].advance||left[b].champion-left[a].champion);
  const active=analysisTeam&&left[analysisTeam]?analysisTeam:sorted[0];
  const rows=sorted.map(id=>{
    const stat=left[id];
    const records=Object.entries(stat.records).sort(([a],[b])=>b.localeCompare(a))
      .map(([record,count])=>`<span>${record} · ${pct(count,trials)}</span>`).join('');
    return `<tr><td>${team(id)}</td><td>${meter(stat.advance)}</td><td>${pct(stat.eliminated,trials)}</td>
      <td>${pct(stat.champion,trials)}</td><td><div class="forecast-records">${records}</div></td></tr>`;
  }).join('');
  const path=`<div class="analysis-team"><label for="path-team">${tr('paths')}
    <select id="path-team">${sorted.map(id=>`<option value="${esc(id)}" ${id===active?'selected':''}>${name(id)}</option>`).join('')}</select>
    </label><div class="path-tree" id="path-tree">${pathTree(left[active].paths,trials)}</div></div>`;
  return table([tr('advance'),tr('eliminate'),tr('champion'),tr('records')],rows)+path;
}

function pathTree(paths,trials){
  const prefixes=new Map([['',trials]]);
  for(const [sequence,count] of Object.entries(paths)){
    for(let i=1;i<=sequence.length;i++){
      const prefix=sequence.slice(0,i);
      prefixes.set(prefix,(prefixes.get(prefix)||0)+count);
    }
  }
  function branches(prefix){
    const children=['W','L'].map(edge=>prefix+edge).filter(key=>prefixes.has(key));
    if(!children.length) return '';
    return `<ul>${children.map(key=>{
      const wins=key.split('W').length-1, losses=key.length-wins, edge=key.slice(-1);
      return `<li data-branch="${edge}"><span>${tr(edge==='W'?'winStep':'lossStep')} · ${wins}–${losses} · ${pct(prefixes.get(key),trials)}</span>${branches(key)}</li>`;
    }).join('')}</ul>`;
  }
  return `<ul><li><span>0–0 · 100%</span>${branches('')}</li></ul>`;
}

async function runForecast(){
  const generation=++analysisRun;
  const controls=$('analysis-panel');
  if(!controls) return;
  analysisTarget=$('analysis-match').value;
  const start=controls.querySelector('[data-act="forecast"]');
  const progress=controls.querySelector('.analysis-progress');
  const owner=controls.querySelector('.analysis-output');
  start.disabled=true;
  progress.innerHTML=`<progress max="${sampleCount}" value="0"></progress><span>${tr('running')}</span>`;
  const meter=progress.querySelector('progress');
  try {
    const session=A.createSession({event,stage:selected+1,edits:picks(),locks:locks(),matchId:analysisTarget,
      seed:Math.floor(Math.random()*0x100000000)});
    let done=0;
    while(done<sampleCount){
      if(generation!==analysisRun) return;
      const end=Math.min(sampleCount,done+30);
      for(;done<end;done++) session.step(done);
      meter.value=done;
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(generation!==analysisRun) return;
    forecastResult=session.result(sampleCount);
    progress.textContent='';
    owner.innerHTML=renderForecast(forecastResult);
  } catch {
    if(generation===analysisRun) progress.textContent=tr('failedAnalysis');
  } finally {
    if(generation===analysisRun) start.disabled=false;
  }
}
document.addEventListener('change',event=>{
  if(event.target.id==='analysis-match'){
    analysisRun++;
    analysisTarget=event.target.value;
    forecastResult=null;
    const panel=$('analysis-panel');
    panel.querySelector('.analysis-output').textContent='';
    panel.querySelector('.analysis-progress').textContent='';
    panel.querySelector('[data-act="forecast"]').disabled=false;
  }
  if(event.target.id==='path-team'&&forecastResult){
    analysisTeam=event.target.value;
    $('path-tree').innerHTML=pathTree(forecastResult.left[analysisTeam].paths,forecastResult.trials);
  }
});

function finishGroup(records,status,stage) {
  return records.map(rec=>{
    const count=rec==='3–0'||rec==='0–3'?2:3;
    const teams=(stage?.ranking||[]).filter(x=>x.w+'–'+x.l===rec);
    return `<section class="finish ${status}" data-record="${rec}"><header><strong>${rec}</strong><span>${tr(status)}</span></header>
    <div class="finish-teams">${Array.from({length:count},(_,i)=>{
      const id=teams[i]?.id;
      return `<span title="${name(id)}">${logo(id)}${id?`<small>${name(id)}</small>`:''}</span>`;
    }).join('')}</div></section>`;
  }).join('');
}

function formatBoard(stage) {
  const config=event.stages[selected];
  const kind=config?.kind||'playoffs';
  const there=stage?.rounds||[];
  const col=(title,body,i)=>`<div class="column" data-column="${i}"><div class="column-title"><h3>${title}</h3></div>${body}</div>`;
  const lane=(label,body,klass='',record='')=>`<section class="lane ${klass}" data-record="${record}"><div class="lane-title">${label}</div><div class="fixtures">${body}</div></section>`;
  const note=stage?'':`<p class="empty-note">${tr('bracketEmpty')}</p>`;
  if(kind==='swiss') {
    const cols=swissLanes.map((lanes,i)=>{
      const matches=there[i]?.matches||[];
      const slate=lanes.map(([record,total])=>{
        const games=matches.filter(x=>x.record===record);
        const adv=record.charAt(0)==='2',out=record.charAt(2)==='2';
        return lane(record,Array.from({length:total},(_,k)=>card(games[k],games[k]?.bo)).join(''),
          adv&&out?'decisive':adv?'adv':out?'elim':'',record);
      });
      if(i===3){slate.unshift(finishGroup(['3–0'],'toAdvance',stage));slate.push(finishGroup(['0–3'],'out',stage));}
      if(i===4){slate.unshift(finishGroup(['3–1','3–2'],'toAdvance',stage));slate.push(finishGroup(['1–3','2–3'],'out',stage));}
      return col(tr('round',i+1),slate.join(''),i+1);
    });
    if(config.extra) cols.push(col(tr('extra'),[6,7].map((r,i)=>lane(tr('round',i+1),card(there[r-1]?.matches[0],1))).join(''),6));
    return note+`<div class="horizontal swiss-board" data-columns="${cols.length}"><canvas class="flow" aria-hidden="true"></canvas>${cols.join('')}</div>`;
  }
  if(kind==='playoffs'){
    const cols=['quarter','semi','final'].map((phase,i)=>{
      const cards=Array.from({length:[4,2,event.thirdPlace?2:1][i]},(_,j)=>{
        const suffix=i===2?(j?tr('thirdMatch'):tr('final')):tr(phase)+' '+(j+1);
        return lane(suffix,card(there[i]?.matches[j],i===2&&!j?event.finalBo:3),'playoff-lane',String(j));
      });
      return col(tr(phase),cards.join(''),i+1);
    });
    return note+`<div class="horizontal playoff-board"><canvas class="flow" aria-hidden="true"></canvas>${cols.join('')}</div>`;
  }
  const count=kind==='redraw'?4:3;
  const cols=Array.from({length:count},(_,i)=>{
    const rnd=there[i]?.matches||[];
    const groups=Array.from({length:4},(_,j)=>{
      const group=(kind==='redraw'&&i>=2?'EFGH':'ABCD')[j];
      const items=rnd.filter(m=>m.record===group);
      return lane(tr('groupLetter',group),items.map(m=>`<div class="match-caption">${tr(m.caption)}</div>${card(m,m.bo)}`).join(''));
    });
    const title=i===0?tr('opening'):i===count-1?tr('decider'):kind==='redraw'&&i===2?tr('redraw'):tr('round',i+1);
    return col(title,groups.join(''),i+1);
  });
  return note+`<div class="horizontal group-board ${count===4?'four':''}">${cols.join('')}</div>`;
}

function paintFlows() {
  const canvas=document.querySelector('.flow');
  if(!canvas) return;
  const grid=canvas.parentElement;
  const area=grid.getBoundingClientRect();
  const dpr=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(area.width*dpr);
  canvas.height=Math.round(area.height*dpr);
  const pen=canvas.getContext('2d');
  pen.scale(dpr,dpr);
  const join=(left,right,color)=>{
    if(!left||!right) return;
    const start=left.getBoundingClientRect(),end=right.getBoundingClientRect();
    const x1=start.right-area.left, x2=end.left-area.left;
    const y1=start.top+start.height*.5-area.top, y2=end.top+end.height*.5-area.top;
    const mid=(x1+x2)/2;
    pen.beginPath();
    pen.strokeStyle=color;
    pen.lineWidth=1.2;
    pen.moveTo(x1,y1);
    pen.bezierCurveTo(mid,y1,mid,y2,x2,y2);
    pen.stroke();
  };
  const columns=Array.from(grid.querySelectorAll('.column'));
  const find=(col,key)=>col?.querySelector(`[data-record="${key}"]`);
  if(grid.classList.contains('playoff-board')){
    for(let i=0;i<4;i++) join(find(columns[0],i),find(columns[1],Math.floor(i/2)),'#599477');
    for(let i=0;i<2;i++) join(find(columns[1],i),find(columns[2],0),'#599477');
    return;
  }
  columns.slice(0,4).forEach((column,i)=>{
    for(const lane of column.querySelectorAll('.lane')){
      const [w,l]=lane.dataset.record.split('–').map(Number);
      if(!Number.isFinite(l)) continue;
      join(lane,find(columns[i+1],(w+1)+'–'+l),'#4c8a70');
      join(lane,find(columns[i+1],w+'–'+(l+1)),'#855666');
    }
  });
}

function editionGuide() {
  const english=prefs.lang==='en';
  const config=event.stages[selected]||event.stages[event.stages.length-1];
  const guideStage=Math.min(selected+1,event.stages.length);
  const all=event.allBo3.includes(guideStage);
  const format=(i,rec)=>{
    if(all||event.id==='london'&&i===4) return 'BO3';
    if(event.seeding==='draw'||event.id==='london') return 'BO1';
    return rec.includes('2')?'BO3':'BO1';
  };
  let table;
  if(config.kind==='swiss'){
    table=`<table class="guide-table"><thead><tr><th>${tr('rounds')}</th><th>${english?'Match pools · count · series':'战绩组 · 场次 · 赛制'}</th></tr></thead>
      <tbody>${swissLanes.map((pools,i)=>`<tr><th>${tr('round',i+1)}</th><td>${pools.map(([rec,n])=>
        `<span>${rec} <small>×${n} · ${format(i,rec)}</small></span>`).join('')}</td></tr>`).join('')}</tbody></table>`;
  } else {
    const sequence=config.kind==='redraw'?
      (english?['Upper rounds','4 winners advance','12 teams redrawn','4 lower winners advance']:['上半区','4 支胜队晋级','12 支队伍重抽','4 支败者组优胜队晋级']):
      (english?['Openers','Winners / elimination','Decider','Top two advance']:['首轮','胜者战 / 淘汰战','决胜战','小组前二晋级']);
    table=`<div class="diagram">${sequence.map(step=>`<span>${step}</span>`).join('')}</div>`;
  }
  return `<div class="edition-guide"><h3>${tr('rulesNow')} · ${label(guideStage-1)}</h3>${table}<div class="edition-rule">
    ${tr('quarter')} · BO3 → ${tr('semi')} · BO3 → ${tr('final')} · BO${event.finalBo}
    ${event.thirdPlace?`<br>${tr('thirdMatch')} · BO3`:''}</div></div>`;
}

function renderSection() {
  const era = year => year>=2024?'CS2':'CS:GO';
  let section='';
  if (page==='archive') {
    section=['CS2','CS:GO'].map(type=>`<section class="archive-era"><h3>${type}</h3><div>
      ${catalogue.filter(item=>era(item.year)===type).map(item=>`<button class="event-choice" aria-current="${item===event}" data-act="event" data-value="${item.id}">
        <span>${esc(item.title)}<small>${esc(prefs.lang==='en'?item.cityEn:item.city)}</small></span><b>${item.year}</b>
      </button>`).join('')}</div></section>`).join('');
  } else if(page==='settings') {
    const buttons=(key,options, field=key)=>`<div class="setting"><h3>${tr(key)}</h3><div class="options">${options.map(([value,title])=>
      `<button data-act="setting" data-field="${field}" data-value="${value}" aria-pressed="${String(prefs[field])===value}">${key==='accent'?`<i data-swatch="${value}"></i>`:''}${title}</button>`).join('')}</div></div>`;
    section=buttons('score',[['true',tr('show')],['false',tr('hide')]])+
      buttons('accent',['cyan','jade','amber','violet','pink'].map(x=>[x,tr(x)]))+
      buttons('language',[['zh','简体中文'],['en','English']],'lang')+
      buttons('nav',[['drawer',tr('drawer')],['bottom',tr('bottom')]])+
      `<details class="setting"><summary>${tr('advanced')}</summary><form id="source-form"><h3><label for="source-url">${tr('dataSource')}</label></h3>
        <p class="guide-intro">${tr('sourceHint')}</p><div class="source-input">
        <input id="source-url" type="url" inputmode="url" value="${esc(prefs.source||'')}" placeholder="https://…/current.json">
        <button type="submit">${tr('saveSource')}</button></div>${syncBadge()}</form></details>`;
  } else {
    const edition=event.stages.length===3?(event.year>=2026?'2026':'2024–2025'):
      event.year>=2024?'2024–2025':event.year>=2019?'2019–2023':event.year>=2017?'2017–2018':'2013–2016';
    section=`${editionGuide()}<p class="guide-intro">${tr('guideIntro')}</p>${window.RULES.map((rule,i)=>
      `<details class="rule" ${rule.years===edition?'open':''}>
      <summary><span>${rule.years}</span><b>${bilingual(rule.name)}</b></summary>
      <div class="rule-content"><div class="diagram" aria-label="${tr('stages')}">
      ${(prefs.lang==='en'?rule.diagramEn:rule.diagram).map(text=>`<span>${text}</span>`).join('')}</div>
      ${rule.body.map(row=>`<p>${bilingual(row)}</p>`).join('')}
      ${rule.years===edition?`<p class="edition-rule"><b>${tr('rulesNow')}</b> · ${esc(event.title)} ${event.year} · BO${event.finalBo}</p>`:''}
      <a href="${rule.link[2]}">${rule.link[prefs.lang==='en'?1:0]}</a></div>
      </details>`).join('')}<p class="guide-intro">${tr('guideNote')}</p>`;
  }
  $('section-title').textContent=tr(page);
  $('section-content').innerHTML=section;
}

function render() {
  renderNavigation();
  $('board-page').hidden=Boolean(page);
  $('section-page').hidden=!page;
  if(page) renderSection();
  else renderBoard();
}

function openDrawer() {
  if(drawer.open) return;
  drawer.showModal();
  $('menu').setAttribute('aria-expanded','true');
}

drawer.addEventListener('close',()=>$('menu').setAttribute('aria-expanded','false'));

function showPage(next) {
  if(next===page) return;
  if(!page){
    analysisRun++;
    boardPosition={x:$('board-scroll')?.scrollLeft||0,y:window.scrollY};
  }
  page=next;
  render();
  if(page) {
    window.scrollTo(0,0);
    $('section-title').focus({preventScroll:true});
  } else {
    if($('board-scroll')) $('board-scroll').scrollLeft=boardPosition.x;
    window.scrollTo(0,boardPosition.y);
    (prefs.nav==='drawer'?$('menu'):$('stages').querySelector('[aria-current="step"]'))?.focus({preventScroll:true});
  }
}

function openPage(next) {
  if(drawer.open) drawer.close();
  if(next==='board'){if(page) returnToBracket();return;}
  if(next===page) return;
  if(page) history.replaceState(history.state,'','#'+next);
  else history.pushState({returnToBracket:true},'','#'+next);
  showPage(next);
}

function returnToBracket() {
  if(history.state?.returnToBracket) history.back();
  else {
    history.replaceState(null,'',location.pathname+location.search);
    showPage('');
  }
}

window.addEventListener('popstate',()=>showPage(pageFromLocation()));

function chooseStage(i) {
  if(i<0||i>event.stages.length||i===selected) return;
  selected=i;
  clearAnalysis();
  renderBoard();
  if($('board-scroll')) $('board-scroll').scrollLeft=0;
}
function recordPick(id,winner) {
  const m=model.stages[selected]?.rounds.flatMap(r=>r.matches).find(x=>x.id===id);
  if(!m||!m.a||!m.b||!([m.a,m.b].includes(winner))) return;
  if(m.locked){tell('locked');return;}
  if(m.winner===winner&&m.source!=='probability') return;
  const revised=Object.fromEntries(Object.entries(picks()).filter(([key])=>{
    const [s,r]=key.split(':').map(Number);
    return key!==id&&(locks()[key]||s<m.s||(s===m.s&&r<=m.r));
  }));
  if(winner!==m.realWinner) revised[id]={winner,source:'manual'};
  changeState(revised,locks());
}

function toggleLock(id){
  const m=model.stages[selected]?.rounds.flatMap(r=>r.matches).find(x=>x.id===id);
  if(!m?.winner) return;
  const locked={...locks()};
  if(m.locked) delete locked[id];
  else locked[id]=m.source==='official' ? {source:m.source,winner:m.winner,a:m.a,score:m.score} : true;
  changeState(picks(),locked);
}

function reroll(){
  const next=A.reroll(event,selected+1,picks(),locks(),Math.floor(Math.random()*0x100000000));
  if(JSON.stringify(next)===JSON.stringify(picks())) return;
  changeState(next,locks());
  tell('rerolled');
}

function syncBadge() {
  const urls=resultsUrls();
  const fresh=urls.find(url=>['current','volatile'].includes(resultStatuses.get(url)));
  const cached=urls.find(url=>repository.cached(url));
  const release=(fresh||cached)?repository.cached(fresh||cached).data:repository.bundled;
  const elapsed=Math.max(0,Math.floor((Date.now()-Date.parse(release.generatedAt))/60000));
  const when=elapsed<60 ? new Intl.RelativeTimeFormat(prefs.lang==='en'?'en':'zh-CN',{numeric:'auto'}).format(-elapsed,'minute')
    : stamp(release.generatedAt);
  const allFailed=urls.every(url=>resultStatuses.get(url)==='failed');
  const status=fresh?resultStatuses.get(fresh):allFailed?'failed':cached?'cached':
    urls.some(url=>resultStatuses.get(url)==='updating')?'updating':'bundled';
  const label=fresh&&fresh!==urls[0]&&resultStatuses.get(urls[0])==='failed'?tr('fallback',when):
    status==='current'?tr('updated',when):tr(status);
  return `<span class="sync-label" role="status" title="v${release.version} · ${stamp(release.generatedAt)}">${esc(label)}</span>`;
}

function renderSync(refreshBoard=false) {
  if(!page&&refreshBoard) {renderBoard();return;}
  const label=document.querySelector(page==='settings'?'#source-form .sync-label':'#footer .sync-label');
  if(label) label.outerHTML=syncBadge();
}

function resultsUrls(){
  return [...new Set([prefs.source||window.ELTV_DEFAULT_FEED,window.MajorAndroid&&B.url,W.url].filter(Boolean))];
}

function applyRelease(raw,url){
  if(url===W.url) raw=JSON.stringify(W.overlay(raw,repository.bundled,D.key,document));
  if(url===B.url) raw=JSON.stringify(B.overlay(raw,repository.bundled,repository.cached(url)?.data));
  const saved=repository.accept(raw,url);
  catalogue=repository.catalogue(resultsUrls());
  const latest=followCurrent&&!model.dirty?S.currentEvent(catalogue):catalogue.find(x=>x.id===event.id)||S.currentEvent(catalogue);
  if(JSON.stringify(latest)!==JSON.stringify(event)){
    const sameEvent=latest.id===event.id;
    const autoJump=!sameEvent||(selected===lastReady()&&!model.dirty);
    clearAnalysis();
    event=latest;
    recalc();
    selected=autoJump?lastReady():Math.min(selected,event.stages.length);
    if(page==='archive'||page==='rules') renderSection();
    else renderSync(true);
  }
  return saved;
}

async function download(url) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try {
    const response=await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'omit',redirect:'error'});
    if(!response.ok){
      const error=Error('Network unavailable');
      error.retryAfterMs=S.retryDelay(response.headers.get('Retry-After'));
      throw error;
    }
    if(Number(response.headers.get('content-length'))>D.maxBytes) throw Error('Oversized data');
    const reader=response.body.getReader();
    const decoder=new TextDecoder('utf-8',{fatal:true});
    let raw='', size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done) return raw+decoder.decode();
      size+=value.length;
      if(size>D.maxBytes){await reader.cancel();throw Error('Oversized data');}
      raw+=decoder.decode(value,{stream:true});
    }
  }finally{clearTimeout(timer);}
}

function requestFeed(url){
  if(!window.MajorAndroid) return download(url);
  return new Promise((resolve,reject)=>{
    const id=++requestId;
    const timer=setTimeout(()=>window.receiveDataset(id,null),22000);
    nativeRequests.set(id,{resolve,reject,timer});
    window.MajorAndroid.requestDataset(url,id);
  });
}
window.receiveDataset=function(id,raw,retryAfterMs){
  const request=nativeRequests.get(id);
  if(!request) return;
  nativeRequests.delete(id);
  const {resolve,reject,timer}=request;
  clearTimeout(timer);
  if(raw==null){
    const error=Error('Network unavailable');
    error.retryAfterMs=retryAfterMs;
    reject(error);
    return;
  }
  resolve(raw);
};

const liveSync=S.controller({
  source:()=>window.ELTV_LIVE_FEED&&S.interval(catalogue)===300000?window.ELTV_LIVE_FEED:'',
  lastChecked:()=>livePacket?.checkedAt,
  ttl:()=>45000,
  download:requestFeed,
  accept:raw=>{
    const packet=window.ELTVLiveScore.parse(raw);
    if(livePacket?.timestamp>packet.timestamp) throw Error('Outdated live feed');
    livePacket={...packet,checkedAt:Date.now()};
    if(!page) renderBoard();
    clearTimeout(liveExpiry);
    liveExpiry=setTimeout(()=>{if(!page) renderBoard();},packet.expiresAt-Date.now());
    return true;
  },
  report:()=>{},
});
function wakeSync({reconnect=false,changed=false}={}){
  const urls=resultsUrls();
  for(const [url,sync] of resultSyncs){
    if(!urls.includes(url)){
      sync.pause();
      resultSyncs.delete(url);
      resultStatuses.delete(url);
    }
  }
  for(const url of urls){
    if(!resultSyncs.has(url)){
      resultSyncs.set(url,S.controller({
        source:()=>resultsUrls().includes(url)&&(url!==B.url||Date.now()<Date.parse('2026-12-15T00:00:00+08:00'))?url:'',
        lastChecked:()=>repository.cached(url)?Date.parse(repository.cached(url).checkedAt):null,
        ttl:()=>S.interval(catalogue),
        download:requestFeed,accept:applyRelease,
        report:status=>{
          if(status==='updating'&&repository.cached(url)) return;
          resultStatuses.set(url,status);
          renderSync();
        },
      }));
    }
    resultSyncs.get(url).wake({force:changed&&url===urls[0]||reconnect&&resultStatuses.get(url)==='failed'});
  }
  liveSync.wake();
}
window.eltvForeground=()=>wakeSync();
window.eltvBackground=()=>{
  for(const sync of resultSyncs.values()) sync.pause();
  liveSync.pause();
};
window.addEventListener('online',()=>{if(!document.hidden) wakeSync({reconnect:true});});

document.addEventListener('submit',e=>{
  if(e.target.id!=='source-form') return;
  e.preventDefault();
  const input=$('source-url');
  const url=input.value.trim();
  try {
    prefs.source=url?D.endpoint(url):'';
    input.setCustomValidity('');
    save();
    wakeSync({changed:true});
  }catch {
    input.setCustomValidity(tr('badSource'));
    input.reportValidity();
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='source-url') e.target.setCustomValidity('');
});

document.addEventListener('click',e=>{
  if(e.target===drawer) {drawer.close();return;}
  const button=e.target.closest('button[data-act]');
  if(!button) return;
  const {act,value,match,field}=button.dataset;
  switch(act) {
    case 'menu':openDrawer();break;
    case 'page':openPage(value);break;
    case 'event':
      event=catalogue.find(x=>x.id===value)||catalogue[0];
      followCurrent=false;
      clearAnalysis();
      analysisOpen=false;
      recalc();
      selected=event.ranks?0:lastReady();
      save();
      boardPosition={x:0,y:0};
      returnToBracket();
      break;
    case 'stage': chooseStage(Number(value));break;
    case 'navigate': chooseStage(selected+Number(value));break;
    case 'pick':recordPick(match,value);break;
    case 'restore':changeState({},{});tell('restoreDone');break;
    case 'undo':undo();break;
    case 'lock':toggleLock(match);break;
    case 'reroll':reroll();break;
    case 'analysis':analysisRun++;analysisOpen=value==='on';renderBoard();break;
    case 'forecast':runForecast();break;
    case 'setting':
      prefs[field]=field==='score'?value==='true':value;
      save();
      render();
      $('section-content').querySelector(`[data-field="${field}"][data-value="${value}"]`)?.focus({preventScroll:true});
      break;
  }
});
let swipe;
document.addEventListener('touchstart',e=>{
  if(e.touches.length!==1) {swipe=null;return;}
  const t=e.touches[0], scroller=e.target.closest('#board-scroll,.forecast-scroll');
  swipe={x:t.clientX,y:t.clientY,scroller,scroll:scroller?.scrollLeft||0,open:drawer.open};
},{passive:true});
document.addEventListener('touchcancel',()=>swipe=null,{passive:true});
document.addEventListener('touchend',e=>{
  if(!swipe||!e.changedTouches.length) return;
  const start=swipe,t=e.changedTouches[0];
  swipe=null;
  const dx=t.clientX-start.x,dy=t.clientY-start.y;
  if(Math.abs(dx)<72||Math.abs(dx)<Math.abs(dy)*1.5) return;
  if(start.open){if(dx<0)drawer.close();return;}
  if(start.x<39&&dx>0&&prefs.nav==='drawer'){openDrawer();return;}
  if(page) return;
  const b=start.scroller;
  if(b){
    const end=b.scrollWidth-b.clientWidth;
    if(dx<0&&start.scroll<end-3 || dx>0&&start.scroll>3) return;
  }
  chooseStage(selected+(dx<0?1:-1));
},{passive:true});
window.addEventListener('resize',()=>{if(!page) paintFlows();});
window.majorBack=()=>{
  if(drawer.open){drawer.close();return true;}
  if(page){returnToBracket();return true;}
  if(selected!==lastReady()){chooseStage(lastReady());return true;}
  return false;
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) window.eltvBackground();
  else window.eltvForeground();
});
recalc();
selected=lastReady();
save();
render();
window.eltvForeground();
