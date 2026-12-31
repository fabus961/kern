// Encrypted, document-local history. No browser storage permission or server required.
const ledgerEngineUI = ledgerEngine(Kern),
  ledgers = new WeakMap(),
  ledgerPrivate = new WeakSet()
let ledgerGeneration = 0
$('modal').addEventListener('close', () => {
  if (!$('modal').open && $('modalTitle').textContent === 'Kern Ledger') {
    ledgerGeneration++
    $('dialogBody').replaceChildren()
  }
})
function ledgerAttach(doc, session) {
  ledgerPrivate.add(doc)
  ledgers.set(doc, session)
  ledgerIndicator()
}
function confirmPlaintext(docs) {
  return (
    !docs.some((doc) => ledgerPrivate.has(doc)) ||
    confirm(
      ledgerText(
        'Diese Datei enthält unverschlüsselte Inhalte aus einem Ledger-Tab. Trotzdem speichern?',
        'This file contains unencrypted data from a Ledger tab. Save it anyway?',
      ),
    )
  )
}
const ledgerBudget = 8 * 1024 * 1024
const ledgerDirty = (doc) => !!ledgers.get(doc)?.dirty
const ledgerText = (de, en) => (english ? en : de)
function ledgerDiscard(doc) {
  return (
    !ledgerDirty(doc) ||
    confirm(ledgerText('Verlauf ohne neuen Export schließen?', 'Close history without another export?'))
  )
}
function ledgerIndicator() {
  const session = ledgers.get(currentDoc)
  statusStorage()
  $('ledger').classList.toggle('active', !!session)
  $('ledger').classList.toggle('paused', !!session?.error)
  $('ledger')
    .querySelector('span')
    ?.replaceChildren(session?.error ? 'Ledger !' : session ? 'Ledger •' : 'Ledger')
}
function ledgerBundle(parts) {
  return json({ version: 1, parts })
}
function ledgerSession(key) {
  return {
    key,
    parts: [],
    events: [],
    pending: Promise.resolve(),
    left: 32 * 1024 * 1024,
    actor: 'human',
  }
}
async function ledgerAppend(s, request, commitIf = () => true) {
  const engine = ledgerEngineUI,
    prev = s.tail
  const rotate = !prev || prev.part.rows.length >= engine.width || json(prev.part).length >= 256 * 1024
  const next = await engine.append(s.key, rotate ? engine.fresh(prev) : prev, request)
  const parts = [...s.parts.slice(0, rotate ? s.parts.length : -1), next.part]
  engine.require(
    ledgerBundle(parts).length <= ledgerBudget && next.size <= s.left && s.events.length < 5000,
    'BUDGET',
  )
  if (!commitIf()) return
  s.parts = parts
  s.left -= next.size
  s.events.push(next.event)
  s.tail = {
    part: next.part,
    last: next.last,
    revision: next.revision,
    events: next.events,
    source: next.source,
  }
  s.dirty = true
  return next.event
}
function trackLedger(program, request) {
  const s = ledgers.get(currentDoc)
  if (!s || s.error) return
  s.dirty = true
  const actor = s.actor
  s.pending = s.pending
    .then(async () => {
      if (s.error) return
      if (json(program) !== s.tail.source) {
        const edit = await ledgerAppend(s, { kind: 'edit', actor, program })
        if (edit.kind === 'rejected') return
      }
      await ledgerAppend(s, { ...request, actor })
    })
    .catch(() => {
      s.error = true
      ledgerIndicator()
      notify(
        ledgerText(
          'Aufzeichnung pausiert. Letzten Stand exportieren.',
          'Recording paused. Export the last good revision.',
        ),
      )
    })
  return s.pending
}
async function ledgerOpen(archive, keyfile) {
  const engine = ledgerEngineUI
  engine.require(archive && archive.size <= ledgerBudget && keyfile && keyfile.size <= 256)
  const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(
      await archive.arrayBuffer(),
    ),
    bundle = JSON.parse(text)
  engine.require(
    json(bundle) === text &&
      Object.keys(bundle).sort().join() === 'parts,version' &&
      bundle.version === 1 &&
      Array.isArray(bundle.parts) &&
      bundle.parts.length > 0 &&
      bundle.parts.length <= 4096,
  )
  const s = ledgerSession(await engine.key((await keyfile.text()).trim()))
  for (const part of bundle.parts) {
    if (s.tail)
      engine.require(
        part.id === s.tail.part.id && part.first === s.tail.last + 1 && part.parent === s.tail.part.tip,
      )
    const tail = await engine.read(s.key, part, undefined, s)
    engine.extend(s.events, tail)
    s.parts.push(part)
    engine.require(s.events.length <= 5000)
    s.tail = tail
  }
  return s
}
async function ledgerSource(s, seq) {
  const part = s.parts.find((p) => p.first <= seq && seq < p.first + p.rows.length)
  const { selected } = await ledgerEngineUI.read(s.key, part, seq)
  return Kern.parse(selected.source)
}
function ledgerAction(body, fn) {
  return async (e) => {
    const generation = ledgerGeneration
    if (body.getAttribute('aria-busy') === 'true') return
    body.setAttribute('aria-busy', 'true')
    const b = e.currentTarget
    b.disabled = true
    try {
      await fn()
    } catch {
      if (generation !== ledgerGeneration || !$('modal').open) return
      const error = el(
        'p',
        'error',
        ledgerText(
          'Aktion fehlgeschlagen. Prüfe Programm, Dateigröße und Schlüssel.',
          'Action failed. Check the program, file size and key.',
        ),
      )
      error.setAttribute('role', 'alert')
      body.prepend(error)
    } finally {
      if (generation === ledgerGeneration) body.removeAttribute('aria-busy')
      b.disabled = false
    }
  }
}
async function ledgerPanel() {
  const generation = ++ledgerGeneration
  const t = ledgerText,
    doc = currentDoc,
    s = ledgers.get(doc),
    body = show('Kern Ledger')
  body.removeAttribute('aria-busy')
  const current = () =>
    generation === ledgerGeneration &&
    doc === currentDoc &&
    $('modal').open &&
    $('modalTitle').textContent === 'Kern Ledger'
  const action = (id, text, fn, style) => {
    const b = button(text, ledgerAction(body, fn), style)
    b.id = id
    return b
  }
  if (!s) {
    body.append(
      el(
        'p',
        '',
        t(
          'Dieses Programm mit Tests lokal verschlüsseln. Ledger erfasst geprüfte Änderungen beim Ausführen, Patch-Prüfungen und manuelle Prüfpunkte. Eingaben und Antworten bleiben außerhalb des Verlaufs.',
          'Encrypt this program and its tests locally. Ledger records checked edits on Run, patch reviews and manual checkpoints. Inputs and responses stay out of history.',
        ),
      ),
      el(
        'p',
        'muted',
        t(
          'Schlüssel separat sichern. Vor dem Schließen exportieren. Ledger-Tabs bleiben bis zum Schließen von Autosave ausgenommen.',
          'Keep the key separately. Export before closing. Ledger tabs stay out of Autosave until closed.',
        ),
      ),
    )
    body.append(
      action(
        'ledgerStart',
        t('Starten und Schlüssel sichern', 'Start and save key'),
        async () => {
          if (
            autosave &&
            !ledgerPrivate.has(doc) &&
            !confirm(
              t(
                'Diesen Tab aus der Autosave-Sicherung entfernen und nur im Speicher weiterarbeiten? Vorhandene Dateien bleiben erhalten.',
                'Remove this tab from the Autosave backup and keep working in memory? Existing files will remain.',
              ),
            )
          )
            return
          const source = texts.program
          const secret = ledgerEngineUI.generateKey()
          const session = ledgerSession(await ledgerEngineUI.key(secret))
          await ledgerAppend(session, { kind: 'init', program: Kern.parse(source) })
          if (!current() || ledgers.has(doc) || source !== texts.program) return
          downloadFile(session.tail.part.id + '.ledger-key', secret + '\n', 'text/plain')
          ledgerAttach(doc, session)
          if (autosave) persist()
          await ledgerPanel()
        },
        'primary',
      ),
    )
    body.append(el('h3', '', t('Verlauf in neuem Tab öffnen', 'Open history in a new tab')))
    function field(id, text) {
      const label = el('label', '', text),
        input = el('input', 'ledgerFile')
      input.autocomplete = 'off'
      input.type = 'file'
      input.id = id
      label.append(input)
      body.append(label)
      return input
    }
    const archive = field('ledgerArchive', t('Archiv (.kledger)', 'Archive (.kledger)'))
    const key = field('ledgerKey', t('Schlüssel (.ledger-key)', 'Key (.ledger-key)'))
    body.append(
      action('ledgerOpen', t('Prüfen und öffnen', 'Verify and open'), async () => {
        const bundle = archive.files[0],
          secret = key.files[0]
        archive.value = ''
        key.value = ''
        const session = await ledgerOpen(bundle, secret)
        const p = Kern.parse(session.tail.source)
        if (!current() || ledgers.has(doc) || !newDocument()) return
        const label = 'Ledger ' + session.tail.part.id.slice(0, 6)
        $('example').add(new Option(label, 'file', true, true))
        loadProgram(p, p.tests?.[0]?.in ?? {}, 'file', [], contextFor(p, p.tests?.[0]), label, session)
        await ledgerPanel()
      }),
    )
    return
  }
  await s.pending
  if (!current()) return
  const tail = s.tail,
    events = s.events
  const info = el(
    'p',
    'muted',
    events.length +
      t(' Ereignisse · ', ' events · ') +
      Math.ceil(ledgerBundle(s.parts).length / 1024) +
      ' KiB / 8192 KiB · ' +
      tail.part.tip.slice(0, 12),
  )
  body.append(info)
  if (s.error)
    body.append(
      el(
        'p',
        'error',
        t(
          'Pausiert. Ereignisse können fehlen. Exportiere den letzten geprüften Stand.',
          'Paused. Events may be missing. Export the last verified revision.',
        ),
      ),
    )
  else if (s.dirty)
    body.append(
      el(
        'p',
        '',
        t(
          'Nur in diesem Tab. Sichere den Verlauf vor dem Schließen.',
          'Only in this tab. Export history before closing.',
        ),
      ),
    )
  const tools = el('div', 'ledgerTools')
  const select = (label, choices) => {
    const field = el('select')
    field.setAttribute('aria-label', label)
    for (const [key, value] of choices) field.add(new Option(value, key))
    return field
  }
  const roles = [
    ['human', t('Mensch', 'Human')],
    ['agent', t('Agent', 'Agent')],
    ['system', 'System'],
  ]
  const role = select(t('Neue Einträge als', 'Label new events'), roles.slice(0, 2))
  role.value = s.actor
  role.onchange = () => {
    s.actor = role.value
  }
  if (!s.error)
    tools.append(
      role,
      action('ledgerRecord', t('Stand prüfen', 'Check revision'), async () => {
        await trackLedger(Kern.parse(texts.program), { kind: 'snapshot' })
        if (current()) await ledgerPanel()
      }),
    )
  tools.append(
    action(
      'ledgerExport',
      t('Exportieren', 'Export'),
      () => {
        downloadFile(tail.part.id + '-' + tail.last + '.kledger', ledgerBundle(s.parts))
        if (!s.dirty) return
        if (tools.querySelector('#ledgerSaved')) return
        const saved = action('ledgerSaved', t('Datei ist gesichert', 'File saved'), async () => {
          if (!current() || s.tail !== tail) return
          s.dirty = false
          await ledgerPanel()
        })
        tools.append(saved)
        info.textContent += ' · ' + t('Download prüfen und bestätigen', 'Check and confirm the download')
      },
      'primary',
    ),
    action('ledgerStop', t('Beenden', 'Stop'), () => {
      if (!ledgerDiscard(doc)) return
      ledgers.delete(doc)
      ledgerIndicator()
      $('modal').close()
    }),
  )
  const filters = el('div', 'ledgerTools')
  const search = el('input')
  search.autocomplete = 'off'
  search.spellcheck = false
  search.type = 'search'
  search.placeholder = t('Knoten oder Referenz', 'Node or reference')
  search.setAttribute('aria-label', search.placeholder)
  const filter = select(t('Urheber', 'Actor'), [['', t('Alle Rollen', 'All roles')], ...roles])
  const names = {
    init: t('Start', 'Start'),
    test: 'Test',
    run: t('Ausführung', 'Run'),
    restore: t('Wiederherstellung', 'Restore'),
    edit: t('Änderung', 'Edit'),
    rejected: t('Abgelehnt', 'Rejected'),
    preview: t('Vorschau', 'Preview'),
    snapshot: t('Prüfpunkt', 'Snapshot'),
    archive: t('Archiv', 'Archive'),
    patch: 'Patch',
    approve: t('Freigabe', 'Approval'),
    deploy: 'Deployment',
  }
  const kind = select(t('Ereignis', 'Event'), [
    ['', t('Alle Ereignisse', 'All events')],
    ...Object.entries(names),
  ])
  filters.append(search, filter, kind)
  const feed = el('div'),
    detail = el('div')
  feed.id = 'ledgerFeed'
  detail.id = 'ledgerDetail'
  detail.setAttribute('aria-live', 'polite')
  body.append(tools, filters, feed, detail)
  let selected,
    limit = 40
  async function inspect(event, b) {
    selected = event
    for (const row of feed.children) row.setAttribute('aria-current', String(row === b))
    const previous = await ledgerSource(s, event.seq)
    const changes = ledgerEngineUI.diff(previous, Kern.parse(tail.source))
    if (selected !== event || !current()) return
    detail.replaceChildren(
      el('h3', '', '#' + event.seq + ' → #' + tail.last),
      el(
        'p',
        'muted',
        event.time + ' · ' + event.hash.slice(0, 16) + (event.ref ? ' · ' + event.ref : ''),
      ),
    )
    if (event.error) detail.append(el('p', 'error', event.error + ' · ' + names[event.action]))
    if (event.impact)
      detail.append(el('p', '', t('Ausgaben', 'Outputs') + ' · ' + event.impact.outputs.join(', ')))
    if (!changes.length) detail.append(el('p', '', t('Gleicher Programmstand', 'Same program revision')))
    for (const c of changes.slice(0, 80)) {
      const line = el('pre', '', c.path + '\n')
      line.append(
        el('del', '', '− ' + (json(c.from) ?? '∅')),
        el('br'),
        el('ins', '', '+ ' + (json(c.to) ?? '∅')),
      )
      detail.append(line)
    }
    if (changes.length > 80)
      detail.append(el('p', '', t('Erste 80 Unterschiede', 'First 80 differences')))
    if (changes.length && !s.error)
      detail.append(
        action(
          'ledgerRestore',
          t('Diesen Stand wiederherstellen', 'Restore this revision'),
          async () => {
            if (
              !confirm(
                t(
                  'Programm ersetzen und Wiederherstellung anhängen? Eingaben und Zustand bleiben erhalten.',
                  'Replace program and append a restore? Inputs and state stay unchanged.',
                ),
              )
            )
              return
            const source = texts.program
            const result = await ledgerAppend(
              s,
              {
                kind: 'restore',
                actor: s.actor,
                target: event.seq,
                program: previous,
              },
              () => current() && ledgers.get(doc) === s && tail === s.tail && source === texts.program,
            )
            if (result?.kind === 'restore' && current()) {
              texts.program = format(previous)
              positions.program = [0, 0, 0]
              selectTab('program', true)
              execute()
            }
            if (current()) await ledgerPanel()
          },
        ),
      )
  }
  function draw() {
    selected = null
    detail.replaceChildren()
    feed.replaceChildren()
    const q = search.value.toLowerCase()
    const matches = events
      .filter(
        (e) =>
          (!kind.value || kind.value === e.kind) &&
          (!filter.value || e.actor === filter.value) &&
          (!q || [...e.nodes, e.ref || ''].some((x) => x.toLowerCase().includes(q))),
      )
      .reverse()
    if (!matches.length) feed.append(el('p', '', t('Keine Treffer', 'No matches')))
    for (const e of matches.slice(0, limit)) {
      const row = button(
        '#' +
          e.seq +
          ' · ' +
          names[e.kind] +
          ' · ' +
          roles.find(([a]) => e.actor === a)[1] +
          ' · ' +
          e.tests.passed +
          '/' +
          (e.tests.passed + e.tests.failed) +
          ' Tests ' +
          e.nodes.slice(0, 3).join(' '),
      )
      row.dataset.seq = e.seq
      row.onclick = ledgerAction(body, () => inspect(e, row))
      feed.append(row)
    }
    if (matches.length > limit)
      feed.append(
        button(t('Mehr laden', 'Show more'), () => {
          limit += 40
          draw()
        }),
      )
  }
  search.oninput =
    filter.onchange =
    kind.onchange =
      () => {
        limit = 40
        draw()
      }
  draw()
}
$('ledger').onclick = ledgerPanel
