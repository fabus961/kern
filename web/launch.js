// The site may select a bundled program and supply inputs, never executable code.
// No data is sent back to the parent. Standalone examples work without storage.
function launch({example,operation,input,patch}){
  const op=typeof operation==='string'&&Object.hasOwn(data.operations,operation);
  const known=typeof example==='string'&&Object.hasOwn(data.examples,example);
  if(op===known)throw Error('EXAMPLE');
  const program=op?data.operations[operation]:data.examples[example].p;
  const values=input===undefined?(op?program.tests[0].in:data.examples[example].input):Kern.parse(json(input));
  if(!values||typeof values!=='object'||Array.isArray(values))throw Error('INPUT');
  const mock=known?data.examples[example].mock:undefined;
  Kern.run(program,values,{mock});
  let edits;
  if(patch!==undefined){
    if(example!=='upload'||!['ge','lt'].includes(patch))throw Error('PATCH');
    edits={id:'chunked',was:program.let.chunked,set:patch==='ge'?['ge','$sizeMB',50]:['lt',50,'$sizeMB']};
  }
  if(op)return openExample(program,operation+'.kern',values);
  if(documents.length>=maxDocuments){notify(english?'Close a program first.':'Schließe zuerst ein Programm.');return false}
  if(currentDoc)snapshot();
  currentDoc=null;
  $('example').querySelector('[value="file"]')?.remove();
  $('example').value=example;
  choose(example,values,edits);
  if(edits)selectTab('patch');
  return true;
}
function startEditor(){
  initLanguage();
  const restored=restore();
  const inSite=window.location&&/^https?:$/.test(location.protocol);
  const embedded=inSite&&window.frameElement?.hasAttribute('data-kern-editor');
  const params=typeof URLSearchParams==='undefined'?null:new URLSearchParams(window.location?.search);
  if(!embedded&&(params?.has('example')||params?.has('operation'))){
    try{
      launch({example:params.get('example')??undefined,operation:params.get('operation')??undefined,
        patch:params.get('patch')??undefined});
    }catch{notify(english?'Unknown example.':'Unbekanntes Beispiel.')}
    if(inSite){
      const url=new URL(location.href);
      for(const key of ['example','operation','patch'])url.searchParams.delete(key);
      history.replaceState(null,'',url);
    }
  }
  if(embedded){
    document.body.classList.add('embedded');
    document.body.inert=!restored;
    for(const a of document.querySelectorAll('a[href]'))a.target='_top';
    const parent=window.parent;
    window.addEventListener('message',event=>{
      if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='kern:open:1')return;
      try{
        const {example,operation,input,patch}=event.data;
        const key=json([example,operation,input,patch]);
        const previous=documents.find(doc=>doc.launchKey===key);
        if(previous)activate(previous);
        else if(launch({example,operation,input,patch}))currentDoc.launchKey=key;
      }catch{notify(english?'Check the example inputs.':'Prüfe die Eingaben des Beispiels.')}
      if(!currentDoc)newDocument('sync');
      document.body.inert=false;
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.defaultPrevented||$('modal').open||document.fullscreenElement)return;
      e.preventDefault();
      parent.postMessage({type:'kern:return:1'},location.origin);
    });
    parent.postMessage({type:'kern:ready:1'},location.origin);
    return;
  }
  if(!currentDoc&&!restored)newDocument('sync');
}
startEditor();
