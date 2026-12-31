import {chromium,firefox} from 'playwright';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

import {use} from './checks.mjs';
const dir=await mkdtemp(join(tmpdir(),'kern-browser-'));
const cwd=process.cwd();
try{
  await build({stdin:{contents:'export {virtual} from "@guidepup/virtual-screen-reader"',
    resolveDir:fileURLToPath(new URL('.',import.meta.url))},outfile:join(dir,'reader.js'),
    bundle:true,platform:'browser',globalName:'screenTest',footer:{js:'globalThis.screenTest=screenTest;'}});
  process.chdir(dir);
  for(const type of [chromium,firefox]){
    const executablePath=process.env['KERN_'+type.name().toUpperCase()];
    const browser=await type.launch({executablePath});
    try{
      const ctx=await browser.newContext({offline:true});
      const errors=[];
      ctx.on('weberror',error=>errors.push(error.error().message));
      const page=await ctx.newPage();
      await page.goto(new URL('../../Kern.html',import.meta.url).href);
      console.log(type.name(),browser.version());
      console.log(await use('editor-browser',page));
      console.log(await use('editor-release',page));
      if(type===chromium)console.log('Reader',await use('editor-reader',page));
      assert.deepEqual(errors,[]);
    }finally{await browser.close()}
  }
}finally{
  process.chdir(cwd);
  await rm(dir,{recursive:true,force:true});
}
