import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {publishedArchive} from '../tools/registry-read.mjs'
import {checkInventory,files,publicPackage,publicMarkdown} from '../tools/npm-package.mjs'

test('npm · public distribution contains only the runtime and its documentation',()=>{
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url)))
  const manifest=publicPackage(pkg)
  assert.equal(manifest.name,'kern-graph')
  assert.equal(manifest.publishConfig.access,'public')
  for(const key of ['scripts','private','devDependencies'])assert.ok(!(key in manifest))
  assert.deepEqual(manifest.dependencies,pkg.dependencies)
  assert.throws(()=>publicPackage({...pkg,dependencies:{example:'^1.0.0'}}))
  const list=files.map(path=>({path,size:1}))
  checkInventory(list)
  for(const path of ['.npmrc','test/example.js','src/secrets.json','Kern.html'])assert.throws(()=>checkInventory([...list,{path,size:1}]))
  assert.throws(()=>checkInventory(list.slice(1)))
  assert.throws(()=>publicPackage({...pkg,name:'kern'}))
  assert.throws(()=>publicPackage({...pkg,exports:{'.':'./.env'}}))
  assert.match(publicMarkdown('[![Kern](docs/assets/kern.svg)](https://example.org)','v1.3.0'),/raw\.githubusercontent\.com\/fabus961\/kern\/v1\.3\.0\/docs\/assets\/kern\.svg/)
  assert.equal(publicMarkdown('[A](docs/a.md#b) [B](https://example.org)','v1.3.0'),'[A](https://github.com/fabus961/kern/blob/v1.3.0/docs/a.md#b) [B](https://example.org)')
})

test('npm · wait for version, latest and archive in order without publishing again',async()=>{
  const pkg={name:'kern-graph',version:'1.4.0',repository:{url:'repo'}}
  const base='https://registry.npmjs.org/kern-graph'
  const metadata={...pkg,dist:{tarball:base+'/-/sample.tgz',integrity:'expected'}}
  const absent=()=>new Response(null,{status:404})
  const ok=()=>Response.json(metadata)
  const replies=[absent(),ok(),Response.json({version:'1.3.0'}),ok(),ok(),absent(),ok(),ok(),new Response('package')]
  let elapsed=0
  const options={wait:true,pause:async ms=>{elapsed+=ms}}
  const result=await publishedArchive(pkg,'sample.tgz',()=>replies.shift(),options)
  assert.equal(elapsed,30000)
  assert.equal(result.bytes.toString(),'package')
  assert.deepEqual(result.metadata,metadata)
  let delayed=0
  const late=await publishedArchive(pkg,'sample.tgz',url=>{
    if(delayed<360000)return absent()
    return url.endsWith('.tgz')?new Response('package'):ok()
  },{wait:true,pause:async ms=>{delayed+=ms}})
  assert.equal(late.bytes.toString(),'package')
  assert.equal(delayed,360000)
  let timeout=0
  await assert.rejects(publishedArchive(pkg,'sample.tgz',absent,{wait:true,pause:async ms=>{timeout+=ms}}),/not all available/)
  assert.equal(timeout,720000)
  await assert.rejects(publishedArchive(pkg,'sample.tgz',absent),/not all available/)
  await assert.rejects(publishedArchive(pkg,'other.tgz',ok,options),/other.tgz/)
  await assert.rejects(publishedArchive(pkg,'sample.tgz',url=>url.endsWith('latest')?Response.json({version:'1.5.0'}):ok(),options),/Newer version/)
  assert.equal(elapsed,30000)
})
