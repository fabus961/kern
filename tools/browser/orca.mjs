// Run only on a disposable Linux CI desktop with a private PulseAudio sink.
import {chromium} from 'playwright';
import {readFile,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.PULSE_SINK,'kern_ci');
const log=process.env.RUNNER_TEMP+'/orca.log';
const transcript=async()=>(await readFile(log,'utf8')).split('\n')
  .flatMap(line=>line.match(/SPEECH OUTPUT: '(.+?)'(?: |$)/)?.slice(1)??[]);
const clips=[];
const browser=await chromium.launch({headless:false,args:['--force-renderer-accessibility']});
try{
  const page=await browser.newPage({offline:true,locale:'de-DE'});
  await page.goto(new URL('../../Kern.html',import.meta.url).href);
  await page.bringToFront();
  await page.click('#sources [data-key=program]');
  await page.focus('#saveBtn');
  await delay(5000);
  assert.ok(await page.evaluate(()=>document.hasFocus()));
  console.log('Chromium',browser.version());
  // Only the synthetic offline example is opened on this X display.
  async function speech(name,focus,expected){
    const capture=spawn('parec',['--device=kern_ci.monitor','--format=s16le','--channels=1','--rate=16000']);
    const done=once(capture,'exit'),chunks=[];
    capture.stdout.on('data',chunk=>chunks.push(chunk));
    try{
      await delay(600);
      await focus();
      await delay(5000);
    }finally{capture.kill();await done}
    const pcm=Buffer.concat(chunks);
    let audible=0;
    for(let i=0;i+1<pcm.length;i+=2)if(Math.abs(pcm.readInt16LE(i))>300)audible++;
    clips.push({name,expected,audible});
    console.log(name,audible,'samples');
    // Keep only the bounded clips for listening. Never upload the desktop log.
    await writeFile(process.env.RUNNER_TEMP+'/'+name+'.pcm',pcm);
  }
  await speech('run',()=>page.keyboard.press('Tab'),/Ausführen/i);
  await page.keyboard.press('Enter');
  await speech('list',()=>page.focus('#views [data-key=list]'),/Liste/i);
  await page.keyboard.press('Enter');
  await speech('node',()=>page.locator('#list button:text-is("running")').focus(),/running/i);
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'codeText');
  await page.fill('#codeText','{');
  await page.focus('#runBtn');
  await delay(1800);
  await speech('error',()=>page.keyboard.press('Enter'),/Zeile|Ungültiges JSON/i);
  await speech('jump',()=>page.keyboard.press('Tab'),/Zur Fehlerstelle/i);
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'codeText');
}finally{await browser.close()}
// Orca buffers its debug output. Parse after shutdown and require the spoken order.
assert.match(process.env.ORCA_PID,/^[1-9][0-9]+$/);
process.kill(Number(process.env.ORCA_PID),'SIGTERM');
await delay(1500);
const words=await transcript();
console.log(words.slice(-55).map(word=>word.slice(0,100)));
let index=-1;
for(const {name,expected,audible} of clips){
  assert.ok(audible>500,name+' silent');
  index=words.findIndex((text,i)=>i>index&&expected.test(text));
  assert.ok(index>=0,name+' missing from Orca transcript');
}
