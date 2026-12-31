#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { parse, diagnose, check, runAsync, test, slice, patch, previewPatch, catalog, compile, load, decompile, disassemble } from './src/kern.mjs';
import { moduleDigest, linkBundle } from './src/modules.mjs';
import { inspectState, planServices, createServices, withState } from './src/host.mjs';

const {version,private:workspace}=JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
const invocation=workspace?'node cli.mjs':'kern';
const help = `Kern ${version} · Programm, Bytecode und Laufzeit

  node cli.mjs check PROGRAMM
  node cli.mjs plan PROGRAMM --services KONFIG
  node cli.mjs state-check PROGRAMM DATEI --instance ID
  node cli.mjs state-migrate PROGRAMM DATEI NEU --instance ID
  node cli.mjs run PROGRAMM [EINGABEN] [--trace] [--state DATEI [--instance ID]]
                   [--mock ANTWORTEN | --services KONFIG] [--timeout MS]
  node cli.mjs test PROGRAMM
  node cli.mjs module-digest MODUL
  node cli.mjs link PAKET
  node cli.mjs slice PROGRAMM AUSGABENAME
  node cli.mjs preview PROGRAMM ÄNDERUNGEN
  node cli.mjs patch PROGRAMM ÄNDERUNGEN
  node cli.mjs compile PROGRAMM NEU.kbc
  node cli.mjs disasm DATEI.kbc
  node cli.mjs decompile DATEI.kbc
  node cli.mjs ops [NAME]

JSON-Argumente akzeptieren eine Datei, direktes JSON oder einmal - für stdin.
run, plan und check akzeptieren auch eine .kbc-Datei. Ohne Eingaben gilt {}.
plan zeigt alle Dienste ohne Anfrage. Netzwerkzugriff nur bei run mit --services. Zustand nur über --state speichern.
compile prüft eingebettete Tests und erzeugt eine neue Datei ohne Tests.
link prüft die lokalen Module, Prüfsummen und Tests des Pakets.
link, slice, patch und decompile liefern das Programm auf stdout.
Vor der Weitergabe Tests, Rohantworten, Zustände, Trace und Ausgaben prüfen.
ops zeigt den Katalog, ops NAME ein Beispielprogramm mit Tests.

  node cli.mjs ops round | node cli.mjs test -
  node cli.mjs run examples/monitor.kern.json examples/monitor.input.json --mock examples/monitor.mock.json --state monitor.state.json

Fehler enthalten Code und Pfad, bei zuordenbarer Quelle auch Zeile und Spalte.
Exitcodes  0 Erfolg · 1 Fehler oder fehlgeschlagene Tests · 2 Ungültiger Aufruf
`;

function usage(message) {
  throw Object.assign(new Error(message + ' Hilfe mit ' + invocation + ' --help'), {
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
  catch { throw Object.assign(new Error('Dienstdatei nicht lesbar oder ungültiges JSON'),{code:'SERVICE_CONFIG',path:'/services'}); }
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
      usage('Unbekannte oder doppelte Option.');
    if(k==='trace'){opts.trace=true;continue}
    const v=argv[++i];
    if(!v||v.startsWith('--')||(k==='state'&&v==='-'))usage('Wert für '+arg+' fehlt.');
    opts[k]=v;
  }
  if(command.startsWith('state-')&&!opts.instance)usage('--instance fehlt.');
  if(command==='run'&&opts.instance&&!opts.state)usage('--instance erfordert --state.');
  if(command==='plan'&&!opts.services)usage('--services fehlt.');
  if(opts.services&&opts.mock)usage('Nur --mock oder --services verwenden.');
  if(opts.timeout&&(!/^\d+$/.test(opts.timeout)||+opts.timeout<1||+opts.timeout>60000))usage('Zeitlimit von 1 bis 60000 ms erwartet.');
  if([...pos,opts.mock,opts.services].filter(x=>x==='-').length>1)usage('Standardeingabe nur einmal verwenden.');
  return {pos,opts};
}

async function main([command,...args]) {
  if(!command||command==='--help'||command==='-h'){process.stdout.write((workspace?help:help.replace(/^  node cli\.mjs run examples\/monitor.*\n/m,'')).replaceAll('node cli.mjs',invocation));return}
  if(command==='--version'){process.stdout.write(version+'\n');return}
  const arity={'module-digest':[1],link:[1],'state-check':[2],'state-migrate':[3],plan:[1],check:[1],run:[1,2],test:[1],slice:[2],preview:[2],patch:[2],compile:[2],disasm:[1],decompile:[1],ops:[0,1]};
  if(!Object.hasOwn(arity,command))usage('Unbekannter Befehl.');
  const {pos,opts}=argumentsFor(command,args);
  if(!arity[command].includes(pos.length))usage('Falsche Anzahl an Argumenten.');
  const [file,second]=pos;
  function doWork(){
    if(command==='module-digest')return {sha256:moduleDigest(readJSON(file))};
    if(command==='link')return linkBundle(readText(file));
    if(command==='ops'){
      if(file===undefined)return catalog();
      const examples=parse(readFileSync(new URL('./examples/operations.json',import.meta.url),'utf8'));
      if(!Object.hasOwn(examples,file))usage('Unbekannte Operation. Liste mit node cli.mjs ops.');
      return examples[file];
    }
    if(command==='disasm')return disassemble(readFileSync(file));
    if(command==='decompile')return decompile(readFileSync(file));
    const binary=byteFile(file);
    if(binary&&!['run','check','plan','state-check','state-migrate'].includes(command))usage('Dieser Befehl benötigt ein JSON-Quellprogramm.');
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
        if(!byteFile(second))usage('Die Zieldatei muss auf .kbc enden.');
        const report=test(p);
        if(report.failed)throw Object.assign(new Error('Tests fehlgeschlagen'),{code:'TEST',path:'/tests/'+report.results.find(t=>!t.ok).index});
        const bytes=compile(p);
        writeFileSync(second,bytes,{flag:'wx',mode:0o600});
        return {file:second,bytes:bytes.length,tests:report.passed};
      }
      case 'slice':return slice(p,second);
      case 'preview':return previewPatch(p,readJSON(second));
      case 'patch':return patch(p,readJSON(second));
      case 'run':{
        if(opts.state&&!Object.keys(shape.state).length)usage('Dieses Programm hat keine Zustandsfelder.');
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
  const {code='E_CLI',path='',message}=error;
  process.stderr.write(JSON.stringify({error:{code,path,message,node:error.node,location:error.location}})+'\n');
  process.exitCode=error.usage?2:1;
}
