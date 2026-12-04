// Run with ELTV_PLAYWRIGHT pointing to playwright or playwright-core.
const {chromium}=require(process.env.ELTV_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const D=require('../app/data.js');
const W=require('../app/wikipedia.js');
const BO3=require('../app/bo3-results.js');
const assets=process.env.ELTV_TEST_ASSETS||path.resolve(__dirname,'../app');
const origin='https://appassets.androidplatform.net/assets/';
const feed='https://release.eltv.test/current.json';
const liveFeed='https://release.eltv.test/live.json';
const snapshot=require('../data/preview-snapshot.json');

async function run(){
  const browser=await chromium.launch({
    executablePath:process.env.ELTV_CHROMIUM,
    args:['--no-sandbox'],
  });
  try{
    const page=await browser.newPage({viewport:{width:412,height:880}});
    const errors=[];
    page.on('pageerror',error=>errors.push(String(error)));
    const releaseTime=Date.parse(snapshot.generatedAt);
    await page.clock.install({time:new Date(releaseTime+60000)});
    await page.route(origin+'**',route=>{
      const file=new URL(route.request().url()).pathname.slice('/assets/'.length);
      if(file==='sync-config.js') return route.fulfill({contentType:'application/javascript',
        body:'window.ELTV_DEFAULT_FEED='+JSON.stringify(feed)+';window.ELTV_LIVE_FEED='+JSON.stringify(liveFeed)});
      return route.fulfill({path:path.join(assets,file)});
    });
    const live=structuredClone(snapshot);
    const event=live.events[0];
    const [a,b]=event.stages[2].rounds[2].find(row=>row.length===2);
    const id=D.key(3,3,a,b);
    await page.route(W.url,route=>route.abort('internetdisconnected'));
    await page.route(liveFeed,route=>route.fulfill({json:{schemaVersion:1,
      generatedAt:new Date(releaseTime+60000).toISOString(),
      matches:[{event:'singapore',stage:3,round:3,teams:[a,b],bestOf:3,series:[1,0],map:'de_dust2',roundScore:[7,4]}],
    },headers:{'Access-Control-Allow-Origin':'*'}}));
    let mode='offline',requests=0;
    await page.route(feed,route=>{
      requests++;
      if(mode==='offline') return route.abort('internetdisconnected');
      if(mode==='invalid') return route.fulfill({body:'<invalid data>'});
      return route.fulfill({json:live,headers:{'Access-Control-Allow-Origin':'*'}});
    });
    const status=page.locator('#footer .sync-label');
    await page.goto(origin+'index.html');
    await status.getByText(/数据更新暂不可用/).waitFor();
    await page.locator('#hero').getByText(/PGL Major Singapore/).waitFor();
    const game=page.locator('.fixture').filter({has:page.locator(`[data-match="${id}"]`)});
    const selection=game.locator(`button[data-value="${a}"]`);
    await game.locator('[data-live-score]').getByText(/dust2.*7–4/).waitFor();
    assert.equal(await game.getAttribute('data-outcome'),'pending');
    await selection.click();
    assert.equal(await game.getAttribute('data-outcome'),'manual');
    await page.locator('#stages button[data-value="1"]').click();
    await page.locator('#stages button[data-value="2"]').click();
    await selection.waitFor();

    mode='valid';
    await page.evaluate(()=>dispatchEvent(new Event('online')));
    await status.getByText(/数据更新于/).waitFor();
    assert.equal(await game.getAttribute('data-outcome'),'manual');
    const before=requests;
    await page.evaluate(()=>window.eltvForeground());
    assert.equal(requests,before);

    mode='invalid';
    await page.clock.fastForward(5*60000);
    await status.getByText(/数据更新暂不可用/).waitFor();
    assert.equal(await game.locator('[data-live-score]').count(),0);
    assert.equal(await game.getAttribute('data-outcome'),'manual');
    mode='valid';
    live.version++;
    live.generatedAt=new Date(releaseTime+7*60000).toISOString();
    const row=event.stages[2].rounds[2].find(row=>row[0]===a&&row[1]===b);
    row.push(0,2);
    await page.clock.fastForward(70*1000);
    await status.getByText(/数据更新于/).waitFor();
    assert.equal(await game.getAttribute('data-outcome'),'manual');
    assert.match((await game.locator('.result-conflict').textContent()),/实赛胜者/);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('eltv-v2')));
    assert.equal(saved.edits.singapore[id].winner,a);
    await page.reload();
    await game.locator('.result-conflict').waitFor();
    assert.equal(await game.getAttribute('data-outcome'),'manual');
    await page.locator('#dock [data-value="settings"]').click();
    assert.equal(await page.locator('#source-url').isVisible(),false);
    await page.getByText('高级设置',{exact:true}).click();
    assert.equal(await page.locator('#source-url').isVisible(),true);
    assert.deepEqual(errors,[]);

    const clean=await browser.newPage();
    await clean.route(origin+'**',route=>{
      const file=new URL(route.request().url()).pathname.slice('/assets/'.length);
      if(file==='sync-config.js') return route.fulfill({contentType:'application/javascript',body:"window.ELTV_DEFAULT_FEED='';"});
      if(file==='bundled.js'){
        const seed=fs.readFileSync(path.join(assets,file),'utf8');
        const bundle=JSON.parse(seed.slice(seed.indexOf('=')+1).trim().replace(/;$/,''));
        const older=bundle.events.find(e=>e.id==='singapore');
        const row=older.stages[2].rounds[1].find(r=>r.includes('AUR')&&r.includes('NIP'));
        row.splice(2);
        return route.fulfill({contentType:'application/javascript',body:'window.ELTV_BUNDLE='+JSON.stringify(bundle)});
      }
      return route.fulfill({path:path.join(assets,file)});
    });
    const article=clean.waitForResponse(r=>r.url()===W.url&&r.ok());
    if(process.env.ELTV_WIKIPEDIA_HTML){
      await clean.route(W.url,route=>route.fulfill({contentType:'text/html',
        body:fs.readFileSync(process.env.ELTV_WIKIPEDIA_HTML,'utf8'),
        headers:{'Access-Control-Allow-Origin':'*'}}));
    }
    await clean.goto(origin+'index.html');
    await article;
    await clean.locator('#footer').getByRole('link',{name:'维基百科赛程'}).waitFor();
    await clean.locator('[data-outcome=official] [data-match="3:3:G2:LEG"]').first().waitFor();
    const imported=await clean.evaluate(url=>{
      const {data}=JSON.parse(localStorage.getItem('eltv-event-cache-v1:'+url));
      const restored=data.events[0].stages[2].rounds[1].find(r=>r.includes('AUR')&&r.includes('NIP'));
      return {version:data.version,date:data.generatedAt,fixtures:Object.keys(data.events[0].schedule).length,restored};
    },W.url);
    assert.ok(imported.fixtures>=60,JSON.stringify(imported));
    assert.deepEqual(imported.restored,['AUR','NIP',1,2]);
    console.log('Browser checks passed',JSON.stringify(imported));
    if(process.env.ELTV_BO3_RESPONSE){
      const app=await browser.newPage();
      await app.exposeFunction('requestBO3Probe',url=>url===BO3.url?
        fs.readFileSync(process.env.ELTV_BO3_RESPONSE,'utf8'):null);
      await app.addInitScript(()=>{
        window.MajorAndroid={
          setChromeColor(){},
          requestDataset(url,id){
            window.requestBO3Probe(url).then(text=>window.receiveDataset(id,text,0));
          },
        };
      });
      await app.route(origin+'**',route=>{
        const file=new URL(route.request().url()).pathname.slice('/assets/'.length);
        return route.fulfill({path:path.join(assets,file)});
      });
      await app.goto(origin+'index.html');
      await app.locator('#footer').getByRole('link',{name:'BO3.gg',exact:true}).waitFor();
      for(const id of ['3:3:FUT:TS','3:3:100T:AUR']){
        await app.locator(`[data-outcome=official] [data-match="${id}"]`).first().waitFor();
      }
      console.log('Packaged Android-bridge integration imported two actual BO3.gg finals.');
    }
  }finally{
    await browser.close();
  }
}

run().catch(error=>{console.error(error);process.exitCode=1;});
