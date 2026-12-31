import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {summarize,template,demo} from '../tools/study/needs.mjs';

const now=new Date('2027-01-01T10:00:00Z');
function sample(){
  const data=template();
  data.deleteOn='2027-02-01';
  for(const row of data.rows)Object.assign(row,{consent:true,team:row.person<=2?17:19,tool:'table',
    changes:3,problem:row.person<=3?'state':'boundary',occurrences:2,reviewMinutes:27,reworkMinutes:63,
    source:'observed',consequence:'wrong-result',alternative:'config'});
  return data;
}

test('R-04 · five unique people, three matching recurring problems in two teams',()=>{
  const data=sample(),report=summarize(data,now);
  assert.equal(report.status,'review');
  assert.deepEqual(report.matches,[{problem:'state',people:3,teams:2}]);
  assert.doesNotMatch(JSON.stringify(report),/17|19|27|63|table|config|wrong-result/);
  data.rows[2].team=17;
  assert.equal(summarize(data,now).status,'pause');
  data.rows[2].team=19;
  data.rows[2].occurrences=1;
  assert.equal(summarize(data,now).status,'pause');
  data.rows.forEach(row=>row.problem='other');
  assert.equal(summarize(data,now).status,'pause');
  for(const partial of [sample().rows.slice(0,4),sample().rows.map(row=>({...row,team:1})),[]]){
    const result=summarize({...data,rows:partial},now);
    assert.equal(result.status,'incomplete');
    assert.deepEqual(result.matches,[]);
    assert.equal(result.threshold,false);
  }
  const {crossTeam,singleTeam}=demo();
  assert.equal(crossTeam.threshold,true);
  assert.equal(singleTeam.threshold,false);
  assert.equal(crossTeam.unaffected,1);
  assert.ok([crossTeam,singleTeam].every(x=>x.status==='synthetic'));
});
test('R-04 · absent consent, excess fields, duplicates, expiry and inconsistent counts block reports',()=>{
  for(const change of [
    d=>d.rows[3].consent=false,d=>d.rows[0].name='DO_NOT_PRINT',d=>d.rows[0].person=2,
    d=>d.rows[0].reviewMinutes=-1,d=>d.rows[0].occurrences=4,d=>d.rows[0].problem='none',
    d=>d.rows[0].team='DO_NOT_PRINT',d=>d.rows[0].tool=null,d=>d.rows.push({...d.rows[0],person:6}),
    d=>d.deleteOn='2027-01-01',d=>d.deleteOn='2027-02-29',d=>d.kind='other'
  ]){
    const data=sample();change(data);
    assert.throws(()=>summarize(data,now),e=>!e.message.includes('DO_NOT_PRINT'));
  }
});
test('R-04 · CLI protects private files and never echoes malformed input',()=>{
  const dir=mkdtempSync(join(tmpdir(),'kern-needs-'));
  const cli=(...args)=>spawnSync(process.execPath,[fileURLToPath(new URL('../tools/study/needs.mjs',import.meta.url)),...args],{encoding:'utf8'});
  try{
    const path=join(dir,'private.json');
    assert.equal(cli('init',path).status,0);
    assert.deepEqual(JSON.parse(readFileSync(path)),template());
    assert.equal(cli('init',path).status,1);
    const data=sample();data.deleteOn='2100-01-01';data.kind='synthetic';
    writeFileSync(path,JSON.stringify(data));
    assert.equal(JSON.parse(cli('check',path).stdout).status,'synthetic');
    writeFileSync(path,'DO_NOT_PRINT');
    const invalid=cli('check',path);
    assert.equal(invalid.status,1);
    assert.doesNotMatch(invalid.stderr+invalid.stdout,/DO_NOT_PRINT|private.json/);
    writeFileSync(join(dir,'.git'),'gitdir: test');
    assert.equal(cli('init',join(dir,'other.json')).status,1);
    assert.match(cli('check',path).stderr,/Git/);
    if(process.platform!=='win32'){
      const alias=join(dir,'alias');
      symlinkSync(dir,alias);
      assert.equal(cli('init',join(alias,'other.json')).status,1);
    }
  }finally{rmSync(dir,{recursive:true,force:true})}
});
