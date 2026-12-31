// Shared by the Node adapter and the offline editor. No I/O, network or key storage.
export function ledgerEngine(Kern) {
  const json = JSON.stringify,
    empty = '0'.repeat(64),
    limit = 8 * 1024 * 1024,
    width = 64
  const kinds = [
    'init',
    'edit',
    'preview',
    'patch',
    'rejected',
    'test',
    'restore',
    'snapshot',
    'run',
    'approve',
    'deploy',
    'archive',
  ]
  const actors = ['human', 'agent', 'system']
  function require(ok, code = 'INTEGRITY') {
    if (!ok) throw Object.assign(Error('Ledger ' + code), { code: 'LEDGER_' + code })
  }
  function exact(o, keys) {
    const names = keys.split(' ')
    require(
      o &&
        typeof o === 'object' &&
        !Array.isArray(o) &&
        Object.keys(o).length === names.length &&
        names.every((name) => Object.hasOwn(o, name)),
    )
  }
  const bytes = (s) => new TextEncoder().encode(s)
  function encode(a) {
    let s = ''
    for (let i = 0; i < a.length; i += 16384) s += String.fromCharCode(...a.subarray(i, i + 16384))
    return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  }
  function decode(s) {
    require(typeof s === 'string' && /^[A-Za-z0-9_-]+$/.test(s))
    const binary = atob(s.replaceAll('-', '+').replaceAll('_', '/'))
    const a = Uint8Array.from(binary, (c) => c.charCodeAt(0))
    require(encode(a) === s)
    return a
  }
  const random = (n) => crypto.getRandomValues(new Uint8Array(n))
  const generateKey = () => encode(random(32))
  async function key(secret) {
    require(typeof secret === 'string' && secret.length === 43, 'KEY')
    const material = decode(secret)
    require(material.length === 32, 'KEY')
    return crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt', 'decrypt'])
  }
  async function hash(s) {
    const value = await crypto.subtle.digest('SHA-256', bytes(s))
    return Array.from(new Uint8Array(value), (x) => x.toString(16).padStart(2, '0')).join('')
  }
  async function zip(data, expand, remaining = limit) {
    const stream = expand ? new DecompressionStream('gzip') : new CompressionStream('gzip')
    const reader = new Blob([data]).stream().pipeThrough(stream).getReader()
    const chunks = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.length
      if (size > Math.min(limit, remaining)) {
        await reader.cancel()
        require(false, 'SIZE')
      }
      chunks.push(value)
    }
    const result = new Uint8Array(size)
    let at = 0
    for (const chunk of chunks) {
      result.set(chunk, at)
      at += chunk.length
    }
    return result
  }
  async function seal(k, context, record) {
    const iv = random(12),
      raw = bytes(json(record))
    require(raw.length <= limit, 'SIZE')
    const payload = await zip(raw, false)
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: bytes(context) },
      k,
      payload,
    )
    return encode(iv) + '.' + encode(new Uint8Array(cipher))
  }
  async function unseal(k, context, s, quota) {
    try {
      require(typeof s === 'string' && s.length < 2 * limit)
      const parts = s.split('.')
      require(parts.length === 2 && parts[0].length === 16)
      const payload = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: decode(parts[0]), additionalData: bytes(context) },
        k,
        decode(parts[1]),
      )
      const raw = await zip(payload, true, quota.left)
      quota.left -= raw.length
      const text = new TextDecoder('utf-8', { fatal: true }).decode(raw)
      const obj = JSON.parse(text)
      require(json(obj) === text)
      return obj
    } catch {
      require(false)
    }
  }
  const validHash = (h) => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h)
  const context = (part, seq, parent) => json(['KernLedger', 1, part.id, part.first, seq, parent])
  function fresh(prev) {
    const parent = prev?.part.tip ?? empty
    const first = (prev?.last ?? 0) + 1
    return {
      part: {
        version: 1,
        id: prev?.part.id ?? encode(random(16)),
        first,
        parent,
        rows: [],
        tip: parent,
      },
      last: first - 1,
      source: prev?.source,
      revision: prev?.revision,
      events: [],
    }
  }
  function delta(before, after) {
    let start = 0,
      end = 0,
      n = Math.min(before.length, after.length)
    while (start < n && before[start] === after[start]) start++
    while (end < n - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++
    return [start, end, after.slice(start, after.length - end)]
  }
  function expand(source, data) {
    if (typeof data === 'string') return data
    if (data === undefined && source !== undefined) return source
    require(source !== undefined && Array.isArray(data) && data.length === 3)
    const [start, end, middle] = data
    require(
      Number.isSafeInteger(start) &&
        Number.isSafeInteger(end) &&
        start >= 0 &&
        end >= 0 &&
        start + end <= source.length &&
        typeof middle === 'string',
    )
    return source.slice(0, start) + middle + source.slice(source.length - end)
  }
  function normalize(p) {
    const source = json(p)
    require(typeof source === 'string' && source.length <= 1000000, 'SIZE')
    const clean = Kern.parse(source)
    Kern.check(clean)
    return clean
  }
  function diff(a, b) {
    const changes = []
    function walk(path, left, right) {
      if (json(left) === json(right)) return
      if ([left, right].every((x) => x && typeof x === 'object' && !Array.isArray(x))) {
        for (const name of new Set([...Object.keys(left), ...Object.keys(right)]))
          walk(
            path + '/' + name.replaceAll('~', '~0').replaceAll('/', '~1'),
            Object.hasOwn(left, name) ? left[name] : undefined,
            Object.hasOwn(right, name) ? right[name] : undefined,
          )
      } else changes.push({ path, from: left, to: right })
    }
    walk('', a, b)
    return changes
  }
  function changed(a, b) {
    return diff(a, b)
      .map((c) => c.path)
      .filter(Boolean)
  }
  const count = ({ passed, failed }) => ({ passed, failed })
  const fields = [
    'seq',
    'kind',
    'action',
    'actor',
    'ref',
    'time',
    'revision',
    'nodes',
    'tests',
    'impact',
    'restored',
    'proposal',
    'error',
    'result',
    'steps',
    'storage',
    'replayable',
  ]
  function summary(event) {
    return Object.fromEntries(
      fields.filter((key) => event[key] !== undefined).map((key) => [key, event[key]]),
    )
  }
  const privateFields = ['data', 'capture']
  const identifier = (name) => typeof name === 'string' && /^[a-zA-Z]\w{0,63}$/.test(name)
  const label = (ref) => typeof ref === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(ref)
  const natural = (n) => Number.isSafeInteger(n) && n >= 0
  function counts(tests) {
    exact(tests, 'failed passed')
    require(natural(tests.passed) && natural(tests.failed) && tests.passed + tests.failed <= 128)
  }
  function validate(e, seq) {
    require(
      Number.isSafeInteger(seq) &&
        seq < Number.MAX_SAFE_INTEGER &&
        e &&
        Object.keys(e).every((field) => fields.includes(field) || privateFields.includes(field)) &&
        e.seq === seq &&
        kinds.includes(e.kind) &&
        actors.includes(e.actor) &&
        typeof e.time === 'string' &&
        Number.isFinite(Date.parse(e.time)) &&
        new Date(e.time).toISOString() === e.time &&
        validHash(e.revision) &&
        Array.isArray(e.nodes) &&
        e.nodes.length <= 20000 &&
        e.nodes.every((n) => typeof n === 'string' && n.length <= 512),
    )
    require(e.ref === undefined || label(e.ref))
    require(
      kinds.includes(e.action) &&
        e.action !== 'rejected' &&
        (e.kind === e.action || e.kind === 'rejected'),
    )
    require(e.storage === (typeof e.data === 'string' ? 'snapshot' : e.data ? 'delta' : 'reference'))
    counts(e.tests)
    const rejected = e.kind === 'rejected'
    const patch = e.action === 'patch' || e.action === 'preview'
    require(
      rejected
        ? typeof e.error === 'string' && /^[A-Z][A-Z_0-9]{0,63}$/.test(e.error)
        : e.error === undefined,
    )
    require(patch ? validHash(e.proposal) : e.proposal === undefined && e.impact === undefined)
    if (e.impact !== undefined) {
      exact(e.impact, 'functions next outputs tests warning')
      counts(e.impact.tests)
      require(e.tests.passed === e.impact.tests.passed && e.tests.failed === e.impact.tests.failed)
      require(e.impact.warning === (e.tests.passed + e.tests.failed === 0 ? 'NO_TESTS' : null))
      for (const field of ['outputs', 'next', 'functions']) {
        const values = e.impact[field]
        require(Array.isArray(values) && values.length <= 2048 && values.every(identifier))
      }
    }
    if (e.kind === 'run') require(validHash(e.result) && natural(e.steps))
    else require(e.result === undefined && e.steps === undefined)
    require(e.replayable === (e.capture !== undefined))
    if (e.replayable) {
      require(
        e.kind === 'run' &&
          e.capture &&
          Object.hasOwn(e.capture, 'input') &&
          Object.keys(e.capture).every((field) => ['input', 'mock', 'state'].includes(field)),
      )
      Kern.parse(json(e.capture))
    }
    if (e.action === 'restore') require(natural(e.restored) && e.restored > 0 && e.restored < seq)
    else require(e.restored === undefined)
    if (e.action === 'approve' || e.action === 'deploy') require(label(e.ref))
    if (!rejected && ['edit', 'patch', 'restore', 'approve', 'deploy', 'preview'].includes(e.kind))
      require(e.tests.failed === 0)
    if (['snapshot', 'archive', 'init', 'restore'].includes(e.action)) require(e.storage === 'snapshot')
  }

  // Validate continuity across segment boundaries in both full-range readers.
  function extend(events, tail) {
    const start = events[0]?.seq ?? tail.events[0].seq
    for (const entry of tail.events) {
      const last = events.at(-1)
      if (!last) require(entry.kind === (start === 1 ? 'init' : 'archive'))
      else {
        require(entry.seq === last.seq + 1 && entry.action !== 'archive' && entry.action !== 'init')
        if (!['edit', 'patch', 'restore'].includes(entry.kind)) require(entry.revision === last.revision)
      }
      if (entry.action === 'restore') {
        const target = events[entry.restored - start]
        require(target && (entry.kind === 'rejected' || entry.revision === target.revision))
      }
      events.push(entry)
    }
  }
  function header(part) {
    exact(part, 'first id parent rows tip version')
    require(
      part.version === 1 &&
        typeof part.id === 'string' &&
        /^[\w-]{22}$/.test(part.id) &&
        Number.isSafeInteger(part.first) &&
        part.first > 0 &&
        validHash(part.parent) &&
        validHash(part.tip) &&
        (part.first === 1) === (part.parent === empty) &&
        Array.isArray(part.rows) &&
        part.rows.length >= 1 &&
        part.rows.length <= width,
    )
  }
  async function read(k, part, until, quota = { left: 128 * 1024 * 1024 }) {
    header(part)
    const events = []
    let parent = part.parent,
      source,
      revision,
      selected
    for (const row of part.rows) {
      const seq = part.first + events.length,
        ctx = context(part, seq, parent)
      const e = await unseal(k, ctx, row, quota)
      validate(e, seq)
      require((seq === 1) === (e.kind === 'init'))
      require(events.length || e.storage === 'snapshot')
      if (events.length && !['edit', 'patch', 'restore'].includes(e.kind))
        require(revision === e.revision)
      const next = expand(source, e.data)
      if (next !== source) {
        require(typeof next === 'string' && next.length <= 1000000)
        const program = Kern.parse(next)
        require(json(program) === next)
        Kern.check(program)
        revision = await hash(next)
      }
      require(e.revision === revision)
      source = next
      parent = await hash(ctx + '\n' + row)
      const item = { ...summary(e), hash: parent }
      events.push(item)
      if (until === seq) selected = { event: item, source, capture: e.capture }
    }
    require(parent === part.tip)
    return { part, events, source, revision, last: part.first + events.length - 1, selected }
  }
  // Compute an action from the last verified revision. Callers cannot inject a report.
  async function append(k, view, request) {
    const { kind, actor = 'human', ref } = request,
      seq = view.last + 1
    require(Number.isSafeInteger(seq) &&
      seq < Number.MAX_SAFE_INTEGER &&
      kinds.includes(kind) &&
      kind !== 'rejected' &&
      actors.includes(actor) &&
      (seq === 1) === (kind === 'init') &&
      view.part.rows.length < width, 'ACTION')
    require(ref === undefined ||
      (typeof ref === 'string' && /^[a-zA-Z0-9._-]{1,64}$/.test(ref)), 'REFERENCE')
    const current = view.source === undefined ? null : Kern.parse(view.source)
    let program = current,
      report,
      nodes = [],
      impact,
      record = {},
      value
    if (['edit', 'init', 'restore'].includes(kind)) {
      program = normalize(request.program)
      if (current) nodes = changed(current, program)
      if (kind === 'restore') record.restored = request.target
    }
    if (['patch', 'preview'].includes(kind)) {
      const edits = Kern.parse(json(request.changes))
      require(Array.isArray(edits) && edits.length <= 2048, 'CHANGES')
      nodes = edits.flatMap((c) =>
        typeof c?.id === 'string' &&
        /^[a-zA-Z]\w{0,63}$/.test(c.id) &&
        (c.fn === undefined || (typeof c.fn === 'string' && /^[a-zA-Z]\w{0,63}$/.test(c.fn)))
          ? [(c.fn ? '/fn/' + c.fn : '') + '/let/' + c.id]
          : [],
      )
      record.proposal = await hash(json(edits))
      try {
        impact = Kern.previewPatch(current, edits)
        report = impact.tests
        if (!report.failed && kind === 'patch') program = normalize(Kern.patch(current, edits))
        if (report.failed) record.error = 'TEST'
      } catch (error) {
        if (!error.code) throw error
        record.error = error.code
        report = { passed: 0, failed: 0 }
      }
    }
    report ??= count(Kern.test(program))
    if (['edit', 'restore', 'approve', 'deploy'].includes(kind) && report.failed) {
      record.error = 'TEST'
      program = current
    }
    if (kind === 'run') {
      const fixture = Kern.parse(
        json({
          input: request.input === undefined ? {} : request.input,
          state: request.state,
          mock: request.mock,
        }),
      )
      const { input, ...opts } = fixture
      try {
        value = Kern.run(program, input, opts)
        record.result = await hash(json(value))
        record.steps = value.steps
        if (request.capture === true) record.capture = fixture
      } catch (error) {
        if (!error.code) throw error
        record.error = error.code
      }
    }
    const source = json(program),
      revision = await hash(source)
    const snapshot =
      !view.part.rows.length || kind === 'snapshot' || kind === 'restore' || kind === 'archive'
    let data
    if (snapshot) data = source
    else if (source !== view.source) {
      data = delta(view.source, source)
      if (json(data).length >= json(source).length) data = source
    }
    const event = {
      seq,
      kind: record.error ? 'rejected' : kind,
      action: kind,
      actor,
      ref,
      time: new Date().toISOString(),
      revision,
      nodes,
      tests: count(report),
      impact,
      ...record,
      storage: typeof data === 'string' ? 'snapshot' : data ? 'delta' : 'reference',
      replayable: !!record.capture,
      data,
    }
    validate(event, seq)
    const ctx = context(view.part, seq, view.part.tip)
    const size = bytes(json(event)).length
    const row = await seal(k, ctx, event),
      tip = await hash(ctx + '\n' + row)
    const part = { ...view.part, rows: [...view.part.rows, row], tip }
    const item = JSON.parse(json({ ...summary(event), hash: tip }))
    return {
      part,
      size,
      last: seq,
      revision,
      source,
      events: [...view.events, item],
      event: item,
      value,
    }
  }
  const select = (events, { node, actor, kind, ref, after = 0, limit = 50 } = {}) => {
    require((node === undefined ||
      (typeof node === 'string' && node.length > 0 && node.length <= 512)) &&
      (ref === undefined || label(ref)) &&
      Number.isSafeInteger(limit) &&
      limit > 0 &&
      limit <= 500 &&
      Number.isSafeInteger(after) &&
      after >= 0 &&
      (actor === undefined || actors.includes(actor)) &&
      (kind === undefined || kinds.includes(kind)), 'QUERY')
    const results = []
    let remaining = 2 * 1024 * 1024 - 2
    for (const e of events) {
      if (
        e.seq <= after ||
        (ref && e.ref !== ref) ||
        (actor && e.actor !== actor) ||
        (kind && e.kind !== kind) ||
        (node && !e.nodes.some((n) => n === node || n.endsWith('/' + node)))
      )
        continue
      const length = bytes(json(e)).length + (results.length ? 1 : 0)
      if (length > remaining) {
        require(results.length > 0, 'SIZE')
        break
      }
      remaining -= length
      results.push(e)
      if (results.length === limit) break
    }
    return results
  }
  return {
    header,
    extend,
    context,
    generateKey,
    key,
    fresh,
    hash,
    read,
    append,
    diff,
    select,
    require,
    width,
  }
}
