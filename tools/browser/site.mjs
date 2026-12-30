import {chromium,firefox} from 'playwright';
import assert from 'node:assert/strict';

const base=new URL(process.argv[2]||'http://127.0.0.1:8080').origin;
for(const type of [chromium,firefox]){
  const browser=await type.launch({executablePath:process.env['KERN_'+type.name().toUpperCase()]});
  try{
    const context=await browser.newContext(),page=await context.newPage(),errors=[];
    context.on('weberror',e=>errors.push(e.error().message));
    page.on('dialog',d=>d.accept());
    const dialog=page.locator('.editor-dialog'),frame=page.frameLocator('.editor-dialog iframe');
    const close=()=>dialog.locator('button').click();
    const read=async()=>JSON.parse(await frame.locator('#codeText').inputValue());
    const active=label=>frame.locator('.doc.active .docName',{hasText:label}).waitFor();
    for(const [path,width,en] of [['/',1330,false],['/en/',385,true]]){
      await page.setViewportSize({width,height:840});
      await page.goto(base+path);
      await page.fill('#field','wrong');
      assert.equal(await page.getAttribute('#continue','aria-disabled'),'true');
      await page.locator('#continue').evaluate(link=>link.click());
      assert.equal(await dialog.count(),0);
      await page.fill('#field','51');
      await page.click('#continue');
      await active('upload');
      assert.equal(await frame.locator('.docName').count(),1);
      assert.equal(await frame.locator('html').getAttribute('lang'),en?'en':'de');
      assert.equal((await frame.locator('#outputs b').allTextContents()).join(','),'"chunked",6');
      await frame.locator('#sources [data-key=input]').click();
      assert.equal((await read()).sizeMB,51);
      await frame.locator('#codeText').fill('{"sizeMB":45}');
      await page.keyboard.press('Escape');
      await dialog.waitFor({state:'hidden'});
      await page.locator('#continue:focus').waitFor();
      await page.click('#continue');
      assert.equal((await read()).sizeMB,45);
      await close();

      await page.click('[data-example=monitor]');
      await page.fill('#field','250');
      await page.click('#continue');
      await active('monitor');
      await frame.locator('#sources [data-key=context]').click();
      const runtime=await read();
      assert.equal(runtime.state.runs,0);
      assert.deepEqual(runtime.mock.samples.data.values,[180,240,300]);
      await close();

      for(const [op,title] of [['ge',en?'Patch rejected':'Patch abgewiesen'],['lt',en?'Review patch':'Patch prüfen']]){
        await page.click('[data-patch='+op+']');
        await page.click('#try-patch');
        await frame.locator('#patchBtn').waitFor();
        await frame.locator('#patchBtn').click();
        assert.equal(await frame.locator('#modalTitle').innerText(),title);
        await page.keyboard.press('Escape');
        await frame.locator('#modal').waitFor({state:'hidden'});
        assert.ok(await dialog.isVisible());
        await close();
      }
      await page.goto(base+(en?'/en/operations/':'/operationen/')+'#gt');
      await page.locator('.op-inputs input').first().fill('321');
      await page.locator('.op-note a').click();
      await active('gt.kern');
      await frame.locator('#sources [data-key=input]').click();
      assert.ok(Object.values(await read()).includes(321));
      assert.ok(!(await page.locator('.editor-dialog iframe').getAttribute('src')).includes('321'));
      await close();
      await page.goto(base+(en?'/en/learn/':'/lernen/'));
      const tutorial=JSON.parse(await page.locator('code.language-json').first().textContent());
      await page.click('#open-tutorial');
      await active('tutorial.kern');
      assert.deepEqual(await read(),tutorial);
      assert.equal(await frame.locator('#score').innerText(),'3/3');
      assert.equal(await frame.locator('#outputs b').innerText(),'6');
      await close();
      await page.click('#open-change');
      await frame.locator('#patchBtn').click();
      assert.equal(await frame.locator('#modalTitle').innerText(),en?'Patch rejected':'Patch abgewiesen');
      await frame.locator('#dismiss').click();
      await close();
      const url=await page.locator('#open-change').getAttribute('href');
      await page.goto(new URL(url,base).href);
      assert.equal(await page.locator('html').getAttribute('lang'),en?'en':'de');
      assert.equal(JSON.parse(await page.inputValue('#codeText'))[0].set[0],'ge');
      assert.deepEqual(errors,[]);
      console.log('OK',type.name(),width,'playground, draft, focus, state, patches, operation, tutorial');
    }
  }finally{await browser.close()}
}
