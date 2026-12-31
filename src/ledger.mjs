// Local, single-writer storage. Only HEAD is mutable. Sealed segments use their content digest.
import {open,lstat,mkdir,rename,unlink,link} from 'node:fs/promises'
import {constants} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import * as Kern from './kern.mjs'
import {ledgerEngine} from './ledger-core.mjs'

const core=ledgerEngine(Kern)
const ensure=core.require
const json=JSON.stringify
const hash=data=>createHash('sha256').update(data).digest('hex')
const maximum=128*1024*1024
const defaultBudget=64*1024*1024
const segmentBytes=256*1024
const fileLimit=16*1024*1024
const frameLimit=100000
const byteLength=o=>Buffer.byteLength(json(o))
export const generateLedgerKey=core.generateKey

function permissions(s,dir=false){
  ensure(dir?s.isDirectory():s.isFile()&&s.nlink===1,'FILE')
  if(process.platform!=='win32')ensure(!(s.mode&0o077)&&s.uid===process.getuid(),'PERMISSIONS')
}
async function checkDirectory(dir){
  permissions(await lstat(dir),true)
}
async function readFile(file,max=fileLimit){
  const s=await lstat(file)
  permissions(s)
  ensure(s.size<=max,'SIZE')
  const h=await open(file,constants.O_RDONLY|(constants.O_NOFOLLOW||0))
  try{
    const f=await h.stat()
    permissions(f)
    ensure(s.ino===f.ino&&s.dev===f.dev&&f.size===s.size,'FILE')
    const data=await h.readFile('utf8')
    ensure(Buffer.byteLength(data)===f.size,'FILE')
    return data
  }finally{await h.close()}
}
async function syncDirectory(dir){
  if(process.platform==='win32')return
  const handle=await open(dir,'r')
  try{await handle.sync()}finally{await handle.close()}
}
async function writeNew(path,text){
  const handle=await open(path,'wx',0o600)
  try{await handle.writeFile(text);await handle.sync()}finally{await handle.close()}
}
async function publish(dir,name,text,replace=false){
  const temp=join(dir,'.pending-'+randomUUID()),target=join(dir,name)
  try{
    await writeNew(temp,text)
    if(replace)await rename(temp,target)
    else {await link(temp,target);await unlink(temp)}
    await syncDirectory(dir)
  }finally{await unlink(temp).catch(()=>{})}
}
function checkedJSON(raw){
  let value
  try{value=JSON.parse(raw)}catch{ensure(false)}
  ensure(json(value)===raw)
  return value
}
function budgetOK(n){
  ensure(Number.isSafeInteger(n)&&n>=1024&&n<=maximum,'BUDGET')
}
function stats(parts,budget){
  const first=parts[0],last=parts.at(-1)
  const count=parts.reduce((n,p)=>n+p.rows.length,0)
  return {id:first.id,first:first.first,last:last.first+last.rows.length-1,count,tip:last.tip,
    previous:first.parent,segments:parts.length,bytes:byteLength({version:1,parts}),budget}
}
function structure(parts,budget){
  ensure(Array.isArray(parts)&&parts.length&&parts.length<=4096)
  budgetOK(budget)
  let previous,total=0
  for(const p of parts){
    ensure(p&&Array.isArray(p.rows)&&p.rows.length&&p.rows.length<=core.width&&
      Number.isSafeInteger(p.first)&&p.first>0&&Number.isSafeInteger(p.first+p.rows.length))
    if(previous)ensure(p.id===previous.id&&p.first===previous.first+previous.rows.length&&p.parent===previous.tip)
    previous=p
    total+=p.rows.length
    ensure(total<=frameLimit&&byteLength(p)<fileLimit,'SIZE')
  }
  const info=stats(parts,budget)
  ensure(info.bytes<=budget,'BUDGET')
  return info
}
async function scan(k,parts,budget,seq){
  const info=structure(parts,budget)
  let selected,tail
  const events=[]
  for(const part of parts){
    tail=await core.read(k,part,seq)
    if(tail.selected)selected=tail.selected
    events.push(...tail.events)
  }
  if(info.first>1)ensure(events[0].kind==='archive')
  if(seq!==undefined)ensure(selected,'SEQUENCE')
  return {info,events,tail,selected}
}
function pack(parts){return {version:1,parts}}
function unpack(data){
  ensure(data&&data.version===1&&Object.keys(data).sort().join(',')==='parts,version','FORMAT')
  return data.parts
}
async function readHead(dir){
  const head=checkedJSON(await readFile(join(dir,'HEAD')))
  ensure(head?.version===1&&Object.keys(head).sort().join()==='active,budget,sealed,version'&&Array.isArray(head.sealed)&&head.sealed.length<4096)
  budgetOK(head.budget)
  let size=0
  const parts=[]
  for(const name of head.sealed){
    ensure(typeof name==='string'&&/^[a-f0-9]{64}$/.test(name))
    const text=await readFile(join(dir,name+'.segment'))
    size+=Buffer.byteLength(text)
    ensure(size<=head.budget&&hash(text)===name)
    parts.push(checkedJSON(text))
  }
  parts.push(head.active)
  structure(parts,head.budget)
  return {parts,budget:head.budget}
}
async function commit(dir,parts,budget,replace=true,already=0){
  const info=structure(parts,budget)
  const sealed=[]
  for(const part of parts.slice(0,-1)){
    const text=json(part),name=hash(text)
    if(sealed.length<already){sealed.push(name);continue}
    try{await publish(dir,name+'.segment',text)}
    catch(e){
      if(e.code!=='EEXIST')throw e
      ensure(await readFile(join(dir,name+'.segment'))===text)
    }
    sealed.push(name)
  }
  const head=json({version:1,budget,sealed,active:parts.at(-1)})
  ensure(Buffer.byteLength(head)<=fileLimit,'SIZE')
  await publish(dir,'HEAD',head,replace)
  return info
}
async function locked(dir,task){
  await checkDirectory(dir)
  const file=join(dir,'LOCK')
  let handle
  try{handle=await open(file,'wx',0o600)}
  catch(e){if(e.code==='EEXIST')ensure(false,'BUSY');throw e}
  try{return await task()}
  finally{await handle.close();await unlink(file)}
}

export async function readLedgerKey(path){
  const secret=(await readFile(path,256)).trim()
  await core.key(secret)
  return secret
}
export async function writeLedgerKey(path){
  await writeNew(path,generateLedgerKey()+'\n')
  await syncDirectory(dirname(resolve(path)))
}
export async function readBundle(path){
  return checkedJSON(await readFile(path,maximum))
}
export async function writeBundle(path,data){
  const raw=json(data)
  ensure(Buffer.byteLength(raw)<=maximum,'SIZE')
  await writeNew(path,raw)
  await syncDirectory(dirname(resolve(path)))
}

// Every operation reloads the committed head. The private cache only skips decoding identical data.
export function createLedger(path,{key,budget=defaultBudget}={}){
  const dir=resolve(path)
  budgetOK(budget)
  let cached
  async function load(k,seq){
    const {parts,budget}=await readHead(dir)
    const fingerprint=hash(json([parts,budget]))
    const state=seq===undefined&&cached?.fingerprint===fingerprint?cached.view:await scan(k,parts,budget,seq)
    if(seq===undefined)cached={fingerprint,view:state}
    return {...state,parts,budget}
  }
  const read=async (seq)=>load(await core.key(key),seq)
  async function start(parts){
    await mkdir(dir,{mode:0o700})
    return locked(dir,()=>commit(dir,parts,budget,false))
  }
  async function append(request,{expected}={}){
    const k=await core.key(key)
    return locked(dir,async()=>{
      const state=await load(k,request.kind==='restore'?request.target:undefined)
      if(expected!==undefined)ensure(expected===state.info.tip,'STALE')
      if(request.kind==='restore'){
        ensure(state.selected,'SEQUENCE')
        request={...request,program:JSON.parse(state.selected.source)}
      }
      const {parts,tail}=state
      const rotate=tail.part.rows.length>=core.width||byteLength(tail.part)>=segmentBytes
      const next=await core.append(k,rotate?core.fresh(tail):tail,request)
      if(rotate)parts.push(next.part)
      else parts[parts.length-1]=next.part
      const info=await commit(dir,parts,state.budget,true,state.info.segments-1)
      const events=[...state.events,next.event]
      cached={fingerprint:hash(json([parts,state.budget])),view:{info,events,tail:{
        part:next.part,last:next.last,revision:next.revision,source:next.source,events:next.events}}}
      return structuredClone({event:next.event,value:next.value})
    })
  }
  return {
    async init(program,meta={}){
      const k=await core.key(key)
      const state=await core.append(k,core.fresh(),{...meta,kind:'init',program})
      return start([state.part])
    },
    async verify(){return structuredClone((await read()).info)},
    async log(filter){return structuredClone(core.select((await read()).events,filter))},
    async inspect(seq){
      ensure(Number.isSafeInteger(seq),'SEQUENCE')
      return (await read(seq)).selected.event
    },
    async program(seq){
      const state=await read(seq)
      return JSON.parse(state.selected?.source??state.tail.source)
    },
    async diff(from,to){
      ensure([from,to].every(Number.isSafeInteger),'SEQUENCE')
      const k=await core.key(key),state=await load(k,from)
      const right=await scan(k,state.parts,state.budget,to)
      return core.diff(JSON.parse(state.selected.source),JSON.parse(right.selected.source))
    },
    async record(program,options={}){return (await append({...options,kind:'edit',program},options)).event},
    async test(options={}){return (await append({...options,kind:'test'},options)).event},
    async preview(changes,options={}){return (await append({...options,kind:'preview',changes},options)).event},
    async patch(changes,options={}){return (await append({...options,kind:'patch',changes},options)).event},
    async snapshot(options={}){return (await append({...options,kind:'snapshot'},options)).event},
    async restore(target,options={}){
      ensure(Number.isSafeInteger(target)&&target>=1,'SEQUENCE')
      return (await append({...options,kind:'restore',target},options)).event
    },
    async mark(kind,ref,options={}){
      ensure(['approve','deploy'].includes(kind)&&!!ref,'ACTION')
      return (await append({...options,kind,ref},options)).event
    },
    async export(){return pack((await read()).parts)},
  }
}
