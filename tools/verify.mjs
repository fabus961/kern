import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'kern-build-'));
try {
  const built=join(dir,'Kern.html');
  execFileSync(process.execPath,['tools/build.mjs',built],{cwd,stdio:'inherit'});
  if(!readFileSync(built).equals(readFileSync(join(cwd,'Kern.html'))))
    throw Error('Kern.html ist veraltet. Bitte node tools/build.mjs ausführen.');
  execFileSync(process.execPath,['--test'],{cwd,stdio:'inherit'});
} finally { rmSync(dir,{recursive:true,force:true}); }
