import {createHash} from 'node:crypto';
import {check,catalog,test,parse} from './kern.mjs';

const identifier=value=>typeof value==='string'&&/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(value);
const version=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function requireField(ok,code,path){
  if(!ok)throw Object.assign(new Error('Modul konnte nicht eingebunden werden · '+code),{name:'KernError',code,path});
}
function fields(value,names,path){
  requireField(value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===names.length&&names.every(k=>Object.hasOwn(value,k)),'MODULE',path);
}

function record(x){
  return x!==null&&typeof x==='object'&&!Array.isArray(x);
}

function moduleShape(item,path){
  fields(item,['version','fn'],path);
  requireField(typeof item.version==='string'&&version.test(item.version),'VERSION',path+'/version');
  requireField(record(item.fn)&&Object.keys(item.fn).length>0,'MODULE',path+'/fn');
  try{return check({kern:1,in:{},let:{},fn:item.fn,out:{ok:true}})}
  catch(e){
    if(e.name==='KernError')e.path=path+e.path;
    throw e;
  }
}

function digest(item){
  // Instruction and parameter order are significant. Do not sort the graph.
  const text=JSON.stringify([item.version,item.fn]);
  requireField(text.length<=catalog().limits.json,'LIMIT','/modules');
  return createHash('sha256').update(text,'utf8').digest('hex');
}

export function moduleDigest(item){
  moduleShape(item,'/module');
  return digest(item);
}

export function link(program,modules,imports){
  requireField(record(program),'MODULE','/program');
  const result=structuredClone(program),aliases=new Set();
  const max=catalog().limits.functions;
  requireField(modules&&typeof modules==='object'&&!Array.isArray(modules)&&
    Array.isArray(imports)&&imports.length<=max,'MODULE','/imports');
  if(!Object.hasOwn(result,'fn'))result.fn={};
  requireField(result.fn&&typeof result.fn==='object'&&!Array.isArray(result.fn),'MODULE','/fn');
  const checked=new Map();
  let total=0;
  for(const [index,spec] of imports.entries()){
    const path='/imports/'+index;
    const pinned=record(spec)&&Object.hasOwn(spec,'sha256');
    fields(spec,pinned?['module','version','as','sha256']:['module','version','as'],path);
    const {module:name,as:alias}=spec;
    requireField(identifier(name)&&Object.hasOwn(modules,name),'MODULE',path+'/module');
    requireField(identifier(alias)&&!aliases.has(alias),'ALIAS',path+'/as');
    aliases.add(alias);
    const item=modules[name];
    if(!checked.has(name)){
      const shape=moduleShape(item,'/modules/'+name);
      checked.set(name,{shape,hash:digest(item),length:JSON.stringify(item.fn).length});
    }
    const {shape,hash,length}=checked.get(name);
    requireField(spec.version===item.version,'VERSION',path+'/version');
    if(pinned)requireField(spec.sha256===hash,'INTEGRITY',path+'/sha256');
    total+=length;
    requireField(total<=catalog().limits.json,'LIMIT','/imports');
    const qualified=k=>alias+'_'+k;
    for(const [name,info] of Object.entries(shape.functions)){
      const key=qualified(name);
      requireField(identifier(key),'ID',path+'/as');
      requireField(!Object.hasOwn(result.fn,key),'COLLISION','/fn/'+key);
      requireField(Object.keys(result.fn).length<max,'LIMIT','/fn');
      const copy=structuredClone(item.fn[name]);
      for(const [id,node] of Object.entries(info.nodes)){
        if(node.fn)copy.let[id][1]=qualified(node.fn);
      }
      result.fn[key]=copy;
    }
  }
  check(result);
  requireField(JSON.stringify(result).length<=catalog().limits.json,'LIMIT','/program');
  return result;
}

// The text boundary enforces duplicate-key, nesting, and source size limits.
export function linkBundle(text){
  const bundle=parse(text);
  fields(bundle,['format','program','modules','imports'],'');
  requireField(bundle.format===1,'VERSION','/format');
  const {program,modules,imports}=bundle;
  requireField(record(modules)&&Array.isArray(imports)&&imports.length>0,'MODULE','/imports');
  for(const [i,spec] of imports.entries()){
    requireField(record(spec)&&typeof spec.sha256==='string','INTEGRITY','/imports/'+i+'/sha256');
  }
  const names=new Set(imports.map(spec=>spec.module));
  requireField(Object.keys(modules).every(k=>names.has(k)),'UNUSED','/modules');
  const linked=link(program,modules,imports);
  const report=test(linked);
  requireField(report.passed+report.failed>0,'NO_TESTS','/program/tests');
  if(report.failed)requireField(false,'TEST','/program/tests/'+report.results.find(t=>!t.ok).index);
  return linked;
}
