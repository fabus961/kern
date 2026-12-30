// Run only on a disposable Linux CI desktop with a private PulseAudio sink.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';

assert.equal(process.env.GITHUB_ACTIONS,'true');
assert.equal(process.env.PULSE_SINK,'kern_ci');
const log=process.env.RUNNER_TEMP+'/orca.log';
const transcript=async()=>(await readFile(log,'utf8')).split('\n')
  .flatMap(line=>line.match(/SPEECH OUTPUT: '(.+?)'(?: |$)/)?.slice(1)??[]);
const browser=await chromium.launch({headless:false,args:['--force-renderer-accessibility']});
try{
  const page=await browser.newPage({offline:true,locale:'de-DE'});
  await page.goto(new URL('../../Kern.html',import.meta.url).href);
  await page.bringToFront();
  await delay(3500);
  console.log('Chromium',browser.version());
  // Only the synthetic offline example is opened on this X display.
  async function speech(name,focus,expected){
    const from=(await transcript()).length;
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
    const words=(await transcript()).slice(from).join(' ');
    console.log(name,words.slice(0,250),audible,'samples');
    // Keep only the bounded clips for listening. Never upload the desktop log.
    const {writeFile}=await import('node:fs/promises');
    await writeFile(process.env.RUNNER_TEMP+'/'+name+'.pcm',pcm);
    assert.ok(audible>500,name+' silent');
    assert.match(words,expected);
  }
  await speech('run',()=>page.focus('#runBtn'),/Ausführen/i);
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
