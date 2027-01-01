// Build an explicit distribution, leaving the development workspace private.
import {checkLedger} from './ledger-sync.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'

const root=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFileSync(join(root,path),'utf8')
const source=JSON.parse(read('package.json'))
const payload=['LICENSE','examples/operations.json','cli.mjs','kern.schema.json','src/client.d.ts','src/client.js','src/codec.mjs','src/host.mjs','src/ledger.mjs','src/vault.mjs','src/vault-cost.mjs','src/vault-cli.mjs','src/ledger-core.mjs','src/ledger-cli.mjs','src/kern.mjs','src/modules.mjs']
const docs=['README.md','CHANGELOG.md']
export const files=[...payload,...docs,'package.json'].sort()
export function publicPackage(pkg){
  assert.equal(pkg.name,'kern-graph')
  assert.equal(pkg.private,true)
  assert.match(pkg.version,/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  assert.equal(pkg.license,'MIT')
  assert.equal(pkg.repository.url,'git+https://github.com/fabus961/kern.git')
  const {name,version,description,keywords,license,repository,homepage,bugs,type,engines,bin,exports}=pkg
  const manifest={name,version,description,keywords,license,repository,homepage,bugs,type,engines,bin,exports,
    publishConfig:{access:'public',registry:'https://registry.npmjs.org/'}}
  // Keep the current zero-dependency archive unchanged. Future runtime pins
  // must be exact and visible in the actual consumer manifest.
  if (Object.keys(pkg.dependencies || {}).length) {
    for (const [id, pin] of Object.entries(pkg.dependencies)) {
      assert.match(id, /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/)
      assert.match(pin, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
    }
    manifest.dependencies = pkg.dependencies
  }
  assert.deepEqual(bin,{kern:'./cli.mjs'})
  for(const entry of Object.values(exports)) for(const path of typeof entry==='string'?[entry]:Object.values(entry))
    assert.ok(payload.includes(path.replace(/^\.\//,'')),path)
  return manifest
}
export function checkInventory(list){
  assert.deepEqual(list.map(f=>f.path).sort(),files)
  assert.ok(list.every(f=>f.size>0))
}
export function publicMarkdown(text,ref){
  return text.replace(/\]\((?!https?:|mailto:|#)([^)\s]+)\)/g,
    (_,path)=>']('+(path.startsWith('docs/assets/')?'https://raw.githubusercontent.com/fabus961/kern/':'https://github.com/fabus961/kern/blob/')+ref+'/'+path+')')
}
export function build(buildDir){
  checkLedger()
  const pkg=publicPackage(source)
  const base=mkdtempSync(join(tmpdir(),'kern-package-'))
  const stage=join(base,'package'), consumer=join(base,'consumer')
  const run=(cmd,args,cwd,extra={})=>execFileSync(cmd,args,{cwd,encoding:'utf8',...extra})
  const npm=(args,cwd)=>run(process.platform==='win32'?'npm.cmd':'npm',args,cwd,{shell:process.platform==='win32'})
  try{
    mkdirSync(join(stage,'src'),{recursive:true})
    mkdirSync(join(stage,'examples'))
    mkdirSync(consumer)
    for(const path of payload) copyFileSync(join(root,path),join(stage,path))
    chmodSync(join(stage,'cli.mjs'),0o755)
    for(const doc of docs) writeFileSync(join(stage,doc),publicMarkdown(read(doc),'v'+pkg.version))
    writeFileSync(join(stage,'package.json'),JSON.stringify(pkg,null,2)+'\n')
    const [info]=JSON.parse(npm(['pack','--json','--ignore-scripts','--offline','--pack-destination',base],stage))
    checkInventory(info.files)
    const archive=join(base,info.filename)
    const bytes=readFileSync(archive)
    assert.equal(info.integrity,'sha512-'+createHash('sha512').update(bytes).digest('base64'))
    writeFileSync(join(consumer,'package.json'),'{"private":true,"type":"module"}')
    if (pkg.dependencies) {
      // npm ci populated the cache by integrity. Resolve the same artifacts offline.
      const {packages} = JSON.parse(read('package-lock.json'))
      assert.deepEqual(packages[''].dependencies, pkg.dependencies)
      const dependencies = { [pkg.name]: 'file:../' + info.filename }
      writeFileSync(join(consumer,'package.json'), JSON.stringify({private:true, type:'module', dependencies}))
      packages[''] = {dependencies}
      packages['node_modules/' + pkg.name] = {version:pkg.version, resolved:dependencies[pkg.name],
        integrity:info.integrity, dependencies:pkg.dependencies, bin:pkg.bin}
      writeFileSync(join(consumer,'package-lock.json'), JSON.stringify({lockfileVersion:3,packages}))
      npm(['ci','--offline','--ignore-scripts','--no-audit','--no-fund'],consumer)
    } else npm(['install','--offline','--ignore-scripts','--no-audit','--no-fund','--no-package-lock',archive],consumer)
    const installed=join(consumer,'node_modules',pkg.name)
    for(const path of files) assert.deepEqual(readFileSync(join(installed,path)),readFileSync(join(stage,path)),path)
    const bin=join(consumer,'node_modules','.bin',process.platform==='win32'?'kern.cmd':'kern')
    const cli=(args,input)=>run(bin,args,consumer,{input,stdio:'pipe',shell:process.platform==='win32'})
    assert.equal(cli(['--version']).trim(),pkg.version)
    const help=cli(['--help'])
    assert.match(help,/kern ops round/)
    assert.doesNotMatch(help,/node cli\.mjs/)
    assert.match(help,/Exit codes/)
    assert.throws(()=>cli(['ops','missing']),err=>{
      const message=JSON.parse(err.stderr).error.message
      return err.status===2 && message.includes('kern ops.') && !message.includes('cli.mjs')
    })
    assert.equal(JSON.parse(cli(['test','-'],cli(['ops','round']))).passed,3)
    cli(['ledger','keygen','local.ledger-key'])
    cli(['ledger','init','-','--key','local.ledger-key'],cli(['ops','round']))
    assert.equal(JSON.parse(cli(['ledger','verify','--key','local.ledger-key'])).count,1)
    cli(['ledger','sign-key','sign'])
    cli(['ledger','export','range','--key','local.ledger-key'])
    cli(['ledger','checkpoint','sign','point','--key','local.ledger-key'])
    writeFileSync(join(consumer,'policy'),JSON.stringify({
      bucket:'example-kern-archive',owner:'123456789012',region:'us-east-1',prefix:'ledger',
      retainUntil:new Date(Date.now()+7*86400000).toISOString().slice(0,10),storageClass:'STANDARD',
      maxBytes:1048576,maxUsd:'1',rates:{gibMonth:'1',write1000:'1',read1000:'1',retrievalGib:'0',transferGib:'0'}
    }))
    assert.equal(JSON.parse(cli(['ledger','vault','plan','range','point','sign.pub','policy','plan'])).cost.withinBudget,true)
    writeFileSync(join(consumer,'check.mjs'),`
      import assert from 'node:assert/strict'
      import {run,compile,load} from 'kern-graph'
      import {evaluate} from 'kern-graph/client'
      import {linkBundle} from 'kern-graph/modules'
      import {planVault} from 'kern-graph/vault'
      assert.equal(typeof planVault,'function')
      import {createLedger,readLedgerKey} from 'kern-graph/ledger'
      const book=createLedger('.kern-ledger',{key:await readLedgerKey('local.ledger-key')})
      assert.equal((await book.test()).tests.passed,3)
      import {planServices} from 'kern-graph/host'
      import {readFileSync} from 'node:fs'
      import {createRequire} from 'node:module'
      const schema=JSON.parse(readFileSync(createRequire(import.meta.url).resolve('kern-graph/schema')))
      assert.equal(schema.properties.kern.const,1)
      const graph={kern:1,in:{x:'num'},let:{y:['round','$x']},out:{answer:'$y'}}
      const input={x:2.4}
      assert.equal(run(graph,input).out.answer,2)
      assert.equal(load(compile(graph)).run(input).out.answer,2)
      assert.equal(evaluate(JSON.stringify(graph),input).value.out.answer,2)
      assert.equal(typeof linkBundle,'function')
      assert.equal(typeof planServices,'function')
    `)
    run(process.execPath,['check.mjs'],consumer)
    const tsc=join(root,'tools/typecheck/node_modules/typescript/bin/tsc')
    if(existsSync(tsc)){
      copyFileSync(join(root,'tools/client-check.ts'),join(consumer,'check.ts'))
      run(process.execPath,[tsc,'--strict','--module','nodenext','--target','es2022','--noEmit','check.ts'],consumer)
    }
    if(buildDir){
      mkdirSync(buildDir,{recursive:true})
      writeFileSync(join(buildDir,info.filename),bytes)
    }
    return {name:pkg.name,version:pkg.version,filename:info.filename,files:files.length,size:bytes.length,integrity:info.integrity,typed:existsSync(tsc)}
  } finally {rmSync(base,{recursive:true,force:true})}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(JSON.stringify(build(process.argv.includes('--build')?join(root,'dist'):null),null,2))
