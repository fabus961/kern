# Integrations

[All Roles](../README.md) · [Node-Host](../../../src/host.mjs) · [Example Configuration](../../../examples/monitor.services.json)

You connect typed programs with HTTP services and local state. Verify separately what value the program requires and what data the host is allowed to send. The [CLI](../../../cli.mjs) uses `--mock` for a complete simulated response. With `--services`, it binds exposed targets.

## Assignment after 1.2.0

**[R-07, R-11](../../../ROADMAP.md#work-plan-after-120) · Equivalent host behavior and rollback**

Check the initial rule, change, and rollback procedure using `node tools/study/compare.mjs --trace`. Separate technical load time from personnel setup effort. Wire the comparison solutions with identical artificial inputs, local responses, and initial states. Log access sequence and final state. Simulate an abort and restore the initial copy.

**Handoff** · Give QA the discrepancies and Product the measured setup time. Compare timings only after verifying equivalent access and successful rollback. Use local mocks. Do not connect real services or write to external systems.

[Study checklists](../../decisions/research-plan.md) · [Responsibilities and handoffs](../README.md#responsibilities-and-handoffs)

## Connecting a Measurement Service

1. Compare `api.samples.path` in the [Monitor](../../../examples/monitor.kern.json) with the [Response](../../../examples/monitor.mock.json). The path `["data","values"]` must deliver a list of numbers.
2. Check target, method, time limit, and exposed `fields`. The included HTTP adapter sends no program inputs without a field list. Custom service functions receive a copy of all inputs.
3. Verify behavior on abort and HTTP errors. An executed POST may already have external consequences, even if the local state remains unchanged.

```sh
npm run demo
node --test test/host.test.mjs test/integration.test.mjs
```

The demo ends after two runs with an alarm. The integration test additionally verifies that an HTTP 404 leaves the existing state file byte-for-byte unchanged.

Document new configuration fields, exposures, and errors in the [User Guide](../../users/README.md). Agree on new access types with [Security](../security/README.md) and hand over local test data to [QA](../qa/README.md).

## TypeScript Client

Two workflows share the narrow [Interface](../../../src/client.d.ts). While typing, an editor shows signatures from `catalog().ops` and marks errors from `checkText` with `location.offset` in UTF-16. A local preview runs the same text over `evaluate` with inputs and optional state or mock. Consequently, the preview needs no access rights to services. All three calls are synchronous. Use a worker for large documents.

After `npm install kern-graph`, `kern-graph/client` also contains TypeScript declarations. You can [client.js](../../../src/client.js) and its neighbor files import relatively.

```ts
import {checkText,evaluate} from 'kern-graph/client';
const source = '{"kern":1,"in":{"x":"num"},"let":{"y":["round","$x"]},"out":{"answer":"$y"}}';
const doc = checkText(source);
if (!doc.ok) console.error(doc.error.path, doc.error.location?.offset);
else {
  const result = evaluate(source, {x: 2.4});
  console.log(result.ok ? result.value.out : result.error.code);
}
```

Open the content of the [Error Document](../../../test/fixtures/diagnostic.json) under **Program** and press **Run**. `node cli.mjs check test/fixtures/diagnostic.json` and `checkText` also report `TYPE` at `/let/x/1`, line 2, column 21. The CLI ends with code 1 in this case.

CI checks the interface with the pinned TypeScript compiler on Node 24. For local verification, install the compiler in a separate test directory.

```sh
npm ci --prefix tools/typecheck --ignore-scripts
tools/typecheck/node_modules/.bin/tsc --strict --module nodenext --target es2022 --noEmit tools/client-check.ts
```

The [Type Check](../../../tools/client-check.ts) also contains intentionally disallowed inputs.

## Current responsibilities

**R-07, R-11** · Constrain host access, storage and public API contracts. Give QA equivalent outputs and accesses. Give Product setup and recovery costs.
