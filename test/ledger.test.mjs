import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile,readFile,chmod,symlink,unlink,stat,readdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createLedger,generateLedgerKey} from '../src/ledger.mjs'
const file=fileURLToPath(new URL('../examples/upload.kern.json',import.meta.url))
const program=JSON.parse(await readFile(file,'utf8'))
const changes=[{id:'chunked',was:['gt','$sizeMB',50],set:['lt',50,'$sizeMB']}]
async function setup(t,budget){
  const root=await mkdtemp(join(tmpdir(),'kern-ledger-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const dir=join(root,'log'),key=generateLedgerKey()
  const book=createLedger(dir,{key,budget})
  const first=await book.init(program)
  return {root,dir,key,book,first,head:join(dir,'HEAD')}
}
test('L-05 · restore appends to history and stale writes fail without effect',async t=>{
  const {book,dir,key,first}=await setup(t)
  const client=createLedger(dir,{key})
  const patch=await client.patch(changes,{actor:'agent',expected:first.tip,ref:'task-17'})
  await assert.rejects(book.test({expected:first.tip}),/STALE/)
  const restore=await book.restore(1)
  assert.equal(restore.restored,1)
  assert.equal(restore.seq,3)
  assert.deepEqual(await client.program(),program)
  assert.equal((await client.diff(2,3))[0].path,'/let/chunked')
  assert.deepEqual(await client.inspect(2),patch)
  assert.deepEqual(await client.log({actor:'agent',limit:1}),[patch])
  await assert.rejects(client.log({limit:501}),/QUERY/)
  await assert.rejects(client.program(9),/SEQUENCE/)
  await assert.rejects(client.init(program),/EEXIST/)
  await assert.rejects(createLedger(dir,{key:generateLedgerKey()}).verify(),/INTEGRITY/)
})
test('L-05 · busy, interrupted, insecure and damaged local storage',async t=>{
  const {root,dir,head,book,first}=await setup(t)
  const raw=await readFile(head,'utf8')
  assert.ok(!raw.includes('chunked'))
  await writeFile(join(dir,'.pending-orphan'),'uncommitted')
  const lock=join(dir,'LOCK')
  await writeFile(lock,'')
  await assert.rejects(book.test(),/BUSY/)
  await unlink(lock)
  assert.deepEqual(await book.verify(),first)
  if(process.platform!=='win32'){
    assert.equal((await stat(head)).mode&0o777,0o600)
    await chmod(head,0o644)
    await assert.rejects(book.test(),/PERMISSIONS/)
    await chmod(head,0o600)
  }
  await writeFile(head,raw.slice(0,-1))
  await assert.rejects(book.test(),/INTEGRITY/)
  if(process.platform!=='win32'){
    const path=join(root,'other')
    await writeFile(path,raw,{mode:0o600})
    await unlink(head)
    await symlink(path,head)
    await assert.rejects(book.verify(),/FILE/)
  }
})
test('L-05 · CLI refuses bad patches and never overwrites keys or exports',async t=>{
  const {root}=await setup(t)
  const cli=(args,status=0,input)=>{const r=spawnSync(process.execPath,[fileURLToPath(new URL('../cli.mjs',import.meta.url)),'ledger',...args],{cwd:root,encoding:'utf8',input})
    assert.equal(r.status,status,r.stderr)
    return r.stdout&&JSON.parse(r.stdout)}
  const flags=['--key','dev.ledger-key']
  cli(['keygen',flags[1]])
  cli(['keygen',flags[1]],1)
  cli(['init',file,...flags])
  const p=cli(['patch','-',...flags],1,JSON.stringify([{...changes[0],set:['ge','$sizeMB',50]}]))
  assert.equal(p.kind,'rejected')
  assert.deepEqual(cli(['program',...flags]),program)
  assert.equal(cli(['log','--kind','rejected',...flags])[0].seq,2)
  cli(['export','out.kledger',...flags])
  cli(['export','out.kledger',...flags],1)
})
test('L-07 · configured limit rejects a write atomically',async t=>{
  const {book,head}=await setup(t,3200)
  for(let i=0;i<20;i++){
    const raw=await readFile(head,'utf8')
    try{await book.snapshot()}catch(e){
      assert.equal(e.code,'LEDGER_BUDGET')
      assert.equal(await readFile(head,'utf8'),raw)
      return
    }
  }
  assert.fail('Budget not enforced')
})
