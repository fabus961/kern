const $=id=>document.getElementById(id);
const el=(tag,cls='',text='')=>{
  const x=document.createElement(tag); x.className=cls; x.textContent=text; return x;
};
function button(text,action,cls='outline'){
  const b=el('button',cls,text); b.onclick=action; return b;
}
const json=x=>JSON.stringify(x), bytes=x=>new TextEncoder().encode(x).length;
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const fit=(s,n)=>s.length>n?s.slice(0,n)+'…':s;
const ops=Kern.catalog().ops;
const hints=()=>({
  monitor:tr('Lokale Testdaten. Ausführen zählt einen Lauf. Unter Laufzeit kannst du den Zustand und die Daten ändern.'),
  sync:tr('Modell ohne NAS-Zugriff. Klicke auf die Schalter im Graphen.'),
  upload:tr('Das Beispiel teilt Dateien über 50 MB in Blöcke von 10 MB.'),
  batch:tr('Jeder positive Wert wird in Blöcke von 10 MB aufgeteilt.'),
  latency:tr('Negative Messwerte werden ignoriert. Das Budget gilt für den Mittelwert.'),
  empty:tr('Passe das Programm und seine Eingaben an.')
});
function format(o,n=0){
  const indent='  '.repeat(n), flat=json(o);
  if(o===null||typeof o!=='object'||!Object.keys(o).length)return flat;
  if(Array.isArray(o)&&!o.some(x=>x!==null&&typeof x==='object'))return '['+o.map(json).join(', ')+']';
  const lines=Array.isArray(o)?o.map(x=>format(x,n+1)):Object.entries(o).map(([k,v])=>json(k)+': '+format(v,n+1));
  if(n>0&&flat.length<65&&!lines.some(x=>x.includes('\n'))&&!Array.isArray(o)&&Object.values(o).every(x=>typeof x!=='object'))return '{'+lines.join(', ')+'}';
  return (Array.isArray(o)?'[':'{')+'\n'+indent+'  '+lines.join(',\n'+indent+'  ')+'\n'+indent+(Array.isArray(o)?']':'}');
}
function err(e){
  const messages={JSON:'Invalid JSON',TYPE:'Unexpected type',OP:'Unknown operation',REF:'Unknown reference',CYCLE:'Cyclic dependency',SHAPE:'Invalid structure',LIMIT:'Limit exceeded',INPUT:'Invalid input',STATE:'Invalid state',MOCK:'Invalid mock',BYTECODE:'Invalid bytecode',STALE:'Patch does not match the current version',TEST:'Test failed'};
  const message=english&&e.name==='KernError'?(messages[e.code]||'Check the value at this path'):e.message;
  return [e.code,e.path,e.location&&(tr('Zeile ')+e.location.line+tr(' · Spalte ')+e.location.column),message].filter(Boolean).join(' · ')}
let timer;
function notify(msg){
  clearTimeout(timer);
  $('toast').textContent=msg; $('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,2800);
}
async function clipboard(s,b){
  if(ledgerPrivate.has(currentDoc)&&!confirm(ledgerText('Text aus einem Ledger-Tab unverschlüsselt in die Zwischenablage kopieren?','Copy plain text from a Ledger tab to the clipboard?')))return;
  const fallback=()=>{
    const field=el('textarea');field.value=s;
    field.style.cssText='position:fixed;left:0;top:0;opacity:0';
    ($('modal').open?$('dialogBody'):document.body).append(field);
    field.select();const ok=document.execCommand('copy');field.remove();
    if(!ok)throw Error();
  };
  try{try{await navigator.clipboard.writeText(s)}catch{fallback()}
    if(b){const old=b.textContent;b.textContent=tr('Kopiert');setTimeout(()=>b.textContent=old,1500)}
    else notify(tr('Kopiert'));
  }catch{show(tr('Text zum Kopieren'));const field=el('textarea');field.value=s;$('dialogBody').append(field);field.select()}
}
function save(name,text,type,docs=[currentDoc]){
  if(!confirmPlaintext(docs))return false;
  downloadFile(name,text,type);
  return true;
}
function downloadFile(name,text,type='application/json'){
  const a=el('a'), url=URL.createObjectURL(new Blob([text],{type}));
  a.href=url; a.download=name; document.body.append(a); a.click(); a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function show(title){
  $('modalTitle').textContent=title;$('dialogBody').replaceChildren();if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0;
  return $('dialogBody');
}
$('dismiss').onclick=()=>$('modal').close();
$('guide').onclick=showReference;
const editor=$('codeText');
let tab='program', view='graph', texts={}, last=null, name='sync', dirty=false, saved={};
const sections={program:'Programm',input:'Eingaben',context:'Laufzeit',patch:'Patch'};
function changed(keys=Object.keys(sections)){
  return keys.filter(key=>texts[key]!==saved[key]);
}
let positions={};
function state(msg,cls='',announce=true){
  // When focus moves to the diagnosis it already announces the location.
  $('state').setAttribute('aria-live',announce?'polite':'off');
  $('state').textContent=msg;$('state').className=cls;
}
function syncScroll(){
  $('colors').scrollTop=editor.scrollTop;$('colors').scrollLeft=editor.scrollLeft;$('gutter').scrollTop=editor.scrollTop;
}
function cursor(){
  const s=editor.value.slice(0,editor.selectionStart);
  $('cursor').textContent=tr('Z ')+s.split('\n').length+tr('   Sp ')+(s.length-s.lastIndexOf('\n'));
}
function paint(){
  const src=editor.value;
  $('size').textContent=bytes(src).toLocaleString(tr('de-DE'))+' B';
  if(src.length>120000){
    $('colors').textContent=src+'\n';$('gutter').textContent='';
  }else{
    const lines=src.split('\n').length;
    $('gutter').textContent=Array.from({length:lines},(_,i)=>i+1).join('\n')+'\n';
    const regex=/"(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    let html='',next=0;
    for(const m of src.matchAll(regex)){
      const s=m[0], k=s.slice(1,-1);
      const isKey=src.slice(m.index+s.length,m.index+s.length+12).trimStart().startsWith(':');
      const cls=s[0]!=='"'?'num':isKey?(['kern','in','fn','let','return','out','tests','params','state','api','next','mock','init'].includes(k)?'kw':'ky'):k.startsWith('$')?'ref':Object.hasOwn(ops,k)?'op':'str';
      html+=escapeText(src.slice(next,m.index))+'<span class="'+cls+'">'+escapeText(s)+'</span>';
      next=m.index+s.length;
    }
    $('colors').innerHTML=html+escapeText(src.slice(next))+'\n';
  }
  cursor();syncScroll();
}
function selectTab(key,force=false){
  if(!force) positions[tab]=[editor.scrollTop,editor.scrollLeft,editor.selectionStart];
  tab=key;
  for(const b of $('sources').querySelectorAll('[data-key]')){
    b.classList.toggle('selected',b.dataset.key===key);
    b.setAttribute('aria-pressed',String(b.dataset.key===key));
  }
  editor.value=texts[key];editor.setAttribute('aria-label',({program:tr('Kern-Programm'),input:tr('Eingaben'),context:tr('Zustand und Mock-Daten'),patch:'Patch'})[tab]);
  $('sampleBtn').hidden=tab!=='input';
  $('resetBtn').hidden=tab!=='context';
  $('patchBtn').hidden=tab!=='patch';
  $('size').hidden=tab!=='program';
  const [y,x,s]=positions[key]||[0,0,0];
  editor.setSelectionRange(s,s);editor.scrollTop=y;editor.scrollLeft=x;
  paint();
}
function contextFor(p,sample={}){
  const ctx={};
  if(p.state)ctx.state=sample.state??Object.fromEntries(Object.entries(p.state).map(([k,d])=>[k,d.init]));
  if(p.api)ctx.mock=sample.mock??p.tests?.[0]?.mock??{};
  return ctx;
}
function readContext(){
  const ctx=Kern.parse(texts.context);
  if(!ctx||typeof ctx!=='object'||Array.isArray(ctx)||Object.keys(ctx).some(k=>!['mock','state'].includes(k)))
    throw Error(tr('Unter Laufzeit sind nur state und mock erlaubt.'));
  return ctx;
}
function loadProgram(p,input,id,edits=[],ctx=contextFor(p),label=id,ledgerSession){
  texts={program:format(p),input:format(input),patch:format(edits),context:format(ctx)};positions={};name=id;saved={...texts};dirty=false;
  resetDocument(label);
  if(ledgerSession)ledgerAttach(currentDoc,ledgerSession);
  selectTab('program',true);view='graph';execute();
}
function choose(id,input,patch){
  const ex=data.examples[id]||{p:{kern:1,in:{x:'num'},let:{y:['mul','$x',2]},out:{value:'$y'},tests:[{in:{x:3},out:{value:6}}]},input:{x:3}};
  const patches={
    monitor:{id:'slow',was:['gt','$averageMs','$thresholdMs'],set:['lt','$thresholdMs','$averageMs']},
    sync:{id:'running',was:['and','$jobStarted','$nasOnline'],set:['and','$nasOnline','$jobStarted']},
    upload:{id:'chunked',was:['gt','$sizeMB',50],set:['lt',50,'$sizeMB']},
    batch:{fn:'partCount',id:'positive',was:['max','$mb',0],set:['max',0,'$mb']},
    latency:{id:'over',was:['gt','$average','$budget'],set:['lt','$budget','$average']},
    empty:{id:'y',was:['mul','$x',2],set:['add','$x','$x']}
  };
  loadProgram(ex.p,input??ex.input,id,[patch??patches[id]],contextFor(ex.p,ex));
}
function discard(keys){
  if(!keys&&!ledgerDiscard(currentDoc))return false;
  const pending=changed(keys);
  return !pending.length||confirm(tr('Ungespeicherte Änderungen in ')+pending.map(key=>tr(sections[key])).join(', ')+tr(' verwerfen?'));
}
$('example').onchange=()=>{
  const id=$('example').value;
  if(id==='file'){ $('example').value=name; $('file').click();return }
  if(!discard()){$('example').value=name;return}
  $('example').querySelector('[value="file"]')?.remove();
  choose(id);
};
$('file').onchange=async()=>{
  const target=currentDoc;
  const f=$('file').files[0];if(!f)return;$('file').value='';
  try{
    const binary=/[.]kbc$/i.test(f.name);
    if(f.size>(binary?4194304:archiveLimit))throw Error(tr('Datei ist zu groß'));
    const raw=binary?null:await f.text();
    if(!binary&&(/^\s*\{\s*"kernWorkspace"\s*:/.test(raw)||/[.]workspace(?: \(\d+\))?[.]json$/i.test(f.name))){
      if(target===currentDoc)importWorkspace(raw);
      return;
    }
    if(f.size>4194304)throw Error(tr('Datei ist zu groß'));
    const doc=binary?Kern.decompile(new Uint8Array(await f.arrayBuffer())):Kern.parse(raw);
    const session=doc?.kernSession===1;
    const p=session?doc.program:doc;Kern.check(p);
    const input=(session?doc.input:undefined)??p.tests?.[0]?.in??Object.fromEntries(Object.entries(p.in).map(([k,t])=>[k,t.endsWith('[]')?[]:t==='str'?'':t==='bool'?false:0]));
    if(target!==currentDoc||!discard())return;
    $('example').querySelector('[value="file"]')?.remove();
    $('example').add(new Option(f.name,'file',true,true));loadProgram(p,input,'file',[],session?doc.context:contextFor(p),f.name);
  }catch(e){notify(err(e))}
};
$('load').onclick=()=>$('file').click();
$('saveBtn').onclick=()=>{
  try{
    const area=show(tr('Speichern'));
    area.append(el('p','',tr('Das Programm enthält seine Tests. Die Sitzung sichert zusätzlich Eingaben, Zustand und simulierte Antworten. Den Patch kannst du einzeln als Text sichern.')));
    const controls=el('div','actions');
    controls.append(button(tr('Programm · JSON'),()=>{
      try{
        Kern.check(Kern.parse(texts.program));
        if(!save(name+'.kern.json',texts.program+'\n'))return;
        saved.program=texts.program;remember();$('modal').close();
      }catch(e){show(tr('Programm nicht gespeichert')).append(el('pre','error',err(e)))}
    },'primary'),button(tr('Sitzung · JSON'),()=>{
      try{
        const p=Kern.parse(texts.program);Kern.check(p);
        const session=json({kernSession:1,program:p,input:Kern.parse(texts.input),context:readContext()});
        Kern.parse(session);
        if(!save(name+'.session.json',session))return;
        saved={...texts,patch:saved.patch};remember();$('modal').close();
      }catch(e){show(tr('Sitzung nicht gespeichert')).append(el('pre','error',err(e)))}
    }));
    controls.append(button('Patch · Text',()=>{
      if(!save(name+'.patch.txt',texts.patch,'text/plain'))return;
      saved.patch=texts.patch;remember();$('modal').close();
    }));
    area.append(controls,el('p','workspaceHelp',tr('Der Arbeitsbereich enthält alle offenen Programme, Eingaben, Laufzeitdaten und Patchentwürfe, auch unvollständige Texte. Prüfe den Inhalt vor der Weitergabe.')),button(tr('Arbeitsbereich · JSON'),exportWorkspace,'outline'));
  }catch(e){notify(err(e))}
};
$('copyBtn').onclick=()=>clipboard(editor.value);
$('outCopy').onclick=()=>{if(last)clipboard(json(last.result.out))};
editor.oninput=()=>{
  texts[tab]=editor.value;paint();remember(true);
  if(tab!=='patch'){ dirty=true;state(tr('Änderungen noch nicht ausgeführt'),'changed');$('tip').textContent=tr('Die Anzeige zeigt den letzten Lauf.') }
};
editor.onscroll=syncScroll;editor.onkeyup=cursor;editor.onclick=cursor;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!$('modal').open){e.preventDefault();execute(true)}
});
$('sources').querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>selectTab(b.dataset.key));
$('views').querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{view=b.dataset.key;renderView()});
$('patchBtn').onclick=()=>{
  try{
    const source=texts.program,edits=texts.patch;
    const p=Kern.parse(source),changes=Kern.parse(edits);
    trackLedger(p,{kind:'preview',changes});
    const impact=Kern.previewPatch(p,changes);
    const area=show(impact.tests.failed?tr('Patch abgewiesen'):tr('Patch prüfen'));
    for(const [label,items] of [[tr('Ausgaben'),impact.outputs],[tr('Funktionen'),impact.functions],[tr('Folgezustände'),impact.next]]){
      area.append(el('p','',label+' · '+(items.join(', ')||tr('keine'))));
    }
    area.append(el('p',impact.warning||impact.tests.failed?'error':'',impact.warning?
      tr('Keine Tests vorhanden. Prüfe die Änderung vor der Übernahme.'):
      impact.tests.passed+tr(' Tests bestanden · ')+impact.tests.failed+tr(' fehlgeschlagen')));
    if(!impact.tests.failed)area.append(button(tr('Patch anwenden'),()=>{
      if(source!==texts.program||edits!==texts.patch)return notify(tr('Bitte den Patch erneut prüfen.'));
      trackLedger(p,{kind:'patch',changes});
      texts.program=format(Kern.patch(p,changes));
      $('modal').close();selectTab('program');execute();notify(tr('Patch übernommen'));
    },'primary'));
  }catch(e){show(tr('Patch abgewiesen')).append(el('pre','error',err(e)),el('p','',tr('Dein Programm blieb unverändert.')))}
};
function setInput(input){
  if(dirty){notify(tr('Bitte zuerst die Änderungen ausführen.'));return}
  texts.input=format(input);
  if(tab==='input')selectTab('input',true);
  execute();
}
function editInput(k){
  if(dirty){notify(tr('Bitte zuerst die Änderungen ausführen.'));return}
  const value=last.input[k];
  if(typeof value==='boolean'){setInput({...last.input,[k]:!value});return}
  const area=show(k+' · '+last.shape.inputs[k]),field=el('textarea'), error=el('p','error');
  field.value=json(value);
  area.append(el('p','',tr('Gib einen JSON-Wert ein.')),field,error,button(tr('Übernehmen'),()=>{
    try{
      const input={...last.input,[k]:Kern.parse(field.value)};
      Kern.run(last.p,input,readContext());$('modal').close();setInput(input);
    }catch(e){error.textContent=err(e)}
  },'primary'));
  field.setAttribute('aria-label',k+tr(' als JSON'));field.focus();field.select();
}
function locate(k){
  if(dirty){notify(tr('Bitte zuerst die Änderungen ausführen.'));return}
  selectTab('program');
  const hit=Kern.diagnose(editor.value,{code:'ID',path:'/let/'+k}).location;
  if(hit){
    const from=hit.offset, to=editor.value.indexOf('\n',from);
    editor.focus();editor.setSelectionRange(from,to<0?editor.value.length:to);
    const row=editor.value.slice(0,from).split('\n').length;
    editor.scrollTop=Math.max(0,parseFloat(getComputedStyle(editor).lineHeight)*(row-5));cursor();
  }
}
function drawGraph(){
  if(!last||view!=='graph'||$('graph').hidden)return;
  const g=$('graph'),{shape,result,input,p}=last;
  const combined={...input,...result.sources};
  const all=Object.keys(combined).length+Object.keys(shape.nodes).length;
  g.replaceChildren();
  if(all>150||all===0){
    g.style.width=g.style.height='100%';
    const msg=el('p','',all?tr('Dieser Graph hat mehr als 150 Elemente.'):tr('Das Programm gibt Konstanten aus.'));
    msg.style.padding='30px';g.append(msg);
    if(all)msg.append(button(tr('In der Liste suchen'),()=>{view='list';renderView();$('list').querySelector('input').focus()}));
    return;
  }
  const done=new Map(result.trace.map(x=>[x.id,x.value]));
  const ends=new Set(Object.values(p.out).filter(v=>typeof v==='string'&&v.startsWith('$')).map(v=>v.slice(1)));
  const points=new Map(),layers=[],wired=new Set();
  function add(k,layer,v,deps,op,active,isInput){
    const pt={k,layer,v,deps,op,active,isInput};points.set(k,pt);(layers[layer]??=[]).push(pt);
    deps.forEach(x=>wired.add(x));
  }
  for(const [k,t] of Object.entries(shape.inputs))add(k,0,input[k],[],t,true,true);
  for(const [k,v] of Object.entries(result.sources??{}))add(k,0,v,[],Object.hasOwn(shape.state,k)?'state':'mock',true,true);
  for(const [k,x] of Object.entries(shape.nodes)){
    const layer=x.deps.length?1+Math.max(...x.deps.map(d=>points.get(d).layer)):Number(Object.keys(combined).length>0);
    add(k,layer,done.get(k),x.deps,x.op,done.has(k),false);
  }
  const container=$('pane'),n=layers.length,mobile=container.clientWidth<520;
  const min=mobile?111:140, pad=mobile?12:28, gap=mobile?22:48;
  const maxRows=Math.max(...layers.map(l=>l.length));
  const w=Math.max(container.clientWidth,n*min+2*pad+(n-1)*gap);
  const h=Math.max(container.clientHeight,maxRows*74+64);
  const bw=Math.min(202,Math.floor((w-2*pad-gap*(n-1))/n));
  const dx=n===1?0:(w-pad*2-bw)/(n-1);
  const spacing=Math.min(94,(h-64)/maxRows);
  const centerY=h/2+12;
  g.style.width=w+'px';g.style.height=h+'px';
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+w+' '+h);g.append(svg);
  layers.forEach((list,col)=>{
    const x=n===1?(w-bw)/2:pad+col*dx;
    const label=el('div','column',list[0].isInput?tr('Eingaben'):tr('Ebene ')+(layers[0][0].isInput?col:col+1));
    label.style.left=x+'px';label.style.top=Math.max(12,centerY-(maxRows-1)*spacing/2-64)+'px';g.append(label);
    list.forEach((pt,i)=>{pt.x=x;pt.y=centerY+(i-(list.length-1)/2)*spacing});
  });
  for(const pt of points.values()){
    const {k,x,y,v,active,isInput,op,deps}=pt;
    for(const dep of deps){
      const src=points.get(dep),x1=src.x+bw,m=(x1+x)/2;
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d','M'+x1+' '+src.y+' C'+m+' '+src.y+' '+m+' '+y+' '+x+' '+y);
      path.setAttribute('stroke',active&&src.active?(src.v===false?'#657484':'#548e82'):'#414a58');
      path.setAttribute('stroke-width','1.6');
      if(!src.active||!active)path.setAttribute('stroke-dasharray','4 6');
      svg.append(path);
    }
    const external=isInput&&!Object.hasOwn(input,k);
    const b=button('',()=>external?selectTab('context'):isInput?editInput(k):locate(k),'node'+(isInput?' input':'')+(ends.has(k)?' final':'')+(wired.has(k)?' hasOutput':'')+(deps.length?' hasInput':'')+(active?'':' inactive'));
    b.style.left=x+'px';b.style.top=y-30+'px';b.style.width=bw+'px';
    const row=el('div','row'),value=active?json(v):'–';
    b.title=k+' = '+fit(value,150)+(isInput?tr(' · Eingabe ändern'):' · '+fit(json(p.let[k]),200));
    b.setAttribute('aria-label',b.title);b.dataset.id=k;
    b.append(el('span','label',k),row);row.append(el('span',isInput?'':'op',op));
    if(isInput&&!external&&typeof v==='boolean'){row.append(el('span','switch'+(v?' on':'')));b.setAttribute('aria-pressed',String(v))}
    else row.append(el('span','value'+(v===false||!active?' off':''),fit(value,50)));
    g.append(b);
  }
}
function nodeList(panel){
  const {shape,result,input}=last;
  const values=new Map(result.trace.map(t=>[t.id,t.value]));
  const sources={...input,...result.sources};
  const rows=el('ul','nodeList');
  const ids=[...Object.keys(sources),...Object.keys(shape.nodes)];
  const controls=el('div','listControls'), search=el('input'), count=el('span');
  search.type='search';search.placeholder=tr('ID oder Operation');
  search.setAttribute('aria-label',tr('Nach ID oder Operation suchen'));
  count.setAttribute('role','status');
  let offset=0;
  const size=50, prev=button(tr('Zurück'),()=>page(offset-size)), next=button(tr('Weiter'),()=>page(offset+size));
  const slice=button(tr('Teilprogramm'),()=>$('focus').onclick());
  controls.append(search,count,prev,next,slice);
  const page=start=>{
    const term=search.value.toLowerCase().trim();
    const matches=ids.filter(k=>k.toLowerCase().includes(term)||(Object.hasOwn(shape.nodes,k)&&shape.nodes[k].op.includes(term)));
    offset=Math.max(0,Math.min(start,Math.floor((matches.length-1)/size)*size));
    prev.disabled=!offset;next.disabled=offset+size>=matches.length;
    count.textContent=matches.length?(offset+1)+'–'+Math.min(offset+size,matches.length)+tr(' von ')+matches.length:tr('Keine Treffer');
    rows.replaceChildren();
    for(const k of matches.slice(offset,offset+size)){
      const node=Object.hasOwn(shape.nodes,k)?shape.nodes[k]:null;
      const external=!node&&!Object.hasOwn(input,k);
      const value=node?values.get(k):sources[k];
      const label=node?node.op+(node.fn?' '+node.fn:''):external?tr('Laufzeit'):tr('Eingabe');
      const action=button(k,()=>node?locate(k):external?selectTab('context'):editInput(k));
      const details=el('span','',label+' · '+(value===undefined?tr('übersprungen'):fit(json(value),90)));
      if(node)details.append(el('small','',node.deps.length?tr('Abhängig von ')+node.deps.join(', '):tr('Keine Abhängigkeiten')));
      details.id='node-description-'+k;
      action.setAttribute('aria-describedby',details.id);
      const row=el('li');row.append(action,details);rows.append(row);
    }
  };
  search.oninput=()=>page(0);page(0);
  panel.append(el('h2','',tr('Knoten und Abhängigkeiten')),controls,rows);
}
function renderView(){
  for(const b of $('views').querySelectorAll('[data-key]')){
    b.classList.toggle('selected',b.dataset.key===view);
    b.setAttribute('aria-pressed',String(b.dataset.key===view));
  }
  for(const key of ['graph','trace','tests','list'])$(key).hidden=!last||view!==key;
  $('problem').hidden=!!last;
  if(!last)return;
  const {result,p,checks}=last;
  if(view==='graph')return drawGraph();
  const panel=$(view);panel.replaceChildren();
  if(view==='list')return nodeList(panel);
  if(view==='trace'){
    panel.append(el('h2','',tr('Ausgeführte Knoten im Hauptprogramm')));
    for(const [i,t] of result.trace.entries()){
      const div=el('div','report');
      div.append(el('span','index',String(i+1).padStart(2,'0')),el('strong','',t.id),el('pre','muted',json(p.let[t.id])),el('pre','',json(t.value)));panel.append(div);
    }
    const ids=new Set(result.trace.map(t=>t.id)),skipped=Object.keys(p.let).filter(k=>!ids.has(k));
    if(skipped.length)panel.append(el('p','',tr('Ausgelassen · ')+skipped.join(', ')));
    if(!result.trace.length)panel.append(el('p','',tr('Keine Berechnung nötig.')));
  }else{
    panel.append(el('h2','',checks.results.length?checks.passed+tr(' von ')+checks.results.length+tr(' Tests bestanden'):tr('Keine Tests im Programm')));
    for(const t of checks.results){
      const sample=p.tests[t.index],row=el('div','report');
      row.append(el('strong',t.ok?'':'error',(t.ok?'✓ ':'× ')+(t.index+1)),el('pre','muted',json(sample.in)+'\n→ '+json(sample.out)),button(tr('Laden'),()=>{if(!dirty&&!discard(['input','context']))return;if(!dirty){texts.context=format(contextFor(p,sample));if(tab==='context')selectTab('context',true)}setInput(sample.in);if(!dirty){view='graph';renderView()}}));
      if(!t.ok)row.append(el('pre','error',t.error?err(t.error):tr('Erhalten · ')+json(t.actual)+(t.expectedState?tr(' · Zustand ')+json(t.actualState)+tr(' erwartet ')+json(t.expectedState):'')));
      panel.append(row);
    }
  }
}
function execute(advance=false){
  $('stateLine').hidden=true;$('stateLine').replaceChildren();
  $('outputs').replaceChildren();$('tip').textContent='';$('steps').textContent='';$('score').textContent='–';$('score').className='';
  last=null;
  let stage=tr('Programm');
  try{
    const p=Kern.parse(texts.program),shape=Kern.check(p);
    stage=tr('Eingaben');const input=Kern.parse(texts.input);
    stage=tr('Laufzeit');const ctx=readContext();
    if(advance)trackLedger(p,{kind:'run',input,...ctx});
    stage=tr('Ausführung');const result=Kern.run(p,input,{trace:true,...ctx}),checks=Kern.test(p);
    if(result.state){
      const commit=advance&&!checks.failed;
      if(commit){
        const next=format({...ctx,state:result.state});Kern.parse(next);
        texts.context=next;positions.context=[0,0,0];if(tab==='context')selectTab('context',true);
      }
      $('stateLine').hidden=false;
      $('stateLine').append(el('span','',commit?tr('Übernommen'):tr('Vorschau')));
      for(const [k,v] of Object.entries(result.state)){
        const before=result.sources[k];
        $('stateLine').append(el('strong','',k+'  '+fit(json(before),26)+' → '+fit(json(v),26)));
      }
    }
    last={p,shape,input,result,checks};dirty=false;
    for(const [k,value] of Object.entries(result.out)){
      const box=el('div','result');box.append(el('span','',k),el('b',value===false?'no':'',json(value)));$('outputs').append(box);
    }
    $('tip').textContent=texts.program!==saved.program||name==='file'?tr('Klicke auf eine Eingabe oder öffne das Teilprogramm einer Ausgabe.'):hints()[name]||hints().empty;
    $('steps').textContent=result.steps+(result.steps===1?tr(' Schritt'):tr(' Schritte'));
    $('score').textContent=checks.passed+'/'+checks.results.length;
    $('score').className=checks.failed?'bad':'';
    state(checks.failed?tr('Programm ausgeführt · Tests fehlgeschlagen'):tr('✓ Ausgeführt · ')+Object.keys(shape.nodes).length+tr(' Knoten'),checks.failed?'error':'');
  }catch(e){
    if(stage===tr('Programm')||e.path?.includes('/let/'))e=Kern.diagnose(texts.program,e);
    const diagnostic=err(e);
    $('problem').setAttribute('aria-label',stage+' · '+diagnostic);
    $('problem').textContent=stage+'\n\n'+diagnostic;
    if(e.location&&stage===tr('Programm')){
      const source=texts.program;
      const go=button(tr('Zur Fehlerstelle'),()=>{
        if(texts.program!==source)return notify(tr('Bitte erneut ausführen.'));
        selectTab('program');editor.focus();editor.setSelectionRange(e.location.offset,e.location.offset+1);
        editor.scrollTop=Math.max(0,(e.location.line-4)*parseFloat(getComputedStyle(editor).lineHeight));cursor();
      });
      $('problem').append(go);
    }
    $('tip').textContent=tr('Korrigiere das Programm oder die Eingaben und führe es erneut aus.');
    const where=e.location?tr(' · Zeile ')+e.location.line+tr(' · Spalte ')+e.location.column:'';
    state(tr('Fehler · ')+stage+where,'error',!advance||document.activeElement===$('problem'));
  }
  $('focus').disabled=$('outCopy').disabled=!last;
  renderView();
  remember();
  if(!last&&advance)$('problem').focus();
}
$('sampleBtn').onclick=()=>{
  try{
    const p=Kern.parse(texts.program);Kern.check(p);
    if(!p.tests?.length)throw Error(tr('Das Programm enthält keine Testwerte.'));
    if(!discard(['input','context']))return;
    texts.context=format(contextFor(p,p.tests[0]));texts.input=format(p.tests[0].in);positions.input=[0,0,0];selectTab('input',true);execute();
  }catch(e){notify(err(e))}
};
$('runBtn').onclick=()=>{execute(true);if(last)notify(tr('Ausgeführt · ')+last.result.steps+tr(' Schritte'))};
$('resetBtn').onclick=()=>{
  try{
    const p=Kern.parse(texts.program);Kern.check(p);
    if(!discard(['context']))return;
    texts.context=format(contextFor(p));positions.context=[0,0,0];selectTab('context',true);execute();
  }catch(e){notify(err(e))}
};
$('binary').onclick=()=>{
  try{
    const p=Kern.parse(texts.program), report=Kern.test(p);
    if(report.failed)throw Error(tr('Vor dem Export zuerst die Tests korrigieren.'));
    const bin=Kern.compile(p),info=Kern.disassemble(bin);
    const area=show('Bytecode · KERN 01');
    const raw=bytes(json({...p,tests:undefined}));
    area.append(el('p','',bin.length+tr(' Byte kompiliert · ')+raw+tr(' Byte kompaktes JSON ohne Tests. Prüfe Literale, API-Pfade und Startwerte vor der Weitergabe. Tests, Sitzungswerte und Dienstkonfiguration fehlen.')));
    area.append(button(tr('Bytecode speichern'),()=>save(name+'.kbc',bin,'application/octet-stream'),'primary'));
    const address=n=>n<0?'#'+(-1-n):'r'+n;
    const listing=lines=>lines.map(x=>'r'+x.register+'  '+x.op.padEnd(8)+(x.function?x.function+' ':'')+x.args.map(address).join('  ')+'    '+x.id).join('\n');
    const caption=tr('r = Register · # = Konstante');
    const sources=[...info.inputs,...info.state,...info.api].map(([k],i)=>'r'+i+'  '+k).join('\n');
    const pool=info.constants.map((v,i)=>'#'+i+'  '+fit(json(v),100)).join('\n');
    area.append(el('pre','',[caption,sources,pool,listing(info.code),...info.functions.map(f=>f.name+'\n'+listing(f.code))].filter(Boolean).join('\n\n')));
  }catch(e){show(tr('Bytecode nicht erstellt')).append(el('pre','error',err(e)))}
};
$('focus').onclick=()=>{
  if(!last||dirty){notify(tr('Bitte zuerst die Änderungen ausführen.'));return}
  const area=show(tr('Teilprogramm für eine Ausgabe'));
  const select=el('select');select.setAttribute('aria-label',tr('Ausgabe'));
  for(const k of Object.keys(last.p.out))select.add(new Option(k,k));
  const stats=el('p'),code=el('pre'),actions=el('div','actions');
  const omit=el('input');omit.type='checkbox';
  const label=el('label');label.append(omit,el('span','',tr(' Tests und deren Rohantworten weglassen')));
  area.append(select,stats,code,actions,label);
  const update=()=>{
    const k=select.value,p=Kern.slice(last.p,k);
    if(omit.checked)delete p.tests;
    const text=json(p),full=json(last.p);
    stats.textContent=Object.keys(p.let).length+tr(' von ')+Object.keys(last.p.let).length+tr(' Hauptknoten · ')+bytes(text)+tr(' statt ')+bytes(full)+tr(' Bytes (kompaktes JSON). Prüfe Literale und Startwerte vor der Weitergabe. ')+(p.tests?.length?tr('Tests können vollständige Mock-Antworten enthalten, auch im KI-Prompt.'):tr('Der Ausschnitt enthält keine Tests.'));
    code.textContent=format(p);
    const task=(english?'Edit the following Kern 1 slice of a larger program. Return only a JSON array of replacements of existing let nodes, e.g. [{"id":"name","was":["op","$x",1],"set":["op","$x",2]}]. Optional fn names a function. Keep arrays flat. A string starting with $ names a source or node. Preserve all tests and other outputs. Return [] if impossible. Available signatures: ':'Bearbeite die folgende Kern-1-Teilansicht. Sie stammt aus einem größeren Programm. Antworte nur mit einer JSON-Liste von Änderungen an vorhandenen let-Knoten im Format [{"id":"name","was":["op","$x",1],"set":["op","$x",2]}]. Optional fn als Funktionsname. Die Arrays sind flach, "$id" verweist auf einen Eingang oder Knoten, andere Strings sind Literale. Bewahre die Tests und alle anderen Ausgaben. Für unmögliche Änderungen antworte []. Zulässige Operationen samt Signaturen: ')+json(ops)+'.\n'+text+(english?'\nTask: ':'\nAufgabe: ');
    const copy=button(tr('JSON kopieren'),()=>clipboard(text,copy),'primary');
    const ai=button(tr('KI-Prompt kopieren'),()=>clipboard(task,ai));
    actions.replaceChildren(copy,ai,button(tr('Speichern'),()=>save(k+'.kern.json',format(p)+'\n')));
  };
  select.onchange=omit.onchange=update;update();
};
new ResizeObserver(()=>{drawGraph();syncScroll()}).observe($('pane'));
