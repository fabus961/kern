import {chromium,firefox} from 'playwright';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {renderReview} from '../study/review-page.mjs';
import {fromSessions} from '../study/reviews.mjs';

const file=renderReview();
const temp=await mkdtemp(join(tmpdir(),'kern-review-'));
const path=join(temp,'review.html'),base=process.argv[2];
try{
  await writeFile(path,file);
  for(const type of [chromium,firefox]){
    const browser=await type.launch();
    try{
      const ctx=await browser.newContext({offline:!base});
      const errors=[],sessions=[];
      ctx.on('weberror',e=>errors.push(e.error().message));
      const page=await ctx.newPage();
      const url=base?new URL('/review.html',base).href:pathToFileURL(path).href;
      if(base){
        // A host may append a script after our content. Its code is not allowed by the pinned CSP.
        const html=await (await ctx.request.get(url)).text();
        assert.ok(html.startsWith(file.split('</body>')[0]),'Practice content differs from checkout');
        const home=await ctx.newPage();
        await home.goto(base+'/#roadmap');
        const [download]=await Promise.all([home.waitForEvent('download'),home.locator('a[download="Kern-Review.html"]').click()]);
        assert.ok((await readFile(await download.path(),'utf8'))===file,'Offline practice file differs');
        await home.close();
      }
      const requests=[];
      page.on('request',r=>{if(r.resourceType()!=='document')requests.push(r.url())});
      await page.clock.install();
      await page.goto(url);
      const keys=async id=>{await page.focus('#'+id);await page.keyboard.press('Enter')};
      for(let slot=1;slot<=8;slot++){
        const width=slot%2?375:1240;
        await page.setViewportSize({width,height:820});
        await page.selectOption('#slot',String(slot));
        if(slot===5)await keys('language');
        if(slot===5)assert.equal(await page.inputValue('#slot'),'5');
        await keys('next');
        for(let i=0;i<8;i++){
          if(i%4===0){
            await page.selectOption('#experience','new');
            await keys('next');
          }
          assert.equal(await page.evaluate(()=>document.activeElement.id),'title');
          assert.ok((await page.innerText('#tests')).includes('2'));
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
          await page.selectOption('#probe','1');
          const readResult=async()=>[await page.innerText('#outcome'),await page.innerText('#tests')].join(' ');
          const result=await readResult();
          assert.match(result,/Zähler danach|Next count|Kein Folgezustand|No next state/);
          assert.equal(await page.getByRole('group',{name:result,exact:true}).count(),1);
          await keys('reset');
          assert.equal(await page.inputValue('#probe'),'0');
          await page.keyboard.press('Tab');
          assert.equal(await page.evaluate(()=>document.activeElement.id),'results');
          assert.equal(await page.getAttribute('#results','aria-live'),'polite');
          assert.equal(await page.getByRole('group',{name:await readResult(),exact:true}).count(),1);
          await page.keyboard.press('Tab');
          assert.equal(await page.evaluate(()=>document.activeElement.id),'reason');
          await keys('accept');
          assert.equal(await page.evaluate(()=>document.activeElement.id),'reason');
          if(slot===1&&i===0)await page.clock.fastForward(301000);
          else{
            await page.selectOption('#reason','match');
            await keys(i===1?'abort':i===2?'reject':'accept');
          }
          if(i<7)await keys('next');
        }
        const [download]=await Promise.all([page.waitForEvent('download'),keys('download')]);
        const session=JSON.parse(await readFile(await download.path(),'utf8'));
        assert.equal(session.person,slot);
        sessions.push(session);
        await keys('restart');
      }
      assert.equal(sessions[0].answers[0].seconds,300);
      assert.equal(sessions[0].answers[0].choice,'abort');
      const report=fromSessions(1931,sessions);
      assert.equal(report.complete,true);
      assert.equal(report.training.length,16);
      assert.equal(report.signal,false);
      assert.deepEqual(requests,[]);
      assert.deepEqual(errors,[]);
      console.log(type.name(),'· 64 simulated decisions · 16 exercises · timeout · download · no subrequests');
    }finally{await browser.close()}
  }
}finally{await rm(temp,{recursive:true,force:true})}
