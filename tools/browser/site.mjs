import {chromium,firefox} from 'playwright';
import assert from 'node:assert/strict';

import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {use} from './checks.mjs';

const root=new URL('../../',import.meta.url);
const local=file=>readFileSync(new URL(file,root));
const {version}=JSON.parse(local('package.json'));
const expected=existsSync(new URL('.git',root))?
  execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim():null;
const base=new URL(process.argv[2]||'http://127.0.0.1:8080').origin;
async function verifyBundle(request){
  async function get(path){
    const res=await request.get(base+path);
    assert.equal(res.status(),200,path);
    return res.body();
  }
  const metadata=(await get('/kern/data.js')).toString('utf8');
  const commit=metadata.match(/^export const commit="([a-f0-9]{40})";$/m)?.[1];
  assert.ok(commit,'Missing Kern commit');
  if(expected)assert.equal(commit,expected,'Website uses another revision');
  assert.ok(metadata.includes('export const version="'+version+'";'),'Website version');
  for(const [path,content] of [
    ['/kern/AI.md',local('AI.md')],
    ['/kern/codec.js',local('src/codec.mjs')],
    ['/kern/kern.js',Buffer.from(local('src/kern.mjs').toString('utf8').replace("'./codec.mjs'","'./codec.js'"))]
  ])assert.ok(content.equals(await get(path)),path+' differs from checkout');
  return commit;
}

async function verifyDownload(page,browser,commit){
  const link=page.locator('a[download="Kern.html"]');
  assert.equal(await page.locator('#version').textContent(),'v'+version);
  assert.equal(await page.locator('#version').getAttribute('href'),
    'https://github.com/fabus961/kern/blob/'+commit+'/CHANGELOG.md');
  assert.equal(await link.getAttribute('href'),'/kern/editor.txt?rev='+commit);
  const [file]=await Promise.all([page.waitForEvent('download'),link.click()]);
  const directory=await mkdtemp(join(tmpdir(),'kern-download-'));
  try{
    assert.equal(file.suggestedFilename(),'Kern.html');
    const path=join(directory,'Kern.html');
    await file.saveAs(path);
    assert.ok(local('Kern.html').equals(await readFile(path)),'Downloaded editor differs from Kern.html');
    const offline=await browser.newContext({offline:true});
    try{
      const copy=await offline.newPage();
      await copy.goto(pathToFileURL(path).href);
      await use('editor-release',copy);
    }finally{await offline.close()}
  }finally{
    await rm(directory,{force:true,recursive:true});
    await file.delete();
  }
}

for(const type of [chromium,firefox]){
  const browser=await type.launch({executablePath:process.env['KERN_'+type.name().toUpperCase()]});
  try{
    const context=await browser.newContext(),page=await context.newPage(),errors=[];
    const commit=await verifyBundle(context.request);
    console.log('OK',type.name(),version,commit,'runtime, codec, AI.md');
    context.on('weberror',e=>errors.push(e.error().message));
    page.on('dialog',d=>d.accept());
    const dialog=page.locator('.editor-dialog'),frame=page.frameLocator('.editor-dialog iframe');
    const close=()=>dialog.locator('button').click();
    const read=async()=>JSON.parse(await frame.locator('#codeText').inputValue());
    const active=label=>frame.locator('.doc.active .docName',{hasText:label}).waitFor();
    for(const [path,width,en] of [['/',1330,false],['/en/',385,true]]){
      await page.setViewportSize({width,height:840});
      await page.goto(base+path);
      await verifyDownload(page,browser,commit);
      await page.click('[data-example=upload]');
      await page.fill('#field','wrong');
      assert.equal(await page.getAttribute('#continue','aria-disabled'),'true');
      await page.locator('#continue').evaluate(link=>link.click());
      assert.equal(await dialog.count(),0);
      await page.fill('#field',en?'50.25':'50,25');
      await page.click('#continue');
      await active('upload');
      assert.equal(await frame.locator('.docName').count(),1);
      assert.equal(await frame.locator('html').getAttribute('lang'),en?'en':'de');
      assert.equal((await frame.locator('#outputs b').allTextContents()).join(','),'"chunked",6');
      await frame.locator('#sources [data-key=input]').click();
      assert.equal((await read()).sizeMB,50.25);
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

      for(const [op,set] of [['ge',['ge','$sizeMB',50]],['shift',['gt','$sizeMB',50.5]],['lt',['lt',50,'$sizeMB']]]){
        const title=op==='lt'?(en?'Review patch':'Patch prüfen'):(en?'Patch rejected':'Patch abgewiesen');
        await page.click('[data-patch='+op+']');
        if(op==='shift')assert.match(await page.locator('#verdict').innerText(),/50[,.]25/);
        await page.click('#try-patch');
        // The reused iframe can still show the previous document until postMessage runs.
        await page.waitForFunction(expected=>{
          const editor=document.querySelector('.editor-dialog iframe')?.contentDocument;
          const text=editor?.querySelector('#codeText')?.value;
          try{return JSON.stringify(JSON.parse(text)[0]?.set)===JSON.stringify(expected)}
          catch{return false}
        },set);
        assert.deepEqual((await read())[0].set,set);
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
      assert.equal(await frame.locator('#score').innerText(),'4/4');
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
      console.log('OK',type.name(),width,'download, offline workspace, playground, draft, focus, state, patches, operation, tutorial');
    }
    await page.goto(base+'/editor.html');
    await page.selectOption('#example','monitor');
    await page.click('#runBtn');
    await page.click('#undo');
    const text=()=>page.inputValue('#codeText');
    assert.equal(JSON.parse(await text()).state.runs,0);
    await page.click('#redo');
    assert.equal(JSON.parse(await text()).state.runs,1);
    await page.click('#newDoc');
    await page.fill('#codeText','{');
    await page.keyboard.press('Control+z');
    assert.equal(JSON.parse(await text()).kern,1);
    await page.keyboard.press('Control+Shift+z');
    assert.equal(await text(),'{');
    assert.equal(await page.evaluate(()=>localStorage.getItem('kern.workspace.1')),null);
    await page.click('#autosave');
    await page.reload();
    assert.equal(await text(),'{');
    await page.locator('.docName').first().click();
    assert.equal(JSON.parse(await text()).state.runs,1);
    await page.click('#expand');
    await page.waitForFunction(()=>!!document.fullscreenElement);
    await page.click('#expand');
    await page.waitForFunction(()=>!document.fullscreenElement);
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kern.workspace.1')).index===0);
    const second=await context.newPage();
    await second.goto(page.url());
    await second.fill('#codeText','{}');
    await second.waitForFunction(()=>JSON.parse(localStorage.getItem('kern.workspace.1')).docs[0].texts.context==='{}');
    await page.bringToFront();
    await page.locator('#autosave[aria-pressed=false]').waitFor();
    assert.equal(JSON.parse(await text()).state.runs,1);
    assert.deepEqual(errors,[]);
    console.log('OK',type.name(),'history, recovery, fullscreen, concurrent windows');
  }finally{await browser.close()}
}
