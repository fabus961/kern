import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPaths,checkLock} from '../tools/release.mjs';

test('K-06 · sensible Pfade, Symlinks und unvollständige Archive ablehnen',()=>{
  for(const path of ['examples/test.services.json','test/local.session.json','docs/a.state.json',
    'examples/key.json','docs/operator.private.json','tools/.env','key.pem','tools/study/responses/a.json','tools/study/frozen.json','test/node_modules/a/index.js']){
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
