import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {change,notes,update,nextVersion} from '../tools/release-step.mjs'

test('npm · feature, fix, compatibility and documentation use independent release decisions',()=>{
  assert.equal(nextVersion('1.3.2',change('feat(cli): Datei öffnen').kind),'1.4.0')
  assert.equal(nextVersion('1.3.2',change('fix: Fehlercode ausgeben').kind),'1.3.3')
  assert.equal(nextVersion('1.3.2',change('feat!: Änderung\n\nBREAKING CHANGE: Migration').kind),'2.0.0')
  assert.equal(change('fix(client): neue Prüfung\n\nBREAKING CHANGE: Wechsel').kind,'major')
  assert.equal(change('docs: example'),null)
  assert.equal(change('refactor: example'),null)
  assert.equal(change('release: 1.4.0'),null)
  assert.throws(()=>nextVersion('1.2.0-rc.2','minor'))
  assert.throws(()=>change('feat: <html>'))
})
test('npm · changelog contains exactly the new release and keeps earlier notes',()=>{
  const original='# Kern\n\n## 1.3.0 · npm\n\n- old\n'
  const {pkg,changelog}=update({version:'1.3.0'},original,'minor','Neue Funktion','Funktion hinzugefügt.','2026-12-31')
  assert.equal(pkg.version,'1.4.0')
  assert.match(notes(changelog,'1.4.0'),/Funktion hinzugefügt/)
  assert.doesNotMatch(notes(changelog,'1.4.0'),/old/)
  assert.equal(notes(changelog,'1.3.0'),notes(original,'1.3.0'))
  assert.throws(()=>notes(changelog+changelog,'1.4.0'))
  assert.throws(()=>update({version:'1.3.0'},original,'minor','test','a\n## forged','2026-12-31'))
})

test('npm · a newer documentation push still includes the pending feature since the tag',t=>{
  const cwd=mkdtempSync(join(tmpdir(),'kern-plan-'))
  t.after(()=>rmSync(cwd,{force:true,recursive:true}))
  const git=(...args)=>execFileSync('git',['-c','user.name=Test','-c','user.email=test@example.invalid','-c','commit.gpgsign=false',...args],{cwd})
  git('init','-q')
  writeFileSync(join(cwd,'package.json'),'{"version":"1.3.0"}')
  writeFileSync(join(cwd,'CHANGELOG.md'),'# Kern\n\n## 1.3.0 · npm\n\n- first\n')
  git('add','.')
  const commit=message=>git('commit','--allow-empty','-m',message)
  commit('release: 1.3.0')
  git('tag','v1.3.0')
  const plan=()=>execFileSync(process.execPath,[fileURLToPath(new URL('../tools/release-step.mjs',import.meta.url)),'--plan'],
    {cwd,encoding:'utf8',env:{...process.env,PUSH_BASE:'',GITHUB_EVENT_NAME:'workflow_dispatch'}})
  commit('docs: Hinweis')
  assert.match(plan(),/task=skip/)
  commit('feat(cli): Datei öffnen')
  commit('docs: Anleitung')
  assert.match(plan(),/task=bump/)
})
