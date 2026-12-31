# Work with the offline editor

[Manual](README.md) · [Language Reference](language.md) · [Debugging](troubleshooting.md)

Use the [Website Editor](https://kern-artificial.dev/editor.html?lang=en) or open the downloaded [Kern.html](../../Kern.html) in a modern browser. In both cases, your program runs locally. The downloaded file works fully offline. API responses come from local test data that you can modify yourself. For real HTTP requests, use the [CLI](cli.md).

## From Playground to Editor

Enter 51 MB in the [Playground](https://kern-artificial.dev/#playground) and select **Continue in Editor**. The program starts with your input. In the API Monitor, the simulated responses and initial state belong there. The [Operations Reference](https://kern-artificial.dev/operationen/#gt) also provides its own values. In the patch example, you can check both suggestions in the editor. Acceptance is only possible after verification with another click.

**Reset** or **Escape** returns you to the starting point. As long as the page is open, the same inputs lead to the same draft. New values open a new tab. Changes in the editor remain there. Save them before switching pages.

Only the embedded editor receives your inputs directly in the browser. If you open a [Example Link](https://kern-artificial.dev/editor.html?lang=en&example=upload) in a separate window, it loads the provided values. Links can select an example, an operation, a patch variant, and the language.

## Investigate a Rule

Select **NAS sync** at the top. The example simulates a running task on a NAS with internet access. PC and browser are off. Therefore `canContinue` is true and `canView` is false.

1. Click `pcOn` in the **Graph**, then click `browserOpen`. The switches change the respective input value immediately. Now both outputs are true.
2. Turn off `internet`. Only `canContinue` becomes false. The local view remains reachable in this example.
3. Click the node `canContinue` to find its definition in the program. Under **Trace**, you see the order of executed main nodes, their arguments, and results. Skipped nodes are listed at the end.
4. Open **Tests** and click **Load** for a case. This switches you to the inputs and runtime data of that case.

With normal input, a click toggles a boolean value or opens a field for a JSON value. Enter a number as `51`, a text as `"Berlin"`, and a list as `[2,4,8]`. A click on a state or API source opens **Runtime**. If there are more than 150 inputs, sources, and main nodes combined, opening **Search the list** displays the text view. Search by ID or operation across all pages. Each page contains at most 50 elements. **Slice** refers to the selected output of the whole program.

## Execute a Draft

| Area | What you edit there |
| --- | --- |
| **Program** | The complete source text with types, nodes, outputs, and tests |
| **Inputs** | Only the object with current values of fields declared in `in` |
| **Runtime** | An object with optional `state` and `mock` for the current run |
| **Patch** | A list of targeted changes to existing nodes |

**New program** starts with a doubling of `x` and a test case. Replace the entire source text if needed. Under **Inputs → Load test data**, the editor takes over the first test case including its runtime data. For programs without tests, you enter the values yourself.

In case of program errors, the editor displays the [line and column](troubleshooting.md#source-positions) if possible. While typing, the result of the last run remains visible. Press **Run**; on Windows and Linux use **Ctrl+Enter** or on Mac **⌘+Enter**. Embedded tests are also evaluated during this process. The copy icon in the text area copies the active tab. The icon next to **Outputs** copies only the result fields.

## Preview and Saved State

Select **API monitor**. The example response contains `[180,240,300]`, and the input `thresholdMs` is set to `200`. The status line in the outputs indicates whether the next state was only calculated or already adopted.

| Action | Display | State under **Runtime** |
| --- | --- | --- |
| Select Example | Preview for Run 1 with Alarm | `runs = 0`, `alerts = 0` |
| **Run** | Adopted | `runs = 1`, `alerts = 1` |
| Change `thresholdMs` to `250` in the Graph | Preview for Run 2 without Alarm | `runs = 1`, `alerts = 1` |
| **Run** | Adopted | `runs = 2`, `alerts = 1` |
| **Runtime → Reset state** | Preview from the beginning | `runs = 0`, `alerts = 0` |

**Run** adopts the following state only after successful calculation and without failed tests. A program without tests can also adopt a state. **Reset state** loads the declared initial values and, if present, the simulated response of the first test. Current inputs remain unchanged. To reset even the inputs, select **Inputs → Load test data**.

With this complete content for **Runtime**, you can simulate the case without measurement values starting from the second run.

```json
{
  "state": {"runs": 1, "alerts": 1},
  "mock": {"samples": {"data": {"values": []}}}
}
```

After **Run**, you see `sampleCount = 0`, `averageMs = 0` and `alert = false`. The state now counts two runs and one alarm.

## Change Individual Nodes with an AI

1. Select **Upload planner** and click **Slice** in the outputs. Choose `mode`. The dialog shows the necessary nodes, inputs, and tests for this purpose.
2. Via **Copy AI prompt**, you receive a task description with the excerpt. Supplement your specific change in a language model of your choice. The editor does not contain a language model. **Copy JSON** and **Save** deliver only the excerpt.
3. Check the returned change list and insert it under **Patch** of the complete program. The pre-loaded example patch reverses the comparison while keeping the rule intact.
4. Click **Review patch**. Compare the listed outputs, functions, and following states of the complete program. If tests are missing, the editor warns. Confirm with **Apply patch**. If the old values match `was` and pass the checks, the new version appears under **Program**. In case of an error, the original remains.

By default, the preview includes the full mock responses of required test APIs. Select **Omit tests and their raw responses** to remove them from copy, AI prompt, and download of the subprogram. The original retains the tests. Check [all export paths](exports.md) before proceeding.

Subsequently, deliberately test an error in the freshly loaded Upload planner. This patch would also split exactly 50 MB.

```json
[{"id":"chunked","was":["gt","$sizeMB",50],"set":["ge","$sizeMB",50]}]
```

The third test prevents adoption. If you previously applied the example patch, the starting node is already incorrect. Then the check `STALE` takes precedence first.

Also try the [Patch with shifted boundary](https://kern-artificial.dev/editor.html?lang=en&example=upload&patch=shift). It sets the boundary to 50.5 MB. At 50 and 51 MB, the difference would be invisible. The fourth test checks 50.25 MB and expects six parts. The change would leave the file in one part and is rejected. With multiple open drafts, check the expression under `set` in the active tab before adoption. The [independent boundary table](../../test/upload.test.mjs) remains separate from the program.

To start from scratch, open the language reference and select **Copy AI instructions**. The German view uses [AI.md](../../AI.md). The English view includes an example and operation signatures. Add your task, paste the proposed JSON under **Program** and review the expected results before running it.

## Language and Reference

Switch between operation and diagnostic hints using **EN** and **DE** without closing open programs. IDs, text within the program, and results remain unchanged. The [English View](https://kern-artificial.dev/editor.html?lang=en) uses the same local runtime. The language switch is also available in the offline file.

Under **Reference & AI**, you can filter all 30 operations by name or type. For example, search for `fold` and open the example in a separate tab. Check inputs, modify the list, and select **Run**. Under **Trace**, you find the calculated nodes. The language model instructions are collapsible. Only you decide whether to copy something and pass it on.

Under **Examples from the guides**, you can find six additional programs. The [Upload Lesson](https://kern-artificial.dev/en/learn/) starts with 51 MB and four nodes. The complete [Upload planner](https://kern-artificial.dev/editor.html?lang=en&example=upload) additionally checks the validity of the file size and provides the transfer mode. The other examples deal with block sizes, time budgets, state, and the example rule from the AI instructions.

## Programs in Workspace

Open a new program with **+**. Then select an example or a file in the header. The selection replaces only the active program. Up to twelve tabs remain open side by side. Close a tab with **×**. An orange dot marks changes since opening or export. The frame icon switches to full-screen mode if the browser supports it.

**Undo** (Ctrl or ⌘ and Z) and **Redo** (with Shift) work per tab. Even changed inputs, patches, and state transitions can be undone. A preview calculates the current status without another state transition. The history summarizes fast typing and keeps up to 80 states with a total of four million characters in memory. For very large files, at least the current version is retained.

### Automatically Save Locally

**Autosave** is initially disabled. After your confirmation, the editor saves ordinary open programs in local browser storage. Ledger tabs are excluded. This includes tests, inputs, state, simulated responses, and patch drafts, even with invalid JSON. The history and executed steps remain ephemeral. On a shared device, other people in the same browser profile can read the data. Avoid confidential content.

Upon reopening at the same address, the editor loads the last secured status. When turning off, you can remove the local backup. Open programs are retained. In case of a competing window, denied memory access, or lack of space, the backup is halted. In this case, use **Save → Workspace · JSON** before closing. This way, you also retain incomplete texts. Private windows and local files can restrict storage. Deleting website data loses the backup.

## Save and Reopen Files

| Selection | Contains | Suitable for |
| --- | --- | --- |
| **Save → Workspace · JSON** | All open tabs including inputs, state, simulated responses, and patch drafts | Secure invalid texts, device changes, or backup in case of browser space shortage |
| **Save → Program · JSON** | Source code with embedded tests including the test data contained therein | Continued development and version control |
| **Save → Session · JSON** | Program, current inputs, and runtime data with state and simulated responses | Continue working at the same location later |
| **Bytecode → Save bytecode** | Executable `.kbc` files with initial values and API paths, without tests or session data | Repeated execution with the Kern runtime |

**Save a session before closing or switching** if you want to retain modified values. Enable [Autosave](#automatically-save-locally) for automatic restoration. The editor asks before replacing unsaved areas. This also applies to state changes caused by **Run**. When closing, the browser decides whether to display a warning. After starting a download, the exported area counts as saved. Therefore, check if the browser has actually saved the file.

**Program** saves only the source text. **Session** additionally saves inputs and runtime. Sessions exclude the trace and patch draft. With **Patch · Text**, you can also save an incomplete draft. Copy its content back into **Patch** later. Especially check test and session data before sharing.

### Kern Ledger

The **Ledger** button opens a separate history for the current document. Select **Start and save key** and make sure your browser saved the new `.ledger-key` file. Store it separately. The key is never written to browser storage. The current program, tests and initial values are part of the encrypted history. Use synthetic data. Ledger tabs stay out of Autosave until closed, even after you stop recording. With Autosave enabled, the editor asks before removing the current tab from its managed backup. Declining keeps the original backup and cancels activation. Copies saved elsewhere remain. Check for a storage warning if another window changed the backup. Explicit workspace files, program exports, bytecode and clipboard actions can still disclose unencrypted content. Review the confirmation before sharing.

- Use **Run** after an edit or **Check revision** to record a checked program. Changing text, switching tabs, undoing or previewing a graph alone creates no entry. Patch review and application create separate events. Failed tests can record a rejection while preserving the previous revision. An invalid draft can remain in the editor even when Ledger cannot adopt it.
- Select a role for new entries. Filter by actor, event type, node or reference. Select a row to compare its accepted program to the latest recorded revision. **Restore this revision** replaces the program after confirmation, keeps the current inputs and state, and appends an event. Review the inputs before running.
- **Export** downloads an encrypted `.kledger` file. Check the download, keep the matching key and select **File saved** to acknowledge it. Initiating a download alone does not clear the unsaved-history warning. In-memory history is per tab. There is no background upload or persistent history in browser storage. Keep the matching key. Reopen an archive with both files in **Ledger → Verify and open**. This checks internal integrity only. Only open trusted programs. An imported Ledger tab is excluded from Autosave. Ordinary JSON and workspace imports remain ordinary tabs.
- Browser limits are 8 MiB per archive, 32 MiB decoded and 5,000 events. If recording pauses, export immediately. Further actions might be missing. Move larger histories to the [Node workflow](ledger.md) for signing, independent verification, retention and recovery.

### Restore a workspace

**Save → Workspace · JSON** creates `Kern.workspace.json` with the identifier `kernWorkspace: 1`. It saves text and selected views for every tab and can contain sensitive test and runtime data. Keep it private. The file excludes history, traces and autosave settings. The limit is 32 MiB. For larger workspaces, save individual programs first, verify the files, then close their tabs.

Select the file via **Open**. The editor checks all tabs before the prompt. Only after confirmation does it replace all open programs along with history. If Autosave is active, it also replaces the local backup. On abort or a defective file structure, the open tabs remain. Incomplete program text reappears and can be corrected. The API monitor shows a preview on opening without an additional counting step.

**Open** also loads programs, sessions and bytecode. A program starts with the first test’s inputs or type-specific defaults and the declared initial state. Choose **Load** under **Tests** to use a specific test’s state. Bytecode files omit test data. For the API monitor, supply `mock` under **Runtime** and `thresholdMs` under **Inputs**.

In the **Bytecode** dialog, `r` stands for a register and `#` for a constant. The export assumes that all existing tests pass. The [Bytecode Specification](../../BYTECODE.md) describes the format.

## Keyboard and Text View

With Tab and Shift+Tab you also switch out of the source text. With Enter you activate the selected button. Escape closes dialogs and returns focus. On a program error, **Run** jumps to the message. With **Go to error**, you reach the detected position.

Open **List** for the text view. It lists inputs, sources, operations, values, and direct dependencies. Select a node ID to mark its definition. After a change, run again first.

### Accessibility Testing

Start the project folder with `python3 -m http.server 8175 --bind 127.0.0.1`. Open the editor in another terminal using `playwright-cli open http://127.0.0.1:8175/Kern.html` and run `playwright-cli run-code --filename=tools/editor-browser.js`.

Tested with Chromium 160 and Firefox 159 on macOS at 1280 × 900, with double CSS zoom, and at 320 × 680. The test checks focus rings, dialog return, Tab, Run, List, and Jump to Error. In Chromium, Guidepup Virtual Screen Reader 0.37.1 reads the Sync example list "button, running" and "Dependent on jobStarted, nasOnline" while navigating. Native Chromium zoom at 200% (1280 × 900, 640 CSS pixel width, scale factor 2) also passed the keyboard flow. ID buttons reference values and dependencies via `aria-describedby`. The [Screenreader Test](../../tools/editor-reader.js) checks Run, List, Jump to Node, Subprogram, Close, and Jump to Error in the DOM.

On macOS 27.2.1, an additional keyboard traversal with active VoiceOver and a separate Chromium window ran. Focus moved from List to Node to Source, to Dialog and back, and from Error Message to Error Location. The interface to retrieve the last spoken phrase was unavailable. Thus, the flow with active VoiceOver is verified. No audio proof exists for VoiceOver itself.

For complete offline testing with fixed package versions, use the following commands. Installation requires network access. Afterwards, the [Test Run](../../tools/browser/verify.mjs) opens the local HTML file without a server and with network disabled in both browsers. The [Session Test](../../tools/editor-release.js) checks 50 and 51 MB, two state transitions, Export, Reset, Restore, and Resume Session.

```sh
npm ci --prefix tools/browser --ignore-scripts
tools/browser/node_modules/.bin/playwright install --only-shell chromium firefox
node tools/browser/verify.mjs
```

The [Integration Test](../../tools/browser/site.mjs) requires a running copy of the website with the same Kern version. Start the Website project with `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` and then here `npm run verify:site`. The [Release Test](../maintainers/README.md#offline-editor) additionally compares the downloaded file with `Kern.html` and opens it offline. Both browsers test handover, keyboard return, test data, patch variants, Operation Reference, and the [Learning Page](https://kern-artificial.dev/en/learn/) in German and English. Subsequently, they check Undo, Repeat, Fullscreen, and restoring an invalid JSON draft. If a change occurs in a second window, the first window must stop automatic backup and keep its state.

### Native screen readers

The [Test Run with Orca](../../tools/browser/orca.mjs) opens the local example in Chromium on a fresh Linux system with its own window manager. On a syntax error, the focused hint provides the full diagnosis as an accessible name. On **Run**, the diagnosis receives focus. The status line shows the position then without additional live announcement. On an error in the preview, focus remains in the input area and the status line announces the position. Orca starts after loading the local file. Thus, the announced file path upon opening remains outside the audio samples. The first Tabulator step moves from **Save** to **Run**. It compares announcements for **Run**, **List**, **running**, a JSON error, and **Go to error** with expected text. Only the virtual audio output of this test system is recorded. Recording and the specially started screenreader have five seconds each before the test script forcibly terminates the respective process. The [CI](../../.github/workflows/verify.yml) provides short audio samples as `orca-offline` for three days. Check if labels are understandable and if a new announcement interrupts the previous one. Automatic level checking alone does not answer these questions.

In the earlier [screen reader test with Orca 46.1](https://github.com/fabus961/kern/actions/runs/52809459530) on Ubuntu 24.04 with Chromium 161, all five stations were audible. The node announcement stated dependencies of `running`. At source line `{`, "Line one, column two" and an invalid JSON message were heard. The test environment spoke several roles in English and repeated parts of the diagnosis. The first trial also included the previously focused **Saving**. These observations apply to the combination tested at that time. The current CI test installs the German language package and requires exactly one error position announcement in Orca's protocol.

### Large Graphs

On an Apple M4 Pro with macOS 27.2.1, Chromium 160 in headless mode, 1440 × 900. Median of five runs after a warm-up run per size, in milliseconds. Repeat the operation check above with `tools/editor-benchmark.js`.

| Main Node | Open File | Recheck and Run | Show List |
| ---: | ---: | ---: | ---: |
| 149 | 27 | 33 | 34 |
| 150 | 28 | 33 | 34 |
| 151 | 22 | 33 | 34 |
| 2048 | 58 | 23 | 33 |

Identical independent additions, one output, no inputs. The file is in memory. Opening closes the first run. Each measurement waits for two animation frames. The refresh rate limits resolution, making small differences uninformative. The test then searches for the last node, jumps to the source code, and opens its subprogram.
