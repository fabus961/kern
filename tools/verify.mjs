import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const cwd = fileURLToPath(new URL('../', import.meta.url));
for (const args of [['tools/ledger-sync.mjs', '--check'], ['tools/docs.mjs', '--check'], ['--test']]) {
  execFileSync(process.execPath, args, {cwd, stdio: 'inherit'});
}
