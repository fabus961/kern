import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkInventory,files,publicPackage,publicMarkdown} from '../tools/npm-package.mjs'

test('npm · public distribution contains only the runtime and its documentation',()=>{
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)))
  const manifest=publicPackage(pkg)
  assert.equal(manifest.name,'kern-graph')
  assert.equal(manifest.publishConfig.access,'public')
  for(const key of ['scripts','private','dependencies','devDependencies'])assert.ok(!(key in manifest))
  const list=files.map(path=>({path,size:1}))
  checkInventory(list)
  for(const path of ['.npmrc','test/example.js','src/secrets.json','Kern.html'])assert.throws(()=>checkInventory([...list,{path,size:1}]))
  assert.throws(()=>checkInventory(list.slice(1)))
  assert.throws(()=>publicPackage({...pkg,name:'kern'}))
  assert.throws(()=>publicPackage({...pkg,exports:{'.':'./.env'}}))
  assert.match(publicMarkdown('[![Kern](docs/assets/kern.svg)](https://example.org)','v1.3.0'),/raw\.githubusercontent\.com\/fabus961\/kern\/v1\.3\.0\/docs\/assets\/kern\.svg/)
  assert.equal(publicMarkdown('[A](docs/a.md#b) [B](https://example.org)','v1.3.0'),'[A](https://github.com/fabus961/kern/blob/v1.3.0/docs/a.md#b) [B](https://example.org)')
})
