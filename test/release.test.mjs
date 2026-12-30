import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPaths,checkLock,completeSuite} from '../tools/release.mjs';

test('K-06 · sensible Pfade, Symlinks und unvollständige Archive ablehnen',()=>{
  for(const path of ['examples/test.services.json','test/local.session.json','test/Kern.workspace.json','docs/a.state.json',
    'examples/key.json','docs/operator.private.json','tools/.env','key.pem','tools/study/responses/a.json','tools/study/frozen.json','tools/study/pruefblatt.jsonl','tools/study/geprueft.json','test/node_modules/a/index.js']){
    assert.throws(()=>checkPaths(['100644 blob x\t'+path]),/Archivpfad/);
  }
  assert.throws(()=>checkPaths(['120000 blob x\tREADME.md']),/Archivpfad/);
  assert.throws(()=>checkPaths([]),/LICENSE/);
});

test('K-06 · Prüfsummen und Bezugsorte der optionalen Abhängigkeiten',()=>{
  const dep={license:'MIT',integrity:'sha512-'+'A'.repeat(86)+'==',resolved:'https://registry.npmjs.org/test/-/test.tgz'};
  const manifest=item=>({lockfileVersion:3,packages:{'node_modules/test':item}});
  assert.deepEqual(checkLock(manifest(dep)),{packages:1,licenses:['MIT']});
  for(const patch of [{license:''},{resolved:'file:///test'},{integrity:'missing'},{resolved:dep.resolved+'?token=fixture'}]){
    assert.throws(()=>checkLock(manifest({...dep,...patch})));
  }
});

import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
test('K-06 · Paket, CLI, KI-Referenz und Offline-Editor zeigen dieselbe Version',()=>{
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
  const {version}=JSON.parse(read('package.json'));
  assert.equal(execFileSync(process.execPath,['cli.mjs','--version'],{cwd:new URL('../',import.meta.url),encoding:'utf8'}).trim(),version);
  assert.equal(JSON.parse(read('docs/ai/context.json')).version,version);
  for(const path of ['docs/ai/reference.md','Kern.html'])assert.ok(read(path).includes('Kern '+version),path);
  assert.ok(read('CHANGELOG.md').includes('## '+version+' · '));
});

test('K-06 · Freigabe erfordert einen vollständig bestandenen Testlauf',()=>{
  const tap='# tests 2\n# pass 2\n# fail 0\n# cancelled 0\n# skipped 0\n# todo 0\n';
  assert.equal(completeSuite(tap),2);
  assert.throws(()=>completeSuite(''));
  assert.throws(()=>completeSuite(tap.replaceAll('2','0')));
  assert.throws(()=>completeSuite(tap.replace('pass 2','pass 1')));
  for(const field of ['fail','cancelled','skipped','todo']){
    assert.throws(()=>completeSuite(tap.replace(field+' 0',field+' 1')));
  }
});
