// Only compare a known version to the public registry. Never run code from a downloaded archive.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {files,build,publicMarkdown} from './npm-package.mjs'
import {notes} from './release-step.mjs'

const pkg=JSON.parse(readFileSync('package.json'))
const tag='v'+pkg.version
const registry='https://registry.npmjs.org/kern-graph'
const request=url=>fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'cache-control':'no-cache'}})
assert.equal(pkg.name,'kern-graph')
const pack=build('dist')
const file='dist/'+pack.filename
const local=readFileSync(file)
const entry=publicMarkdown(notes(readFileSync('CHANGELOG.md','utf8'),pkg.version),tag)
const getVersion=async()=>{
  const response=await request(registry+'/'+pkg.version)
  if(response.status===404)return null
  assert.ok(response.ok,'Registry HTTP '+response.status)
  return response.json()
}
let metadata=await getVersion()
if(!metadata && process.argv.includes('--publish')){
  assert.equal(process.env.GITHUB_ACTIONS,'true')
  assert.equal(process.env.GITHUB_REPOSITORY,'fabus961/kern')
  assert.equal(process.env.GITHUB_REF,'refs/heads/main')
  assert.equal(process.env.GITHUB_SHA,execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim())
  const latest=await request(registry+'/latest')
  assert.ok(latest.ok,'Initial release requires npm login and a trusted publisher')
  const existing=await latest.json()
  assert.equal(existing.repository.url,pkg.repository.url)
  assert.ok(pkg.version.localeCompare(existing.version,'en',{numeric:true})>0,'Refusing a downgrade')
  execFileSync('npm',['publish',file,'--ignore-scripts','--provenance','--access','public','--tag','latest'],{stdio:'inherit'})
  for(let n=0;n<12&&!metadata;n++){
    await delay(5000)
    metadata=await getVersion()
  }
}
assert.ok(metadata,'Version missing on npm')
assert.equal(metadata.name,pkg.name)
assert.equal(metadata.version,pkg.version)
assert.equal(metadata.repository.url,pkg.repository.url)
assert.equal(metadata.dist.tarball,registry+'/-/'+pack.filename)
const response=await request(metadata.dist.tarball)
assert.ok(response.ok)
const bytes=Buffer.from(await response.arrayBuffer())
assert.equal('sha512-'+createHash('sha512').update(bytes).digest('base64'),metadata.dist.integrity)
const tar=(bytes,...args)=>execFileSync('tar',args,{input:bytes,maxBuffer:2**21})
const names=tar(bytes,'-tzf','-').toString().trim().split('\n').sort()
assert.deepEqual(names,files.map(name=>'package/'+name))
for(const name of names)assert.ok(tar(bytes,'-xzOf','-',name).equals(tar(local,'-xzOf','-',name)),name+' differs from npm')
const latest=await request(registry+'/latest')
assert.ok(latest.ok)
assert.equal((await latest.json()).version,pkg.version,'Registry latest has not caught up or a newer release exists')
mkdirSync('dist/release',{recursive:true})
writeFileSync('dist/release/'+pack.filename,bytes)
writeFileSync('dist/notes.md',entry+'\n[Auf npm installieren](https://www.npmjs.com/package/kern-graph/v/'+pkg.version+') · [Vollständiges Changelog](https://github.com/fabus961/kern/blob/'+tag+'/CHANGELOG.md)\n\n`npm install kern-graph@'+pkg.version+'`\n')
console.log('Verified npm latest, integrity and all '+names.length+' files for '+tag)
