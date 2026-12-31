import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'

// Never repeat a publish. Only retry reads while the public endpoints converge.
export async function publishedArchive(pkg,filename,request,{wait=false,pause=delay}={}){
  const registry='https://registry.npmjs.org/'+pkg.name
  const archive=registry+'/-/'+filename
  const read=async url=>{
    const response=await request(url)
    if(response.status===404)return null
    assert.ok(response.ok,'Registry HTTP '+response.status)
    return response
  }
  // A queued upload and a cached negative lookup can each take several minutes.
  const interval=10000, maxWait=12*60*1000
  for(let elapsed=0;elapsed<=(wait?maxWait:0);elapsed+=interval){
    if(elapsed)await pause(interval)
    const metadata=await (await read(registry+'/'+pkg.version))?.json()
    if(!metadata)continue
    assert.equal(metadata.name,pkg.name)
    assert.equal(metadata.version,pkg.version)
    assert.equal(metadata.repository.url,pkg.repository.url)
    assert.equal(metadata.dist.tarball,archive)
    const latest=await (await read(registry+'/latest'))?.json()
    if(!latest)continue
    if(latest.version!==pkg.version){
      assert.ok(latest.version.localeCompare(pkg.version,'en',{numeric:true})<0,'Newer version already published')
      continue
    }
    assert.equal(latest.dist.integrity,metadata.dist.integrity)
    const response=await read(archive)
    if(response)return {bytes:Buffer.from(await response.arrayBuffer()),metadata}
  }
  throw Error('Version, latest and archive are not all available for '+pkg.name+'@'+pkg.version)
}
