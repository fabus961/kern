import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {parse,diagnose,check} from '../src/kern.mjs';

function diagnostic(source){
  const child=spawnSync(process.execPath,['cli.mjs','check','-'],{cwd:new URL('../',import.meta.url),input:source,encoding:'utf8'});
  assert.equal(child.status,1);
  assert.equal(child.stdout,'');
  const error=JSON.parse(child.stderr).error;
  assert.throws(()=>check(parse(source)),e=>{
    assert.deepEqual(diagnose(source,e),error);
    return true;
  });
  return error;
}

test('K-09 · UTF-8-Bytes und UTF-16-Position mit BOM, CRLF und identischen Texten',()=>{
  const src='\uFEFF{\r\n"kern":1,"in":{},\r\n"let":{"z":["concat","🚲","a"],"x":["round","🚲"]},"out":{"x":"$x"}}';
  const error=diagnostic(src);
  const offset=src.lastIndexOf('"🚲"');
  assert.equal(error.code,'TYPE');assert.equal(error.path,'/let/x/1');assert.equal(error.node,'x');
  assert.deepEqual(error.location,{offset,byteOffset:Buffer.byteLength(src.slice(0,offset)),line:3,column:offset-src.lastIndexOf('\n')});
});
test('K-09 · zweiter, maskierter Schlüssel und JSON-Pointer in Listen',()=>{
  const src='\uFEFF{"tests":[{"x/y~":1,\r\n"\\u0078/y~":2}]}';
  const error=diagnostic(src);
  assert.equal(error.path,'/tests/0/x~1y~0');
  assert.equal(error.code,'DUPLICATE');
  assert.equal(error.location.offset,src.indexOf('"\\u'));
  assert.equal(error.location.column,1);
});
test('K-09 · fehlende Referenz und syntaktisch unvollständiges Dokument',()=>{
  const text='{"kern":1,"in":{},"let":{"y":["abs","$x"]},"out":{"x":1}}';
  assert.equal(diagnostic(text).location.offset,text.indexOf('"$x"'));
  assert.equal(diagnostic('{"kern":').code,'JSON');
});

import {readFileSync} from 'node:fs';
import {checkText,evaluate,catalog} from 'kern-graph/client';
test('K-13 · gemeinsames Fehlerdokument für CLI, Editor und Client',()=>{
  const text=readFileSync(new URL('./fixtures/diagnostic.json',import.meta.url),'utf8');
  assert.deepEqual(checkText(text),{ok:false,error:diagnostic(text)});
  assert.equal(checkText(text).error.path,'/let/x/1');
  const valid=text.replace('"falsch"','1.75');
  assert.equal(checkText(valid).value.outputs.z,'num');
  assert.deepEqual(evaluate(valid,{}),{ok:true,value:{out:{z:2},steps:1}});
  assert.equal(catalog().ops.round,'num -> num');
});
