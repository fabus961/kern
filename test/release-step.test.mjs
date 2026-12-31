import {test} from 'node:test'
import assert from 'node:assert/strict'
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
