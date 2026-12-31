// Only compare a known version to the public registry. Never run code from a downloaded archive.
import assert from 'node:assert/strict'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {publishedArchive} from './registry-read.mjs'
import {files,build,publicMarkdown} from './npm-package.mjs'
import {notes} from './release-step.mjs'

const pkg=JSON.parse(readFileSync('package.json'))
const tag='v'+pkg.version
const registry='https://registry.npmjs.org/kern-graph'
const request=url=>fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'cache-control':'no-cache'}})
assert.equal(pkg.name,'kern-graph')
const pack=build('dist')
// A bare dist/name.tgz can be parsed as a GitHub shorthand instead of a local tarball.
const file=resolve('dist',pack.filename)
const local=readFileSync(file)
const entry=publicMarkdown(notes(readFileSync('CHANGELOG.md','utf8'),pkg.version),tag)
const args=['publish',file,'--ignore-scripts','--access','public','--tag','latest']
const mode=process.argv[2]
assert.ok(process.argv.length<=3 && [undefined,'--dry-run','--publish'].includes(mode))
const publish=mode==='--publish'
function dryRun(){
  // npm checks for existing versions even offline when its normal cache contains metadata.
  const cache=mkdtempSync(join(tmpdir(),'kern-npm-preview-'))
  const env={...process.env}
  delete env.ACTIONS_ID_TOKEN_REQUEST_URL
  delete env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
  try{
    const options=[...args,'--dry-run','--offline','--json','--cache',cache]
    const report=JSON.parse(execFileSync('npm',options,{encoding:'utf8',env}))
    const preview=report[pkg.name]??report
    assert.equal(preview.id,pkg.name+'@'+pkg.version)
    assert.equal(preview.integrity,pack.integrity)
    assert.equal(preview.filename,pack.filename)
    console.log('Verified npm publish dry run for '+preview.id)
  }finally{rmSync(cache,{recursive:true,force:true})}
}
if(mode==='--dry-run'){
  dryRun()
  process.exit(0)
}
if(publish){
  const current=await request(registry+'/'+pkg.version)
  assert.ok(current.ok||current.status===404,'Registry HTTP '+current.status)
  if(current.status===404){
    assert.equal(process.env.GITHUB_ACTIONS,'true')
    assert.equal(process.env.GITHUB_REPOSITORY,'fabus961/kern')
    assert.equal(process.env.GITHUB_REF,'refs/heads/main')
    assert.equal(process.env.GITHUB_SHA,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim())
    const latest=await request(registry+'/latest')
    assert.ok(latest.ok,'Initial release requires npm login and a trusted publisher')
    const existing=await latest.json()
    assert.equal(existing.repository.url,pkg.repository.url)
    assert.ok(pkg.version.localeCompare(existing.version,'en',{numeric:true})>0,'Refusing a downgrade')
    dryRun()
    execFileSync('npm',[...args,'--provenance'],{stdio:'inherit'})
  }
}
const {bytes,metadata}=await publishedArchive(pkg,pack.filename,request,{wait:publish||process.env.GITHUB_ACTIONS==='true'})
assert.equal('sha512-'+createHash('sha512').update(bytes).digest('base64'),metadata.dist.integrity)
const tar=(bytes,...args)=>execFileSync('tar',args,{input:bytes,maxBuffer:2**21})
const names=tar(bytes,'-tzf','-').toString().trim().split('\n').sort()
assert.deepEqual(names,files.map(name=>'package/'+name))
for(const name of names)assert.ok(tar(bytes,'-xzOf','-',name).equals(tar(local,'-xzOf','-',name)),name+' differs from npm')
mkdirSync('dist/release',{recursive:true})
writeFileSync('dist/release/'+pack.filename,bytes)
writeFileSync('dist/notes.md',entry+'\n[Install from npm](https://www.npmjs.com/package/kern-graph/v/'+pkg.version+') · [Full changelog](https://github.com/fabus961/kern/blob/'+tag+'/CHANGELOG.md)\n\n`npm install kern-graph@'+pkg.version+'`\n')
console.log('Verified npm latest, integrity and all '+names.length+' files for '+tag)
