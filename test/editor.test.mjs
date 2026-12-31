import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {parse,run} from '../src/kern.mjs';
// Unit test for our own assembled editor logic. No DOM engine, layout or browser I/O.
const html=readFileSync(new URL('../Kern.html',import.meta.url),'utf8');
const script=html.split('<script>')[1].split('</script>')[0];

class Stub {
  constructor(key='') {
    Object.assign(this,{children:[],dataset:{key},style:{},classList:{toggle(){}},clientWidth:790,clientHeight:545,
      scrollTop:0,scrollLeft:0,textContent:'',value:'',selectionStart:0,hidden:false,open:false});
  }
  setSelectionRange(pos){this.selectionStart=pos}
  setAttribute(){}
  focus(){}
  addEventListener(){}
  add(a){this.append(a);if(!this.value)this.value=a.value}
  showModal(){this.open=true}
  close(){this.open=false}
  querySelectorAll(){return this.children}
  querySelector(){return null}
  append(...a){this.children.push(...a)}
  replaceChildren(...a){this.children=a}
}
function start(copies=[],confirm=()=>true,window={addEventListener(){}}) {
  const ui=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],new Stub()]));
  ui.sources.append(...['program','input','patch','context'].map(k=>new Stub(k)));
  ui.views.append(...['graph','trace','tests','list'].map(k=>new Stub(k)));
  const document={
    getElementById(id){assert.ok(ui[id],id);return ui[id]},
    createElement(){return new Stub()},createElementNS(){return new Stub()},addEventListener(){}
  };
  runInNewContext(script,{
    navigator:{clipboard:{writeText:s=>copies.push(s)}},structuredClone, TextEncoder, TextDecoder, document,window,URLSearchParams,location:window.location,
    ResizeObserver:class{observe(){}},Option:class{constructor(_,v){this.value=v}},
    confirm,clearTimeout(){},setTimeout(){},getComputedStyle(){return {lineHeight:20}}
  });
  return ui;
}
test('Editorlogik · Beispiel wechseln, Eingaben umschalten, Teilprogramm erzeugen',()=>{
  const ui=start();
  assert.equal(ui.score.textContent,'5/5');
  const output=()=>ui.outputs.children.map(c=>c.children[1].textContent);
  assert.deepEqual(output(),['true','false']);
  const toggle=k=>ui.graph.children.find(n=>n.dataset.id===k).onclick();
  toggle('pcOn');toggle('browserOpen');
  assert.deepEqual(output(),['true','true']);
  toggle('internet');
  assert.deepEqual(output(),['false','true']);
  ui.focus.onclick();
  const part=parse(ui.dialogBody.children[2].textContent);
  assert.equal(run(part,{jobStarted:true,nasOnline:true,internet:false}).out.canContinue,false);
  ui.dismiss.onclick();
  for(const [name,score] of [['batch','4/4'],['latency','3/3'],['monitor','4/4'],['upload','6/6'],['empty','1/1'],['sync','5/5']]){
    ui.example.value=name;ui.example.onchange();
    assert.equal(ui.score.textContent,score);
    ui.views.children[1].onclick();
    assert.ok(ui.trace.children.length>1);
    ui.views.children[2].onclick();
    assert.equal(ui.tests.children.length,Number(score[0])+1);
    ui.views.children[0].onclick();
    ui.sources.children[2].onclick();ui.patchBtn.onclick();
    assert.equal(ui.modalTitle.textContent,'Patch prüfen');
    ui.dialogBody.children.at(-1).onclick();
    assert.equal(ui.modal.open,false);
    assert.equal(ui.score.textContent,score);
  }
});
test('Editorlogik · Eingaben aus Test übernehmen und defekten Patch verwerfen',()=>{
  const ui=start();
  const write=s=>{ui.codeText.value=s;ui.codeText.oninput()};
  write('{"kern":1,"in":{"x":"num"},"let":{"a":["mul","$x",3]},"out":{"answer":"$a"},"tests":[{"in":{"x":14},"out":{"answer":42}}]}');
  ui.sources.children[1].onclick();
  ui.sampleBtn.onclick();assert.equal(ui.score.textContent,'1/1');
  assert.equal(ui.outputs.children[0].children[1].textContent,'42');
  ui.sources.children[2].onclick();
  write('[{"id":"a","was":["mul","$x",3],"set":["add","$x",3]}]');
  ui.patchBtn.onclick();assert.equal(ui.modalTitle.textContent,'Patch abgewiesen');
  ui.dismiss.onclick();ui.sources.children[0].onclick();
  assert.equal(parse(ui.codeText.value).let.a[0],'mul');
  write('{');ui.runBtn.onclick();assert.equal(ui.problem.hidden,false);
  assert.equal(ui.outputs.children.length,0);
});

test('Editorlogik · Vorschau speichert nie, Ausführen übernimmt Zustand, Reset und Bytecode-Ansicht',()=>{
  const ui=start();
  ui.example.value='monitor';ui.example.onchange();
  assert.equal(ui.score.textContent,'4/4');
  ui.sources.children[3].onclick();
  const read=()=>parse(ui.codeText.value);
  assert.deepEqual(read().state,{runs:0,alerts:0});
  ui.runBtn.onclick();ui.runBtn.onclick();
  assert.deepEqual(read().state,{runs:2,alerts:2});
  const bad=read();bad.mock.samples.data.values=['text'];
  ui.codeText.value=JSON.stringify(bad);ui.codeText.oninput();ui.runBtn.onclick();
  assert.equal(ui.problem.hidden,false);
  assert.deepEqual(read().state,{runs:2,alerts:2});
  ui.resetBtn.onclick();assert.deepEqual(read().state,{runs:0,alerts:0});
  ui.binary.onclick();
  assert.equal(ui.modalTitle.textContent,'Bytecode · KERN 01');
  assert.match(ui.dialogBody.children[2].textContent,/nextAlerts/);
});

test('K-05 · Teilprogramm und KI-Prompt ohne rohe Testdaten kopieren', async()=>{
  const copies=[],ui=start(copies);
  ui.example.value='monitor';ui.example.onchange();
  const p=parse(ui.codeText.value);
  p.tests[0].mock.samples.extra='RAW_TEST_MARKER';
  ui.codeText.value=JSON.stringify(p);ui.codeText.oninput();ui.runBtn.onclick();
  ui.focus.onclick();
  const [,stats,code,actions,label]=ui.dialogBody.children;
  assert.match(stats.textContent,/Mock-Antworten/);
  await actions.children[1].onclick();
  assert.match(copies.pop(),/RAW_TEST_MARKER/);
  const omit=label.children[0];omit.checked=true;omit.onchange();
  assert.equal(parse(code.textContent).tests,undefined);
  for(const action of actions.children.slice(0,2)){
    await action.onclick();
    assert.doesNotMatch(copies.pop(),/RAW_TEST_MARKER/);
  }
  assert.match(ui.codeText.value,/RAW_TEST_MARKER/);
});

test('K-09 · Editor zeigt den gleichen Knoten und Pfad wie die CLI',()=>{
  const ui=start();
  ui.codeText.value=readFileSync(new URL('./fixtures/diagnostic.json',import.meta.url),'utf8');
  ui.codeText.oninput();ui.runBtn.onclick();
  assert.match(ui.state.textContent,/Zeile 2 · Spalte 21/);
  assert.match(ui.problem.textContent,/TYPE · \/let\/x\/1 · Zeile 2 · Spalte 21/);
});

test('K-10 · Liste nennt Abhängigkeiten und führt zum Knoten',()=>{
  const ui=start();
  ui.views.children[3].onclick();
  const rows=ui.list.children[2].children;
  const row=rows.find(r=>r.children[0].textContent==='running');
  assert.match(row.children[1].children[0].textContent,/jobStarted, nasOnline/);
  row.children[0].onclick();
  assert.ok(ui.codeText.value.slice(ui.codeText.selectionStart).startsWith('"running"'));
});

test('K-11 · Seiten begrenzen die Liste, die Suche umfasst den ganzen Graphen',()=>{
  const ui=start(), p=parse(ui.codeText.value);
  for(let i=0;i<151;i++)p.let['n'+i]=['round',i];
  ui.codeText.value=JSON.stringify(p);ui.codeText.oninput();ui.runBtn.onclick();
  ui.views.children[3].onclick();
  const [,controls,rows]=ui.list.children;
  assert.equal(rows.children.length,50);
  const [filter,count,prev,next,slice]=controls.children;
  assert.equal(prev.disabled,true);
  next.onclick();assert.match(count.textContent,/51–100/);
  filter.value='N150';filter.oninput();
  assert.equal(rows.children.length,1);
  assert.equal(rows.children[0].children[0].textContent,'n150');
  filter.value='round';filter.oninput();
  assert.match(count.textContent,/von 151/);
  slice.onclick();assert.equal(ui.modal.open,true);
});

test('K-12 · Patch ohne Tests warnt vor der Übernahme',()=>{
  const ui=start(),p=parse(ui.codeText.value);
  delete p.tests;
  ui.codeText.value=JSON.stringify(p);ui.codeText.oninput();
  ui.sources.children[2].onclick();ui.patchBtn.onclick();
  assert.match(ui.dialogBody.children.at(-2).textContent,/Keine Tests/);
  ui.dismiss.onclick();ui.sources.children[0].onclick();
  assert.deepEqual(parse(ui.codeText.value),p);
});

test('K-10 · Ungesicherte Werte, Entwürfe und Folgezustände bleiben bei Abbruch erhalten',()=>{
  let prompts=0,leave;
  const ui=start([],()=>{prompts++;return false},{addEventListener(name,fn){if(name==='beforeunload')leave=fn}});
  const change=id=>{ui.example.value=id;ui.example.onchange()};
  const guarded=()=>{let blocked=false;leave({preventDefault(){blocked=true}});return blocked};
  for(const index of [1,2,3]){
    ui.sources.children[index].onclick();
    const before=ui.codeText.value;
    ui.codeText.value+=' ';ui.codeText.oninput();
    assert.ok(guarded());
    change('monitor');assert.equal(ui.example.value,'sync');
    ui.codeText.value=before;ui.codeText.oninput();
    assert.ok(!guarded());
  }
  change('monitor');assert.equal(prompts,3);
  assert.ok(!guarded());
  ui.runBtn.onclick();assert.ok(guarded());
  ui.sources.children[3].onclick();
  ui.resetBtn.onclick();change('sync');
  assert.equal(prompts,5);
  assert.equal(parse(ui.codeText.value).state.runs,1);
  assert.equal(ui.example.value,'monitor');
});

test('Editor · getrennte Entwürfe, Verlauf und Zustände pro Programm',()=>{
  const ui=start();
  ui.example.value='monitor';ui.example.onchange();
  ui.runBtn.onclick();ui.runBtn.onclick();
  ui.undo.onclick();
  assert.equal(parse(ui.codeText.value).state.runs,1);
  ui.newDoc.onclick();
  assert.equal(ui.documents.children.length,2);
  assert.equal(ui.undo.disabled,true);
  ui.codeText.value='{';ui.codeText.oninput();
  ui.documents.children[0].children[0].onclick();
  assert.equal(parse(ui.codeText.value).state.runs,1);
  ui.redo.onclick();assert.equal(parse(ui.codeText.value).state.runs,2);
  ui.documents.children[1].children[0].onclick();
  assert.equal(ui.codeText.value,'{');
  ui.undo.onclick();assert.equal(parse(ui.codeText.value).kern,1);
  ui.codeText.value='[]';ui.codeText.oninput();
  assert.equal(ui.redo.disabled,true);
});

test('Editor · Autosave nur nach Zustimmung, Konflikte erhalten fremde Daten',()=>{
  const store=new Map(),events={};
  const window={addEventListener(k,f){events[k]=f},localStorage:{
    getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)
  }};
  const ui=start([],()=>true,window);
  ui.newDoc.onclick();ui.codeText.value='{';ui.codeText.oninput();
  events.pagehide();assert.equal(store.size,0);
  ui.autosave.onclick();
  const key='kern.workspace.1';
  assert.equal(JSON.parse(store.get(key)).docs.length,2);
  const reopened=start([],()=>true,window);
  assert.equal(reopened.codeText.value,'{');
  assert.equal(reopened.undo.disabled,true);
  store.set(key,'SYNTHETIC_OTHER_WINDOW');
  events.pagehide();
  assert.equal(store.get(key),'SYNTHETIC_OTHER_WINDOW');
  assert.equal(reopened.saveState.textContent,'Autosave aus');
  assert.doesNotThrow(()=>start([],()=>true,window));
  assert.equal(store.get(key),'SYNTHETIC_OTHER_WINDOW');
});

function openLink(search){
  return start([],()=>true,{addEventListener(){},location:{protocol:'file:',search}});
}
test('Editorlinks · alle Operationen öffnen ihr Programm mit den tatsächlichen Testwerten',()=>{
  const programs=parse(readFileSync(new URL('../examples/operations.json',import.meta.url),'utf8'));
  for(const [operation,program] of Object.entries(programs)){
    const ui=openLink('?operation='+operation);
    assert.deepEqual(parse(ui.codeText.value),program,operation);
    ui.sources.children[1].onclick();
    assert.deepEqual(parse(ui.codeText.value),program.tests[0].in,operation);
  }
});
test('Editorlinks · Patch nur als Vorschau, keine Übernahme beliebiger URL-Daten',()=>{
  const ui=openLink('?example=upload&patch=ge&input=100');
  assert.equal(parse(ui.codeText.value)[0].set[0],'ge');
  ui.sources.children[0].onclick();
  assert.equal(parse(ui.codeText.value).let.chunked[0],'gt');
  ui.sources.children[1].onclick();
  assert.deepEqual(parse(ui.codeText.value),parse(readFileSync(new URL('../examples/upload.input.json',import.meta.url),'utf8')));
  const shifted=openLink('?example=upload&patch=shift');
  assert.deepEqual(parse(shifted.codeText.value)[0].set,['gt','$sizeMB',50.5]);
  shifted.patchBtn.onclick();
  assert.equal(shifted.modalTitle.textContent,'Patch abgewiesen');
  for(const invalid of ['?example=upload&patch=constructor','?operation=constructor','?example=upload&patch=inject','?operation=gt&example=batch']){
    assert.equal(openLink(invalid).example.value,'sync');
  }
});

test('Alle vollständigen Handbuchprogramme entsprechen den aufrufbaren Beispielen',()=>{
  const examples=parse(readFileSync(new URL('../web/lessons.json',import.meta.url),'utf8'));
  const sources={'README.md':['readme'],'docs/ai/prompt.md':['prompt'],
    'docs/users/language.md':['blocks','budget'],'docs/users/services.md':['counter']};
  for(const [path,names] of Object.entries(sources)){
    const md=readFileSync(new URL('../'+path,import.meta.url),'utf8');
    const programs=[...md.matchAll(/^```(?:json|kern)\n([\s\S]+?)\n```/gm)]
      .map(m=>parse(m[1])).filter(p=>p.kern===1);
    assert.deepEqual(programs,names.map(name=>examples[name].p),path);
  }
  for(const [name,{p,input}] of Object.entries(examples)){
    const ui=openLink('?example='+name);
    assert.deepEqual(parse(ui.codeText.value),p,name);
    assert.equal(ui.score.textContent,p.tests.length+'/'+p.tests.length);
    ui.sources.children[1].onclick();
    assert.deepEqual(parse(ui.codeText.value),input);
    assert.deepEqual(ui.outputs.children.map(c=>c.children[1].textContent),
      Object.values(run(p,input).out).map(x=>JSON.stringify(x)));
  }
  const ui=openLink('?example=tutorial&patch=ge');
  assert.equal(parse(ui.codeText.value)[0].set[0],'ge');
  ui.patchBtn.onclick();
  assert.equal(ui.modalTitle.textContent,'Patch abgewiesen');
});

test('K-22 · Arbeitsbereich erst nach vollständiger Prüfung und Bestätigung ersetzen',async()=>{
  let accept=false,prompts=0;
  const ui=start([],()=>{prompts++;return accept});
  const read=async value=>{
    const raw=JSON.stringify(value);
    ui.file.files=[{name:'Kern.workspace.json',size:raw.length,text:async()=>raw}];
    await ui.file.onchange();
  };
  const doc={name:'file',label:'sample.kern',tab:'patch',view:'graph',
    texts:{program:'{',input:'123',context:'{}',patch:'['}};
  const archive={kernWorkspace:1,index:1,docs:[{...doc,tab:'program'},doc]};
  ui.codeText.value='working copy';ui.codeText.oninput();
  for(const broken of [{index:2},{kernWorkspace:2},{docs:[doc,{...doc,texts:{}}]},
      {docs:Array(13).fill(doc)},{docs:[doc,{...doc,tab:'other'}]}]){
    await read({...archive,...broken});
    assert.equal(ui.codeText.value,'working copy');
    assert.equal(ui.documents.children.length,1);
    assert.equal(ui.toast.textContent,'Ungültige Arbeitsbereichsdatei.');
  }
  assert.equal(prompts,0);
  await read(archive);assert.equal(prompts,1);
  assert.equal(ui.codeText.value,'working copy');
  accept=true;await read(archive);assert.equal(prompts,2);
  assert.equal(ui.documents.children.length,2);
  assert.equal(ui.codeText.value,'[');
  assert.equal(ui.undo.disabled,true);
  ui.documents.children[0].children[0].onclick();
  assert.equal(ui.codeText.value,'{');
});
test('K-22 · Speicherfehler lassen den letzten gesicherten Stand und die Eingabe bestehen',()=>{
  let data,full=false;
  const events={},window={addEventListener(k,f){events[k]=f},
    localStorage:{getItem:()=>data??null,setItem:(key,v)=>{if(full)throw Error('QUOTA');data=v}}};
  const ui=start([],()=>true,window);
  ui.autosave.onclick();
  const first=data;
  full=true;
  ui.codeText.value='{';ui.codeText.oninput();events.pagehide();
  assert.equal(ui.saveState.textContent,'Autosave aus');
  assert.equal(ui.codeText.value,'{');
  assert.equal(data,first);
  let protectedDraft=false;
  events.beforeunload({preventDefault(){protectedDraft=true}});
  assert.equal(protectedDraft,true);
});

test('Playground lessons · full cartons, support priority and typed short-circuit paths',()=>{
  const {stock,support}=parse(readFileSync(new URL('../web/lessons.json',import.meta.url),'utf8'));
  for(const [onHand,expected] of [[57,0],[56,12],[45,12],[44,24],[0,60]]){
    assert.equal(run(stock.p,{...stock.input,onHand}).out.orderUnits,expected);
  }
  const route=workaround=>run(support.p,{affected:10,minutes:30,workaround},{trace:true});
  assert.deepEqual(route(false).out,{pageOnCall:true,queue:'onCall'});
  assert.equal(route(false).trace.some(row=>row.id==='normalRoute'),false);
  assert.deepEqual(route(true).out,{pageOnCall:false,queue:'teamLead'});
  assert.throws(()=>route('false'),{code:'TYPE'});
});

test('L-12 · the editor policy pins its one generated script and disallows connections',()=>{
  const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)]
  assert.equal(scripts.length,1)
  const digest=createHash('sha256').update(scripts[0][1]).digest('base64')
  assert.ok(html.includes("script-src 'sha256-"+digest+"';"))
  assert.ok(html.includes("script-src-attr 'none';"))
  assert.ok(html.includes("connect-src 'none';"))
  assert.ok(!html.includes("script-src 'unsafe-inline'"))
})
