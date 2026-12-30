// The commit hook checks a private copy of the exact staged snapshot.
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=mkdtempSync(join(tmpdir(),'kern-index-'));
try{
  const prefix=dir.split(sep).join('/')+'/';
  execFileSync('git',['checkout-index','--all','--prefix='+prefix],{stdio:'inherit'});
  execFileSync(process.execPath,['tools/docs.mjs','--check'],{cwd:dir,stdio:'inherit'});
}finally{
  rmSync(dir,{recursive:true,force:true});
}
