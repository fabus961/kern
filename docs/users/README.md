# Getting started with Kern 1

[Documentation](../README.md) · [Editor](editor.md) · [CLI](cli.md) · [Language](language.md) · [Services and State](services.md) · [Ledger](ledger.md) · [Vault](vault.md) · [Debugging](troubleshooting.md)

With Kern, you can write a rule as JSON, test it with examples, and execute it as a program. Each calculation has a name. This allows you to specifically investigate what an output depends on and address exactly that point when there is a change.

## First Run in the Browser

1. Open the [Editor in the Browser](https://kern-artificial.dev/editor.html?lang=en&example=upload) or download [Kern.html](../../Kern.html) and open the file locally. The examples and the runtime are embedded. You do not need an account or a server.
2. Select **Upload planner**. At `127` MB you receive `mode = "chunked"` and `partCount = 13`.
3. Click on `sizeMB` in the **Graph**, replace the value with `50`, and select **Apply**. The output switches to `"direct"` and one part.
4. Now use `51`. You see six parts. Under **Trace** you can check how the rule rounds the number `5.1` to `6`.

Try also `50.25`. Just a quarter MB over the threshold leads to six parts. The planner simulates an example rule. Positive sizes up to and including 50 MB pass directly, larger files are split into blocks of 10 MB. No files are transferred.

## Follow a value through the graph

The [restocking example](https://kern-artificial.dev/editor.html?lang=en&example=stock) takes four nonnegative whole numbers. The shop counts confirmed deliveries toward the target and deducts reservations, including backorders. With 34 units on hand, nine reserved and twelve incoming, `netStock` is 37. The supplier sells cartons of twelve. Try an on-hand count of 57, then 56. Falling one unit short requires one carton. The example uses whole units and assumes every incoming delivery arrives on time.

In the [support example](https://kern-artificial.dev/editor.html?lang=en&example=support), `affected` and `minutes` have type `num`. The `workaround` flag has type `bool`. With ten or more customers blocked and no workaround, `pageOnCall` becomes true. In that case the trace skips `normalRoute`. Otherwise the ticket goes to the team lead after 30 minutes or to support before that. The selected `queue` is text (`str`). Try replacing the flag with the string `"false"` in the input editor. Kern rejects it because the program expects a boolean.

These are illustrative rules. Neither example places an order or contacts anyone. The programs, inputs and embedded tests are in [the editor lessons](../../web/lessons.json).

## First Run in the Terminal

With `npm install kern-graph` you install the [npm package](https://www.npmjs.com/package/kern-graph). Check it with `npx kern --version` and `npx kern ops round | npx kern test -`. The rounding example has three tests.

For the following examples with file paths, switch to the project folder with `cli.mjs` and `package.json`. Node.js from version 20 is sufficient. The tools use the standard library and do not require `npm install`.

```sh
node --version
node cli.mjs test examples/upload.kern.json
node cli.mjs run examples/upload.kern.json examples/upload.input.json
```

The test report contains six passed cases. The call with `run` executes the planner with 127 MB.

```json
{
  "out": {"mode": "chunked", "partCount": 13},
  "steps": 5
}
```

`out` contains the technical result. `steps` counts the executed calculation steps. The planner has eight nodes. For this input, Kern needs only five of them.

## What would you like to try?

| Task | Example | Next Step |
| --- | --- | --- |
| Understand the effect of a switch | [NAS-Sync](../../examples/sync.kern.json) · [Open](https://kern-artificial.dev/editor.html?lang=en&example=sync) | Enable `pcOn` and `browserOpen`. Observe which output changes. The model does not access any NAS. |
| Secure a limit | [Upload planner](../../examples/upload.kern.json) · [Open](https://kern-artificial.dev/editor.html?lang=en&example=upload) | Try out the [patch in the Editor](editor.md) and check the boundary case of 50 MB. |
| Apply a function to multiple values | [Batch processing](../../examples/batch.kern.json) · [Open](https://kern-artificial.dev/editor.html?lang=en&example=batch) | `[15,30,101]` results in `[2,3,11]` blocks and a total of `16`. The block rule applies here for every positive size. |
| Clean measurement values | [Latency Check](../../examples/latency.kern.json) · [Open](https://kern-artificial.dev/editor.html?lang=en&example=latency) | Negative values are filtered out. For an empty remainder list, the mean is 0. |
| Retrieve data and count across multiple runs | [API Monitor](../../examples/monitor.kern.json) · [Open](https://kern-artificial.dev/editor.html?lang=en&example=monitor) | Follow the [guide for Services and State](services.md) or start the demo below. |

```sh
npm run demo
```

The demo compiles the monitor, starts a local HTTP service on a free port, and reads the same three measurement values twice. In the first run, the average of 240 ms exceeds the threshold of 200 ms. In the second run, the threshold is 250 ms. At the end, there are two runs and an alarm in the state. The demo terminates the service and removes the temporary data.

## Write your own program

Start with an input, an expected result, and a boundary case. The [Language Reference](language.md) contains a complete example. If an AI model is to generate the first version, copy [AI.md](../../AI.md) and add your task. Check at least one self-calculated case in addition to the tests provided by the model.

For working with an agent, there is a [separate handbook](../ai/README.md). How the executable program is stored in a `.kbc` file is explained by the [Bytecode Specification](../../BYTECODE.md).

Secure the **session** for continuation with current values and the **patch** as a separate text file in the [Editor](editor.md). Check the [export contents](exports.md) before each transfer.
