// R-04. Only coded observations, no names, notes, requests or automatic releases.
import {readFile,realpath,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parse} from '../../src/kern.mjs';

const protocol='R04-1';
const problemCodes=['none','dependencies','boundary','state','access','other'];
const options={
  tool:['code','config','table','manual','other'],
  consequence:['none','delay','wrong-result','lost-state','access','other'],
  alternative:['tests','config','review','none','other'],
  source:['observed','estimated']
};
function empty(person){
  return {person,team:null,consent:false,tool:null,problem:null,changes:null,occurrences:null,
    reviewMinutes:null,reworkMinutes:null,source:null,consequence:null,alternative:null};
}
export function template(){
  return {protocol,kind:'interviews',deleteOn:null,rows:Array.from({length:5},(_,i)=>empty(i+1))};
}
const number=n=>Number.isSafeInteger(n)&&n>=0;
const fields=(obj,example)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===Object.keys(example).length&&Object.keys(example).every(k=>Object.hasOwn(obj,k));
function check(ok,message){if(!ok)throw Error(message)}

export function summarize(data,now=new Date()){
  check(fields(data,template())&&data.protocol===protocol&&['interviews','synthetic'].includes(data.kind),
    'Ungültiges Prüfblatt');
  const date=data.deleteOn;
  check(typeof date==='string'&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&
    new Date(date).toISOString().startsWith(date)&&Date.parse(date)>now.getTime(),
    'Löschdatum fehlt, ist ungültig oder erreicht');
  check(Array.isArray(data.rows)&&data.rows.length<=5,'Höchstens fünf Gespräche');
  const people=new Set(),teams=new Set(),byProblem=new Map();
  let observed=0,unaffected=0;
  for(const [index,row] of data.rows.entries()){
    const at='Zeile '+(index+1)+' · ';
    check(fields(row,empty()),at+'Felder prüfen');
    check(row.consent===true,at+'Einwilligung fehlt');
    for(const key of ['person','team','changes','occurrences','reviewMinutes','reworkMinutes']){
      check(number(row[key]),at+key);
    }
    check(row.person>0&&row.team>0&&!people.has(row.person),at+'Kennung fehlt oder doppelt');
    people.add(row.person);teams.add(row.team);
    for(const [key,allowed] of Object.entries(options))check(allowed.includes(row[key]),at+key);
    check(problemCodes.includes(row.problem)&&row.occurrences<=row.changes&&
      (row.problem==='none'?row.occurrences===0:row.occurrences>0),at+'Problem und Häufigkeit prüfen');
    if(row.source==='observed')observed++;
    if(row.problem==='none')unaffected++;
    // Other, unrelated reasons must never form a qualifying group.
    if(row.occurrences<2||row.problem==='other')continue;
    if(!byProblem.has(row.problem))byProblem.set(row.problem,[]);
    byProblem.get(row.problem).push(row.team);
  }
  const eligible=people.size===5&&teams.size>=2;
  const matches=[...byProblem].filter(([,group])=>group.length>=3&&new Set(group).size>=2)
    .map(([problem,group])=>({problem,people:group.length,teams:new Set(group).size}));
  const threshold=eligible&&matches.length>0;
  const status=data.kind==='synthetic'?'synthetic':!eligible?'incomplete':threshold?'review':'pause';
  return {protocol,kind:data.kind,status,people:people.size,teams:teams.size,observed,
    estimated:people.size-observed,unaffected,threshold,matches:eligible?matches:[]};
}

export function demo(){
  const data=template();
  data.kind='synthetic';
  data.deleteOn='2100-01-01';
  const base={consent:true,tool:'code',problem:'dependencies',changes:3,occurrences:2,
    reviewMinutes:10,reworkMinutes:5,source:'estimated',consequence:'delay',alternative:'tests'};
  data.rows=data.rows.map(({person})=>({...base,person,team:person<3?1:2,
    ...(person===4?{occurrences:1}:person===5?{problem:'none',occurrences:0,consequence:'none',reworkMinutes:0}:{})}));
  const positive=summarize(data);
  data.rows[2].team=1;
  return {crossTeam:positive,singleTeam:summarize(data)};
}

// Refuse locations in a checkout, including symlinks into one.
async function privateDir(dir){
  for(let path=await realpath(dir);;path=dirname(path)){
    try{await realpath(resolve(path,'.git'))}
    catch(e){if(e.code!=='ENOENT')throw e;if(path===dirname(path))return;continue}
    throw Error('Privates Verzeichnis außerhalb von Git verwenden');
  }
}
async function main([action,path,...rest]){
  if(action==='demo'&&!path)return demo();
  check(['init','check'].includes(action)&&path&&!rest.length,'demo | init DATEI | check DATEI');
  if(action==='init'){
    await privateDir(dirname(resolve(path)));
    await writeFile(path,JSON.stringify(template(),null,2)+'\n',{mode:0o600,flag:'wx'});
    return {protocol,status:'empty'};
  }
  const file=await realpath(path);
  await privateDir(dirname(file));
  let data;
  try{data=parse(await readFile(file,'utf8'))}catch{throw Error('Prüfblatt nicht lesbar')}
  return summarize(data);
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.log(JSON.stringify(await main(process.argv.slice(2)),null,2))}
  catch(e){console.error(e.code?'Datei oder Pfad prüfen':e.message);process.exitCode=1}
}
