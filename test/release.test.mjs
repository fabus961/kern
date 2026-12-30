import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPaths} from '../tools/release.mjs';

test('K-06 · sensible Pfade, Symlinks und unvollständige Archive ablehnen',()=>{
  for(const path of ['examples/test.services.json','test/local.session.json','docs/a.state.json',
    'examples/key.json','docs/operator.private.json','tools/.env','key.pem']){
    assert.throws(()=>checkPaths(['100644 blob x\t'+path]),/Archivpfad/);
  }
  assert.throws(()=>checkPaths(['120000 blob x\tREADME.md']),/Archivpfad/);
  assert.throws(()=>checkPaths([]),/LICENSE/);
});
