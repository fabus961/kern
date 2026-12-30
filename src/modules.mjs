import {check,catalog} from './kern.mjs';

const identifier=value=>typeof value==='string'&&/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(value);
const version=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
function requireField(ok,code,path){
  if(!ok)throw Object.assign(new Error('Modul konnte nicht eingebunden werden · '+code),{name:'KernError',code,path});
}
function fields(value,names,path){
  requireField(value&&typeof value==='object'&&!Array.isArray(value)&&
    Object.keys(value).length===names.length&&names.every(k=>Object.hasOwn(value,k)),'MODULE',path);
}

export function link(program,modules,imports){
  const result=structuredClone(program),aliases=new Set();
  const max=catalog().limits.functions;
  requireField(modules&&typeof modules==='object'&&!Array.isArray(modules)&&
    Array.isArray(imports)&&imports.length<=max,'MODULE','/imports');
  if(!Object.hasOwn(result,'fn'))result.fn={};
  requireField(result.fn&&typeof result.fn==='object'&&!Array.isArray(result.fn),'MODULE','/fn');
  for(const [index,spec] of imports.entries()){
    const path='/imports/'+index;
    fields(spec,['module','version','as'],path);
    const {module:name,as:alias}=spec;
    requireField(identifier(name)&&Object.hasOwn(modules,name),'MODULE',path+'/module');
    requireField(identifier(alias)&&!aliases.has(alias),'ALIAS',path+'/as');
    aliases.add(alias);
    const item=modules[name];
    fields(item,['version','fn'],'/modules/'+name);
    requireField(typeof spec.version==='string'&&version.test(spec.version)&&spec.version===item.version,'VERSION',path+'/version');
    const shape=check({kern:1,in:{},let:{},fn:item.fn,out:{ok:true}});
    const qualified=k=>alias+'_'+k;
    for(const [name,info] of Object.entries(shape.functions)){
      const key=qualified(name);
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
  return result;
}
