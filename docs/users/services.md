# Fetch measurements and retain state

[Manual](README.md) · [CLI](cli.md) · [Language Reference](language.md) · [Debugging](troubleshooting.md)

The [API Monitor](../../examples/monitor.kern.json) processes response times. It calculates the average and alarm status, and counts executions and alarms across multiple runs. The program describes expected data. The invoking host determines where the data originates and where the state is stored.

## Two Runs Without Network

Execute commands in the project folder. Use a free filename for `messung.state.json` for the first attempt. The second command uses direct JSON in Bash or Zsh. Alternatively, you can save `{"thresholdMs":250}` as a UTF-8 file and pass its path.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state messung.state.json
node cli.mjs run examples/monitor.kern.json '{"thresholdMs":250}' --mock examples/monitor.mock.json --state messung.state.json
```

| Run | Threshold | Average | `alert` | `state.runs` | `state.alerts` |
| --- | ---: | ---: | --- | ---: | ---: |
| 1 | 200 ms | 240 ms | `true` | 1 | 1 |
| 2 | 250 ms | 240 ms | `false` | 2 | 1 |

At exactly 240 ms as the threshold, the comparison `gt` does not trigger an alarm. With an empty list, the monitor returns a count and average of 0, counts the run, and leaves the alarm counter unchanged.

### Which file contains which data?

| Source | Role |
| --- | --- |
| [monitor.input.json](../../examples/monitor.input.json) | A threshold in milliseconds chosen by the caller |
| [monitor.mock.json](../../examples/monitor.mock.json) | A complete simulated response per API-ID |
| [monitor.services.json](../../examples/monitor.services.json) | Trusted mapping of API-ID to local HTTP service |
| `messung.state.json` | The state of this program instance stored by the Node host |

## Select a JSON Response

The following snippet from the program declares the API with ID `samples`.

```json
{"api":{"samples":{"type":"num[]","path":["data","values"]}}}
```

The service provides `{"data":{"values":[180,240,300]}}`. For `--mock` and embedded tests, store this **complete response** under the API-ID.

```json
{"samples":{"data":{"values":[180,240,300]}}}
```

Kern follows the path and makes `$samples` available as a list of numbers. In the editor, enter this object in the **Runtime** tab under `mock`. A test case requires a separate response for each declared API. `test` always works with these test data.

| Path | Selected Value from Example Response | Matching Type |
| --- | --- | --- |
| `["data","values"]` | `[180,240,300]` | `num[]` |
| `["data","values",1]` | `240` | `num` |
| `[]` | The complete response object | Unsuitable for this response. An API should instead deliver a scalar or a typed list directly. |

Paths consist of at most 16 keys or indices. A key is text with at most 128 UTF-16 code units. An index is an integer from 0 to 8191. The index `1` addresses the second list element, while the text `"1"` an object key.

## Invoke a Local Service via GET

Start the provided example service in the first terminal. It listens only on `127.0.0.1`. It provides for `GET /samples` the same values as the local mock file.

```sh
node tools/demo-server.mjs
```

Execute the monitor in the second terminal.

```sh
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --services examples/monitor.services.json --state messung.state.json --timeout 8000
```

After the two previous runs, there are now three runs and two alarms in the file. Terminate the server with **Ctrl+C**. If port 4387 is occupied, you can choose another port in Bash or Zsh with `PORT=4388 node tools/demo-server.mjs` and adjust the URL in a separate copy of the service configuration.

## Test POST with Explicit Field Selection

The following Node example starts a second local server briefly on a free port. It checks which input fields the HTTP adapter actually sends. Save the block in the project folder as `post-demo.mjs` and run it with `node post-demo.mjs`.

```js
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createServices } from './src/host.mjs'

const server = createServer(async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify({ method: req.method, body }))
})

server.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const services = createServices({
    echo: {
      url: 'http://127.0.0.1:' + server.address().port + '/echo',
      method: 'POST',
      fields: ['thresholdMs'],
      timeoutMs: 3000
    }
  })
  const response = await services.echo({ thresholdMs: 200, note: 'nur lokal' })
  console.log(response)
} finally {
  server.close()
}
```

The response contains `method = "POST"` and `body = {"thresholdMs":200}`. The field `note` remains local. The code intentionally calls the adapter here. For a Kern program, the service ID must correspond to an entry in `api`, and the selected response value must match the agreed type.

### Host Configuration Fields

| Field | Behavior |
| --- | --- |
| `url` | Required field. Use an absolute HTTPS address. HTTP is allowed for `localhost`, `127.0.0.1`, and `[::1]`. Credentials in the URL and URL fragments are rejected. |
| `method` | `GET` is default. `POST` sends a JSON object as Body. |
| `fields` | List of unique IDs from `in`. Without specification, no input fields are transferred. GET sends text as query values and encodes the remaining values as JSON. |
| `tokenEnv` | Name of an environment variable from which the adapter reads the Bearer token on each call. Enter only the name of the variable here. |
| `timeoutMs` | Time limit for a service including response body. Default 5,000 ms; whole values from 1 to 60,000 ms are allowed. |

The adapter does not follow redirects and does not automatically retry failed requests. It expects a successful HTTP status and valid UTF-8 JSON with at most 1,000,000 received bytes after decompression. An empty response like HTTP 204 contains no JSON and leads to `SERVICE_JSON`.

**Check every service configuration before first use.** All services declared in the program start in parallel before calculation, even if a later branch skips their value. A cancelled call may already be processed on the other side. This is especially important for POST requests with side effects. Use mock data first for unknown programs.

## Managing State Across Runs

`init` is the starting value. `next` can be a scalar or a reference. All state fields read the same previous status. In the [counterexample](https://kern-artificial.dev/editor.html?lang=en&example=counter), `runs` is incremented with each run. The graph outputs can refer to both `$runs` and the calculated subsequent value.

```kern
{
  "kern": 1,
  "in": {},
  "state": {"runs": {"type": "num", "init": 0, "next": "$incremented"}},
  "let": {"incremented": ["add", "$runs", 1]},
  "out": {"previous": "$runs", "current": "$incremented"},
  "tests": [
    {"in": {}, "out": {"previous": 0, "current": 1}, "next": {"runs": 1}},
    {"in": {}, "state": {"runs": 9}, "out": {"previous": 9, "current": 10}, "next": {"runs": 10}}
  ]
}
```

In tests, `state` and `next` are optional complete objects. Each case starts independently. Without `state`, `init` applies. Without `next`, the test only checks the expected result.

The CLI outputs the next state in `state`. With `--state`, the host creates a local file or updates the previous one. After two offline runs, it looks like this.

```json
{"kernState":1,"value":{"runs":2,"alerts":1}}
```

In the editor and JavaScript API, you use only the content of `value` as `state`. The wrapper with `kernState` belongs to the Node-host file.

- Choose your own path per program instance in a familiar local directory. A new filename starts with initial values.
- The host first creates an exclusive `.lock` file. A second execution at the same path receives `STATE_LOCKED`. After successful calculation, the host checks the previous file content and replaces the state file by renaming the prepared file.
- An error during retrieval or calculation prevents further writing. On process termination, the lock file may remain. See [troubleshooting](troubleshooting.md).
- Check the program with `test` before starting it via CLI with saved values. `run` does not automatically execute tests.

## Embedding Asynchrony in Node.js

The following example works without an HTTP server. It uses a self-written service function and stores state under its own path. Save it in the project folder as `monitor-demo.mjs` and call `node monitor-demo.mjs` twice.

```js
import { readFileSync } from 'node:fs'
import { parse, test, compile, load } from './src/kern.mjs'
import { withState } from './src/host.mjs'

const p = parse(readFileSync('examples/monitor.kern.json', 'utf8'))
if (test(p).failed) throw new Error('Tests failed')
const vm = load(compile(p))
const services = {
  async samples(input, { signal }) {
    signal.throwIfAborted()
    return { data: { values: [180, 240, 300] } }
  }
}
const controller = new AbortController()
process.once('SIGINT', () => controller.abort())
const result = await withState('node-monitor.state.json', state =>
  vm.runAsync({ thresholdMs: 200 }, {
    services, state, timeoutMs: 3000, signal: controller.signal
  })
)
console.log(result.out, result.state)
```

Each custom service function receives its own copy of **all inputs** and an `AbortSignal`. The selection via `fields` applies only to the included HTTP adapter. Pass the signal forward during long operations, such as to `fetch`. In case of error, cancellation, or timeout, Kern terminates the wait and signals the other services to abort. Whether they actually stop their work depends on their implementation.

## Service Preview

Running `node cli.mjs plan examples/monitor.kern.json --services examples/monitor.services.json` displays the name `samples`, GET, `http://127.0.0.1:4387`, and an empty field list. The server may be shut down. This also works with Bytecode. In Node, `planServices(check(program), config)` from the host provides the same overview.

The preview checks the configuration, bindings, and field names of all declared APIs, including those in unused branches. It reads no tokens and sends nothing. It only shows the schema, host, and port of the targets. Therefore, verify paths and fixed query parameters within the trusted configuration itself. A successful plan proves neither reachability nor valid credentials.

## Check Instance and State

Without instance identification, the host continues reading and writing `kernState: 1`. For separate workflows, Version 2 binds the file to a self-chosen Kern ID and the names and types of state fields. Rules changed with the same fields cannot be recognized by this check. Choose a new ID if there is different semantic meaning.

Hold other writers back from migration. The following flow works for the file from the first example.

```sh
node cli.mjs state-check examples/monitor.kern.json messung.state.json --instance labor
node cli.mjs state-migrate examples/monitor.kern.json messung.state.json labor.state.json --instance labor
node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state labor.state.json --instance labor
```

The dry run returns only source version, binding, compatibility, and copy status. With `bound: false`, the host cannot determine the origin. Check it before copying. `STATE_SCHEMA` reports incompatible fields or values, `STATE_INSTANCE` a deviating or missing identifier, and `STATE_LEGACY` demands explicit adoption from Version 1. For a changed schema, a semantic conversion is required.

Migration writes exclusively a new file. For the return path, use the original without `--instance`. Subsequent changes to the copy are not adopted. In Node, `inspectState(datei, {shape: check(p), instance, signal}, ziel)` optionally accepts an abort before renaming. Without a target, it is checked. The same options object is the third argument of `withState`. An abort of storage cannot undo external effects.
