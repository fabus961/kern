#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { parse, diagnose, check, runAsync, test, slice, patch, previewPatch, catalog, compile, load, decompile, disassemble } from './src/kern.mjs';
import { moduleDigest, linkBundle } from './src/modules.mjs';
import { inspectState, planServices, createServices, withState } from './src/host.mjs';

const {version,private:workspace}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
const invocation=workspace?'node cli.mjs':'kern';
const help = `Kern ${version} · Programs, bytecode and runtime

  node cli.mjs check PROGRAM
  node cli.mjs plan PROGRAM --services CONFIG
  node cli.mjs state-check PROGRAM FILE --instance ID
  node cli.mjs state-migrate PROGRAM FILE NEW --instance ID
  node cli.mjs run PROGRAM [INPUTS] [--trace] [--state FILE [--instance ID]]
                   [--mock RESPONSES | --services CONFIG] [--timeout MS]
  node cli.mjs test PROGRAM
  node cli.mjs module-digest MODULE
  node cli.mjs link BUNDLE
  node cli.mjs slice PROGRAM OUTPUT
  node cli.mjs preview PROGRAM CHANGES
  node cli.mjs patch PROGRAM CHANGES
  node cli.mjs compile PROGRAM NEW.kbc
  node cli.mjs disasm FILE.kbc
  node cli.mjs decompile FILE.kbc
  node cli.mjs ops [NAME]

  node cli.mjs ledger keygen NEW.ledger-key
  node cli.mjs ledger init PROGRAM --key FILE [--dir DIR] [--budget BYTES]
  node cli.mjs ledger verify | log [--node ID] [--actor human|agent|system] [--kind TYPE] [--after N] [--limit N]
  node cli.mjs ledger inspect N | diff N M | program [N] | export NEW.kledger
  node cli.mjs ledger record PROGRAM | test | preview CHANGES | patch CHANGES | snapshot | restore N
  node cli.mjs ledger why NODE [--ref ID] [--after N] [--limit N]
  node cli.mjs ledger run INPUT [--state FILE] [--mock FILE] [--capture] | replay N
  node cli.mjs ledger approve REF | deploy REF
  node cli.mjs ledger sign-key NEW.ledger-sign | checkpoint SIGNING_KEY NEW_CHECKPOINT
  node cli.mjs ledger verify --checkpoint FILE --public FILE [--exact]
  node cli.mjs ledger witness BUNDLE CHECKPOINT PUBLIC_KEY | sync BUNDLE CHECKPOINT PUBLIC_KEY
  node cli.mjs ledger import-local OWN_BUNDLE | archive VERIFIED_BACKUP [--checkpoint FILE --public FILE [--receipt FILE]]
  node cli.mjs ledger vault plan BUNDLE CHECKPOINT PUBLIC_KEY POLICY NEW_PLAN
  node cli.mjs ledger vault lock PLAN BUNDLE CHECKPOINT PUBLIC_KEY NEW_RECEIPT --approve HASH
  node cli.mjs ledger vault reconcile PLAN PUBLIC_KEY NEW_RECEIPT
  node cli.mjs ledger vault verify RECEIPT PUBLIC_KEY
  node cli.mjs ledger vault recover RECEIPT PUBLIC_KEY NEW_DIRECTORY
Vault planning is local and uses no private key. Use a private path for each new plan.
Use --key FILE and optional --dir DIR (default .kern-ledger) except for keygen, sign-key, witness and vault.
Use --expected TIP when recording, exporting, signing or archiving a reviewed revision.
Event labels use --actor ROLE and --ref ID. enable is an alias for init.
The encrypted history includes program literals and tests. Protect the separate key.
Ordinary commands remain unrecorded. Ledger operations never overwrite program files.

Pass JSON as a file, inline text or a single - for standard input.
run, plan and check also accept .kbc files. Inputs default to {}.
plan lists services without contacting them. Only run with --services uses the network. Use --state to persist state.
compile runs embedded tests and creates a new file without tests.
link checks local modules, checksums and bundle tests.
link, slice, patch and decompile write the program to standard output.
Review tests, raw responses, state, traces and outputs before sharing.
ops lists operations. ops NAME prints a runnable example with tests.

  node cli.mjs ops round | node cli.mjs test -
  node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state monitor.state.json

Ledger diagnostics omit file paths and source excerpts. Use files or stdin for private JSON.
Other errors include a code, path and, when available, source line and column.
Exit codes  0 success · 1 error or failed tests · 2 invalid command
`;

function usage(message) {
  throw Object.assign(new Error(message + ' See ' + invocation + ' --help'), {
    code: 'E_USAGE', path: 'argv', usage: true
  });
}
function readText(source) {
  if (/^\s*[\[{]/u.test(source)) return source;
  return readFileSync(source === '-' ? 0 : source, 'utf8');
}
function readJSON(source) {
  return parse(readText(source));
}
function readServices(source) {
  try { return readJSON(source); }
  catch { throw Object.assign(new Error('Cannot read service configuration or invalid JSON'),{code:'SERVICE_CONFIG',path:'/services'}); }
}
function byteFile(name) {return /\.kbc$/i.test(name)}
function argumentsFor(command,argv) {
  const pos=[],opts={};
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(!arg.startsWith('--')){pos.push(arg);continue}
    const k=arg.slice(2);
    const allowed=command==='run'?['state','instance','services','mock','trace','timeout']:command==='plan'?['services']:command.startsWith('state-')?['instance']:[];
    if(!allowed.includes(k)||Object.hasOwn(opts,k))
      usage('Unknown or repeated option.');
    if(k==='trace'){opts.trace=true;continue}
    const v=argv[++i];
    if(!v||v.startsWith('--')||(k==='state'&&v==='-'))usage('Missing value for '+arg+'.');
    opts[k]=v;
  }
  if(command.startsWith('state-')&&!opts.instance)usage('Missing --instance.');
  if(command==='run'&&opts.instance&&!opts.state)usage('--instance requires --state.');
  if(command==='plan'&&!opts.services)usage('Missing --services.');
  if(opts.services&&opts.mock)usage('Choose either --mock or --services.');
  if(opts.timeout&&(!/^\d+$/.test(opts.timeout)||+opts.timeout<1||+opts.timeout>60000))usage('Expected a timeout of 1 to 60000 ms.');
  if([...pos,opts.mock,opts.services].filter(x=>x==='-').length>1)usage('Use standard input only once.');
  return {pos,opts};
}

async function main([command,...args]) {
  if(!command||command==='--help'||command==='-h'){process.stdout.write((workspace?help:help.replace(/^  node cli\.mjs run examples\/monitor.*\n/m,'')).replaceAll('node cli.mjs',invocation));return}
  if(command==='--version'){process.stdout.write(version+'\n');return}
  if(command==='ledger'){
    const {ledgerCommand}=await import('./src/ledger-cli.mjs');
    const result=await ledgerCommand(args,{usage});
    process.stdout.write(JSON.stringify(result,null,2)+'\n');
    return;
  }
  const arity={'module-digest':[1],link:[1],'state-check':[2],'state-migrate':[3],plan:[1],check:[1],run:[1,2],test:[1],slice:[2],preview:[2],patch:[2],compile:[2],disasm:[1],decompile:[1],ops:[0,1]};
  if(!Object.hasOwn(arity,command))usage('Unknown command.');
  const {pos,opts}=argumentsFor(command,args);
  if(!arity[command].includes(pos.length))usage('Incorrect number of arguments.');
  const [file,second]=pos;
  function doWork(){
    if(command==='module-digest')return {sha256:moduleDigest(readJSON(file))};
    if(command==='link')return linkBundle(readText(file));
    if(command==='ops'){
      if(file===undefined)return catalog();
      const examples=parse(readFileSync(new URL('./examples/operations.json',import.meta.url),'utf8'));
      if(!Object.hasOwn(examples,file))usage('Unknown operation. List operations with '+invocation+' ops.');
      return examples[file];
    }
    if(command==='disasm')return disassemble(readFileSync(file));
    if(command==='decompile')return decompile(readFileSync(file));
    const binary=byteFile(file);
    if(binary&&!['run','check','plan','state-check','state-migrate'].includes(command))usage('This command requires a JSON source program.');
    const vm=binary?load(readFileSync(file)):null;
    const source=binary?null:readText(file);
    const p=binary?null:parse(source);
    let shape;
    try{shape=vm?vm.check():check(p);}
    catch(error){throw Object.assign(error,diagnose(source,error));}
    switch(command){
      case 'state-check':
      case 'state-migrate':return inspectState(second,{shape,instance:opts.instance},pos[2]);
      case 'plan':return planServices(shape,readServices(opts.services));
      case 'check':return shape;
      case 'test':{
        const report=test(p);
        if(report.failed)process.exitCode=1;
        return report;
      }
      case 'compile':{
        if(!byteFile(second))usage('The output file must end in .kbc.');
        const report=test(p);
        if(report.failed)throw Object.assign(new Error('Tests failed'),{code:'TEST',path:'/tests/'+report.results.find(t=>!t.ok).index});
        const bytes=compile(p);
        writeFileSync(second,bytes,{flag:'wx',mode:0o600});
        return {file:second,bytes:bytes.length,tests:report.passed};
      }
      case 'slice':return slice(p,second);
      case 'preview':return previewPatch(p,readJSON(second));
      case 'patch':return patch(p,readJSON(second));
      case 'run':{
        if(opts.state&&!Object.keys(shape.state).length)usage('This program has no state fields.');
        const inputText=second===undefined?'{}':readText(second);
        const input=parse(inputText);
        const options={trace:!!opts.trace};
        if(opts.timeout)options.timeoutMs=Number(opts.timeout);
        if(opts.mock) options.mock=readJSON(opts.mock);
        if(opts.services)options.services=createServices(readServices(opts.services));
        const execute=async state=>{
          try{return await (vm?vm.runAsync(input,{...options,state}):runAsync(p,input,{...options,state}));}
          catch(error){
            if(error.path?.startsWith('/in/')){
              const original=error.path;
              const info=diagnose(inputText,{...error,message:error.message,path:original.slice(3)});
              if(info.location)error.location=info.location;
            }else if(error.path?.includes('/let/')) Object.assign(error,diagnose(source,error));
            throw error;
          }
        };
        return opts.state?withState(opts.state,execute,opts.instance?{shape,instance:opts.instance}:undefined):execute(undefined);
      }
    }
  }
  const result=await doWork();
  process.stdout.write(JSON.stringify(result,null,2)+'\n');
}
try { await main(process.argv.slice(2)) }
catch(error){
  if(process.argv[2]==='ledger'&&!error.usage){
    const code=typeof error.code==='string'&&/^[A-Z][A-Z_0-9]{0,63}$/.test(error.code)?error.code:'LEDGER_ERROR'
    const message=({
      VAULT_POLICY:'Use a regular UTF-8 policy file up to 8192 bytes with unique JSON keys.',
      VAULT_PRICE:'Use decimal USD strings with up to six decimal places and positive required rates.',
      VAULT_DATE:'Choose a valid future retention date in YYYY-MM-DD format (UTC).',
      VAULT_TARGET:'Check the bucket, region, account number and prefix.',
      VAULT_CLASS:'Select STANDARD or GLACIER_IR.',
      LEDGER_RECEIPT:'The active receipt must cover this exact local range.',
      VAULT_APPROVAL:'Review the plan and supply its exact approval hash.',
      VAULT_BUDGET:'The plan exceeds its cost or byte limit.',
      VAULT_STALE:'Prepare and review a new plan for today (UTC).',
      VAULT_PLAN:'The plan does not match the reviewed input.',
      VAULT_CLI:'Install AWS CLI v2 to use remote storage.',
      VAULT_AWS:'Storage request failed. Check access and reconcile the plan before retrying.',
      VAULT_VERSION:'No single, pinned version was confirmed.',
      VAULT_BUCKET:'Enable bucket versioning and Object Lock first.',
      VAULT_CONFLICT:'Resolve conflicting versions or delete markers independently.',
      VAULT_RETENTION:'The requested compliance lock could not be confirmed.',
      VAULT_CONTENT:'The pinned archive does not match the plan.',
      LEDGER_BUSY:'Another writer holds the lock.',
      LEDGER_BUDGET:'Archive the verified history before writing more events.',
      LEDGER_STALE:'Read the latest revision and review it again.',
      LEDGER_PERMISSIONS:'Use owner-only files and directories.',
      LEDGER_KEY_LOCATION:'Choose a key location outside the history.',
      LEDGER_PUBLIC_KEY:'Select the trusted public key.',
      EEXIST:'Choose an unused file or directory.',
      ENOENT:'Check the file and directory names.',
      LEDGER_SIZE:'Input exceeds the size limit.'
    })[code]??'Ledger operation failed. Check the command, permissions, keys and input.'
    process.stderr.write(JSON.stringify({error:{code,path:'',message}})+'\n')
    process.exitCode=1
  }else{
    const {code='E_CLI',path='',message}=error;
    process.stderr.write(JSON.stringify({error:{code,path,message,node:error.node,location:error.location}})+'\n');
    process.exitCode=error.usage?2:1;
  }
}
