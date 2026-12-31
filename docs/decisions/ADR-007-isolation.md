# ADR-007 · Isolated Local Execution Attempt

**Pre-Attempt Operational Model** · A trusted local process sets up exactly one program instance per tenant. It provides the caller only with the associated handle. An order passes JSON text, not paths, keys, URLs, or JavaScript functions. Instead of a network service, we test the execution boundary within the process. Each call receives a fresh QuickJS instance in WebAssembly within its own Node worker. The normal package, editor, and CLI remain independent of this.

**Threats and Limits**

- External programs and inputs may be invalid, consume significant CPU time, or generate large amounts of data. Size limits before transfer, an external time limit, worker termination, and limits for interpreter heap, batch, and Node heap act in addition to Kern limits. They are not upper bounds for the entire operating system memory consumption.
- The guest receives no host functions for network, processes, environment variables, or files. Kern receives only the copied mock set up during initialization. Program data arrives as a string in the interpreter. A separate internal helper for experiments may also execute JavaScript in the guest. It is not part of the tenant interface.
- A tenant cannot pass either the state key or a foreign handle as JSON. A handle allows only one running order. The host takes over the next state only after successful return and worker end. Termination discards temporary storage. No working files are created.
- Host, Node, WebAssembly runtime, QuickJS, and their supply chain belong to the trust base. For public operation, independent review, operating system isolation, identity verification, and global load limiting are missing. No real secrets or services exist in this attempt.

## Traceability

Run `npm ci --prefix tools/isolation --ignore-scripts` in the project folder and `node tools/isolation/verify.mjs`. Only the installation needs the package reference. [Review](../../tools/isolation/verify.mjs) and [Service](../../tools/isolation/service.mjs) run offline afterwards.

## Lifecycle and Load Limits

`createPool()` in [service.mjs](../../tools/isolation/service.mjs) creates the operational boundary for a trusted host. By default, 16 open tenants and two parallel orders apply per pool. One order may run per tenant. There is no queue. Further requests receive `CAPACITY` or `BUSY`. All pools in the same module together can start at most 16 workers. Per tenant, 10,000 started orders are allowed. Failed attempts also consume quota. `QUOTA` requires a new conscious allocation.

```js
import {createPool} from './tools/isolation/service.mjs';
import {readFileSync} from 'node:fs';
const read = suffix => readFileSync('examples/monitor.' + suffix + '.json', 'utf8');
const pool = createPool({maxTenants: 4, concurrency: 2, timeoutMs: 2000, maxRuns: 100});
try {
  const tenant = pool.createTenant(read('kern'), read('mock'));
  console.log((await tenant.run(read('input'))).out);
  await tenant.close();
} finally {
  await pool.close();
}
```

An `AbortSignal` can abort via `run(input, {signal})`. `close()` blocks new orders immediately, discards the pending state, and waits for workers. Repeated closing is allowed. `stats()` provides an immutable snapshot of the number of open tenants, active, successful, failed, and rejected orders, and the summed runtime in milliseconds. Inputs, results, and tenant identifiers are missing from it.

Programs, mocks, and inputs are limited to 300,000, 64,000, and 64,000 UTF-16 code units respectively. For the result, 256,000, and for the state, 128,000 units apply. The outer deadline includes worker start and end. After timeout, no state is taken over. Per worker, 16 MiB QuickJS heap and 512 KiB interpreter batch are provided. The pool stores no persistent data. A restart begins at the initial state.

## Single-session container

The isolation [Dockerfile](../../tools/isolation/Dockerfile) pins the Node 26 Bookworm slim image by digest. [Dependency review](https://github.com/fabus961/kern/pull/1) included a local arm64 build with Node 26.15.1, the OCI transport tests, the synthetic study checks and the core suite. The container runs independently of the minimum Node version supported by the npm library. Repeat the checks below before changing the digest.

The [Adapter](../../tools/isolation/runner.mjs) reads UTF-8 lines from stdin. A trusted host starts a separate process per tenant and keeps its input channel private. No ports, no external services, no credentials. The following commands build the [Image](../../tools/isolation/Dockerfile) and verify operational parameters in [Integration tests](../../tools/isolation/transport.mjs).

```sh
docker build --file tools/isolation/Dockerfile --tag kern-isolation:check .
node tools/isolation/transport.mjs --docker
docker run --rm -i --network=none --read-only --cap-drop=ALL --security-opt=no-new-privileges --memory=256m --memory-swap=256m --pids-limit=64 --cpus=1 --user=10001:10001 kern-isolation:check
```

Send as the first line a JSON object with `source` as Kern source text and optional `mock` as JSON text. `ready` confirms handle setup. Kern verification occurs on the first execution. Each subsequent line contains exclusively `input` as JSON text. `result` includes output and optionally the following state. At `error`, the previous state is retained. Errors contain no source text. The first line is limited to one million bytes; thereafter, 256,000 bytes apply. Missing line endings, invalid UTF-8 data, and lines exceeding the limit terminate the session with `FRAME` and status 1. EOF closes the instance. SIGTERM aborts pending work.

### Session Operational Limits

The Runner terminates orphaned processes itself. Standard and upper limits align. The trusted host can reduce these values via environment variables as positive decimals. Invalid settings result in `CONFIG` and status 1 before the first request.

| Variable | Max Value | Effect |
| --- | ---: | --- |
| `KERN_IDLE_MS` | 60000 | Timeout from start and after the last completed response. Partial lines do not extend them. |
| `KERN_SESSION_MS` | 900000 | Total duration including pending orders and blocked output |
| `KERN_MAX_FRAMES` | 10001 | All lines including setup and invalid requests. The first additional line receives `QUOTA`. |

Status 2 signals an expired timeout or exhausted line quota. On timeout, no guaranteed final response exists. The host discards the handle. It must not derive a confirmed state from a missing response. Count sessions, durations, aborts, and exit codes separately from content. Log no programs, inputs, or outputs.

The base image is fixed by digest. On updates, verify the digest and lock file, then retest the image. The [CI](../../.github/workflows/verify.yml) runs the same orders directly and in the container. Installation requires network access. For operation, the invoking host additionally limits the total count and resources of all containers combined. A public multi-user service would further require identity, authorization, monitoring, and an independent security review.

## Private batches in a container

The [batch host](../../tools/isolation/batch.mjs) is intended for a trusted local process with Docker. The operator builds and tests the image. Start from the project directory after the build above and set the local image ID with `export KERN_IMAGE=$(docker image inspect --format '{{.Id}}' kern-isolation:check)`. The ID selects the image. It does not claim independent verification of its origin.

```js
import {createContainerHost} from './tools/isolation/batch.mjs';
import {readFileSync} from 'node:fs';
const read = k => readFileSync('examples/monitor.' + k + '.json', 'utf8');
const host = createContainerHost(process.env.KERN_IMAGE, {capacity:2});
try {
  const grant = host.grant();
  const results = await grant.run(read('kern'), [read('input'), read('input')], {mock:read('mock')});
  console.log(results.map(result => result.state.runs));
  await grant.revoke();
} finally {
  await host.close();
}
```

The output is `[1, 2]`. The host passes exactly the associated handle after its own permission check. The program receives neither handle nor Docker access. Each permission applies to a batch, optionally for 1 to 100 batches. Failed attempts after start count towards the limit. At most one batch runs per permission. `revoke()` blocks new starts and aborts pending work. `close()` revokes all permissions. The next batch begins with a fresh container.

- A Host manages up to 64 permissions. By default, two batches run simultaneously, with at most eight loaded across all instances of the same module. There is no queue. Additional processes and machines require their own parent resource limits.
- A batch contains 1 to 32 inputs. For the entire request, 2,000,000 bytes apply; for all responses combined, 4,000,000 bytes. Session limits apply additionally. After an error, no partial result is output. A missing Docker service breaks the call. `createTestHost` starts only the explicitly chosen local test environment.
- The session has a total time of 30 seconds and 10 seconds idle time. The Host waits, including Docker start, up to 45 seconds before the abort signal. After another three seconds, it terminates the local Docker client if necessary. The operator controls orphaned containers separately. An aborted client does not occupy a successful container teardown.
- `stats()` reports count and duration without content. CI creates the artifact `private-runner` after tests, including commit, local image ID, start options, test scopes, and counters. Entries are accessible for seven days.

## Handover to Independent Review

Verify the build at the specified commit, start parameters, and actual process teardown on the target system. Compare host process limits with operator quotas. Document who grants and revokes permissions, how identity is verified, what data remains in logs, and how the operator ends an incident. Keep reviewer, date, scope, open findings, and approval decision separate from the automated test run. For a public service, this external assessment and operational identity management are missing. The website continues to execute only local examples in the browser.
