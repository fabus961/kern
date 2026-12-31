// A document owns its source, inputs, runtime and draft as one undoable unit.
// Only the current revision can be persisted. Autosave excludes history and traces. Ledger has a separate export.
const documents=[],storageKey='kern.workspace.1',maxDocuments=12;
let currentDoc,autosave=false,stored=null,persistTimer,lastWriteOK=false;
const keys=Object.keys(sections);
const same=(a,b)=>a&&keys.every(key=>a[key]===b[key]);
function resetDocument(label){
  const fresh={label,name,saved,history:[],index:-1,positions:{},tab:'program',view:'graph'};
  if(currentDoc)documents[documents.indexOf(currentDoc)]=fresh;
  else documents.push(fresh);
  currentDoc=fresh;
}
function snapshot(){
  positions[tab]=[editor.scrollTop,editor.scrollLeft,editor.selectionStart];
  Object.assign(currentDoc,{positions,tab,view,saved});
}
function revision(doc){return doc.history[doc.index]}
function unsaved(doc){return !!revision(doc)&&!same(doc.saved,revision(doc))}
function refreshBar(){
  const tabs=documents.map(doc=>{
    const active=doc===currentDoc;
    const wrapper=el('div','doc'+(active?' active':''));
    const peers=documents.filter(d=>d.label===doc.label);
    const title=doc.label+(doc.name==='file'?'':'.kern')+(peers.length>1?' · '+(peers.indexOf(doc)+1):'');
    const open=button(title,()=>activate(doc),'docName');
    open.title=title;open.setAttribute('aria-pressed',String(active));
    const close=button('×',()=>closeDocument(doc),'docClose');
    close.setAttribute('aria-label',tr('Schließen · ')+title);
    wrapper.append(open,close);
    wrapper.classList.toggle('unsaved',unsaved(doc));
    doc.node=wrapper;
    return wrapper;
  });
  $('documents').replaceChildren(...tabs);
  currentDoc.node.scrollIntoView?.({inline:'nearest',block:'nearest'});
  $('newDoc').disabled=documents.length>=maxDocuments;
}
function remember(typing=false){
  ledgerIndicator();
  const doc=currentDoc;
  const time=Date.now();
  if(!same(revision(doc),texts)){
    const merge=typing&&doc.edit===tab&&time-doc.time<450&&doc.index>0&&doc.index===doc.history.length-1;
    doc.history.splice(doc.index+(merge?0:1),Infinity,{...texts});
    // Bound the text retained across large edits, always keeping the latest copy.
    while(doc.history.length>1&&(doc.history.length>80||doc.history.reduce((n,x)=>n+keys.reduce((s,k)=>s+x[k].length,0),0)>4000000))doc.history.shift();
    doc.index=doc.history.length-1;
  }
  doc.time=time;doc.edit=typing?tab:null;
  snapshot();
  if(!doc.node)refreshBar();
  doc.node.classList.toggle('unsaved',unsaved(doc));
  $('undo').disabled=doc.index<=0;
  $('redo').disabled=doc.index===doc.history.length-1;
  if(autosave){
    lastWriteOK=false;
    clearTimeout(persistTimer);
    persistTimer=setTimeout(persist,250);
  }
}
function activate(doc){
  if(currentDoc===doc)return;
  if(currentDoc)snapshot();
  currentDoc=doc;
  ({name,saved,positions,tab,view}=doc);
  texts={...revision(doc)};
  $('example').querySelector('[value="file"]')?.remove();
  if(name==='file')$('example').add(new Option(doc.label,'file',true,true));
  $('example').value=name;
  refreshBar();
  selectTab(tab,true);execute();
}
function newDocument(id='empty'){
  if(documents.length>=maxDocuments){notify(tr('Schließe zuerst ein Programm.'));return false}
  if(currentDoc)snapshot();
  currentDoc=null;
  $('example').querySelector('[value="file"]')?.remove();
  $('example').value=id;choose(id);
  return true;
}
function closeDocument(doc){
  if(!ledgerDiscard(doc))return;
  if(unsaved(doc)&&!confirm(tr('Ungespeicherte Änderungen verwerfen?')))return;
  const index=documents.indexOf(doc);
  documents.splice(index,1);
  if(currentDoc===doc){
    currentDoc=null;
    if(documents.length)activate(documents[Math.min(index,documents.length-1)]);
    else newDocument();
  }else{refreshBar();remember()}
}
function move(delta){
  const doc=currentDoc,next=doc.index+delta;
  if(!doc.history[next])return;
  snapshot();
  const previous=texts;
  texts={...doc.history[next]};
  doc.index=next;
  const key=keys.find(k=>texts[k]!==previous[k]);
  selectTab(key||tab,true);
  execute();
  editor.focus();
}
$('newDoc').onclick=()=>newDocument();
$('undo').onclick=()=>move(-1);
$('redo').onclick=()=>move(1);
document.addEventListener('keydown',e=>{
  if($('modal').open||e.isComposing||e.altKey||!(e.ctrlKey||e.metaKey))return;
  const key=e.key.toLowerCase();
  if(key!=='z'&&key!=='y')return;
  if(e.target!==editor&&['INPUT','TEXTAREA'].includes(e.target.tagName))return;
  e.preventDefault();move(e.shiftKey||key==='y'?1:-1);
});
function statusStorage(){
  $('autosave').setAttribute('aria-pressed',String(autosave));
  const excluded=ledgerPrivate.has(currentDoc);
  $('saveState').textContent=excluded?ledgerText('Tab privat','Private tab'):autosave?tr('Autosave an'):tr('Autosave aus');
  const label=excluded?ledgerText('Autosave für andere Tabs. Dieser Tab bleibt privat.','Autosave for other tabs. This tab stays private.'):tr('Automatisch lokal speichern');
  $('autosave').setAttribute('aria-label',label);
  $('autosave').title=label;
}
function storageFailure(){
  autosave=false;lastWriteOK=false;statusStorage();
  notify(tr('Autosave angehalten. Sichere unter Speichern den Arbeitsbereich.'));
}
const archiveLimit=32*1024*1024;
function workspaceSnapshot(local){
  snapshot();
  const included=local?documents.filter(doc=>!ledgerPrivate.has(doc)):documents;
  return {index:Math.max(0,included.indexOf(currentDoc)),docs:included.map(doc=>({
    name:doc.name,label:doc.label,tab:doc.tab,view:doc.view,texts:revision(doc),
    ...(local?{dirty:keys.filter(k=>doc.saved[k]!==revision(doc)[k])}:{})
  }))};
}
function decodeWorkspace({index,docs},local){
  if(!Number.isInteger(index)||!Array.isArray(docs)||!docs[index]||docs.length>maxDocuments)throw Error();
  const restored=docs.map(({name,label,tab,view,texts,dirty})=>{
    if(!['file','empty',...Object.keys(data.examples)].includes(name)||typeof label!=='string'||label.length>512||
       !keys.includes(tab)||!['graph','list','trace','tests'].includes(view)||
       (local&&(!Array.isArray(dirty)||dirty.some(key=>!keys.includes(key))))||
       !texts||typeof texts!=='object'||Array.isArray(texts)||Object.keys(texts).length!==keys.length||
       !keys.every(k=>typeof texts[k]==='string'))throw Error();
    const saved=Object.fromEntries(keys.map(k=>[k,local&&dirty.includes(k)?null:texts[k]]));
    return {name,label,tab,view,saved,positions:{},history:[texts],index:0};
  });
  return {restored,index};
}
function installWorkspace({restored,index}){
  currentDoc=null;
  documents.splice(0,documents.length,...restored);
  activate(documents[index]);
}
function importWorkspace(raw){
  let workspace;
  try{
    const archive=JSON.parse(raw);
    if(archive.kernWorkspace!==1)throw Error();
    workspace=decodeWorkspace(archive,false);
  }catch{notify(tr('Ungültige Arbeitsbereichsdatei.'));return}
  const msg=tr('Alle offenen Programme und ihren Verlauf durch die Datei ersetzen?')+
    (autosave?' '+tr('Auch die lokale Sicherung wird ersetzt.'):'');
  if(!confirm(msg))return;
  installWorkspace(workspace);
  if(autosave)persist();
}
function exportWorkspace(){
  try{
    const archive=json({kernWorkspace:1,...workspaceSnapshot(false)});
    if(bytes(archive)>archiveLimit)throw Error();
    if(!save('Kern.workspace.json',archive,undefined,documents))return;
    for(const doc of documents)doc.saved={...revision(doc)};
    saved=currentDoc.saved;
    refreshBar();remember();$('modal').close();
  }catch{show(tr('Arbeitsbereich nicht gespeichert')).append(el('p','',tr('Maximal 32 MiB. Sichere große Programme einzeln.')))}
}
function persist(){
  clearTimeout(persistTimer);
  if(!autosave)return;
  snapshot();
  try{
    const storage=window.localStorage;
    if(storage.getItem(storageKey)!==stored)throw Error('CONFLICT');
    const snapshotData=workspaceSnapshot(true);
    if(!snapshotData.docs.length){
      if(stored!==null)storage.removeItem(storageKey);
      stored=null;lastWriteOK=true;
      return;
    }
    const payload=json({v:1,...snapshotData});
    if(payload.length>4000000)throw Error('LIMIT');
    if(payload!==stored)storage.setItem(storageKey,payload);
    stored=payload;lastWriteOK=true;
  }catch{storageFailure()}
}
function restore(){
  try{
    stored=window.localStorage?.getItem(storageKey)??null;
    if(!stored)return false;
    const snapshot=JSON.parse(stored);
    if(snapshot.v!==1)throw Error();
    const workspace=decodeWorkspace(snapshot,true);
    installWorkspace(workspace);
    autosave=true;lastWriteOK=true;statusStorage();
    return true;
  }catch{storageFailure();return false}
}
$('autosave').onclick=()=>{
  try{
    const storage=window.localStorage;
    if(autosave){
      if(!confirm(tr('Lokale Sicherung löschen und Autosave ausschalten? Offene Programme bleiben erhalten.')))return;
      if(storage.getItem(storageKey)!==stored)throw Error('CONFLICT');
      storage.removeItem(storageKey);stored=null;autosave=false;lastWriteOK=false;
    }else{
      if(documents.some(doc=>ledgerPrivate.has(doc))&&!confirm(ledgerText('Autosave nur für Tabs ohne Ledger aktivieren?','Enable Autosave only for tabs without Ledger?')))return;
      if(!documents.some(doc=>ledgerPrivate.has(doc))&&!confirm(tr('Alle offenen Programme mit Tests, Eingaben, Zustand, simulierten Antworten und Patches dauerhaft in diesem Browser sichern? Auf geteilten Geräten können andere darauf zugreifen.')))return;
      if(storage.getItem(storageKey)&&!confirm(tr('Vorhandene lokale Sicherung überschreiben?')))return;
      stored=storage.getItem(storageKey);
      autosave=true;persist();
    }
    statusStorage();
  }catch{storageFailure()}
};
window.addEventListener('storage',e=>{if(autosave&&(e.key===storageKey||e.key===null))storageFailure()});
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()});
window.addEventListener('beforeunload',e=>{
  if(autosave)persist();
  if(documents.some(doc=>ledgerDirty(doc)||ledgerPrivate.has(doc)&&unsaved(doc))||(!(autosave&&lastWriteOK)&&documents.some(unsaved))){e.preventDefault();e.returnValue=''}
});
function fullscreenStatus(){
  $('expand').setAttribute('aria-pressed',String(!!document.fullscreenElement));
}
document.addEventListener('fullscreenchange',fullscreenStatus);
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  }catch{notify(tr('Vollbild ist in diesem Browser nicht verfügbar.'))}
};
