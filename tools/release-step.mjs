import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const stable=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
export function nextVersion(current,kind){
  assert.match(current,stable)
  const [major,minor,patch]=current.split('.').map(Number)
  assert.ok(['major','minor','patch'].includes(kind))
  if(kind==='major') return (major+1)+'.0.0'
  if(kind==='minor') return major+'.'+(minor+1)+'.0'
  return major+'.'+minor+'.'+(patch+1)
}
export function change(message){
  const first=message.split('\n')[0]
  const match=first.match(/^(feat|fix|perf|refactor)(?:\([\w./-]+\))?(!)?: (.+)$/)
  if(!match)return null
  const major=match[2]||/^BREAKING[ -]CHANGE: /m.test(message)
  if(!major&&match[1]==='refactor')return null
  const title=match[3].trim()
  assert.ok(title && title.length<=160 && !/[<>\r\n]/.test(title),'Use a short public release title')
  return {kind:major?'major':match[1]==='feat'?'minor':'patch',title}
}
export function notes(text,version){
  assert.match(version,stable)
  const heading='## '+version+' · '
  const section=text.split(/^## /m).slice(1).filter(part=>('## '+part).startsWith(heading))
  assert.equal(section.length,1,'Missing or duplicate changelog section for '+version)
  assert.match(section[0],/^- .+/m)
  return '## '+section[0].trim()+'\n'
}
export function update(pkg,log,kind,title,detail,date){
  assert.ok(title && !/[\r\n<>]/.test(title) && title.length<=160)
  assert.ok(detail && !/[\r\n<>]/.test(detail) && detail.length<=1000)
  assert.match(date,/^\d{4}-\d\d-\d\d$/)
  const version=nextVersion(pkg.version,kind)
  assert.ok(log.includes('## '+pkg.version+' · ')&&!log.includes('## '+version+' · '))
  const index=log.indexOf('\n## ')
  assert.ok(index>=0)
  const block='\n## '+version+' · '+title+'\n\n'+date+' · [npm-Paket](https://www.npmjs.com/package/kern-graph/v/'+version+')\n\n- '+detail+'\n'
  const changelog=log.slice(0,index)+block+log.slice(index)
  notes(changelog,version)
  return {pkg:{...pkg,version},changelog}
}
function range(git,version){
  // A later docs push can supersede an earlier check. Include pending work since the stable tag.
  const tag='refs/tags/v'+version
  if(git('tag','--merged','HEAD','--list','v'+version))return tag
  const before=process.env.PUSH_BASE
  return before&&/^[a-f0-9]{40}$/.test(before)&&!/^0+$/.test(before)?before:'HEAD^'
}
function changes(git,base){
  const commits=git('log','--format=%B%x00',base+'..HEAD').split('\0').map(m=>m.trim())
  const relevant=commits.filter(change)
  const features=relevant.filter(m=>change(m).kind!=='patch')
  assert.ok(features.length<=1,'Push one feature at a time, or prepare the corresponding version explicitly.')
  return features[0]??relevant[0]
}
function main(){
  const [arg,title,description]=process.argv.slice(2)
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
  const pkg=JSON.parse(readFileSync('package.json','utf8'))
  const log=readFileSync('CHANGELOG.md','utf8')
  const base=(arg==='--plan'||arg==='--auto')?range(git,pkg.version):null
  if(arg==='--plan'){
    const message=git('log','-1','--format=%B')
    const previous=JSON.parse(git('show',base+':package.json'))
    notes(log,pkg.version)
    let task='skip'
    if(previous.version!==pkg.version || message.split('\n')[0]==='release: '+pkg.version){
      if(previous.version!==pkg.version)assert.ok(['major','minor','patch'].some(kind=>nextVersion(previous.version,kind)===pkg.version),'Unexpected version step')
      task='publish'
    }else if(changes(git,base))task='bump'
    else if(git('diff','--name-only',base,'HEAD','--','src','cli.mjs','kern.schema.json','examples/operations.json'))
      throw Error('Package changed. Use a feat: or fix: commit or prepare a version with npm run release:feature.')
    console.log('task='+task)
    console.log('version='+pkg.version)
    return
  }
  let kind=arg,summary=title,detail=description
  if(arg==='--auto'){
    const message=changes(git,base)
    assert.ok(message)
    const proposed=change(message)
    assert.ok(proposed)
    kind=proposed.kind
    summary={major:'Inkompatible Änderung',minor:'Neue Funktion',patch:'Korrektur'}[kind]
    detail=proposed.title
    if(kind==='major'){
      const migration=message.match(/^BREAKING[ -]CHANGE: (.+)$/m)
      assert.ok(migration,'Include BREAKING CHANGE: with migration instructions')
      detail+=' · Umstieg — '+migration[1]
    }
  }
  const next=update(pkg,log,kind,summary,detail,new Date().toISOString().slice(0,10))
  writeFileSync('package.json',JSON.stringify(next.pkg,null,2)+'\n')
  writeFileSync('CHANGELOG.md',next.changelog)
  execFileSync(process.execPath,['tools/docs.mjs','--write'],{stdio:'inherit'})
  console.log('release: '+next.pkg.version)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main()
