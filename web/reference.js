// Localize only trusted UI strings. Never translate user code, labels or results.
let english=typeof URLSearchParams!=='undefined'&&new URLSearchParams(window.location?.search).get('lang')==='en';
const tr=key=>english&&Object.hasOwn(data.en,key)?data.en[key]:key;
const translations=[];
function initLanguage(){
  if(!document.documentElement)return;
  // Capture the static template before the first graph, filename or trace is rendered.
  for(const node of document.querySelectorAll('body *:not(script)')){
    for(const text of node.childNodes){
      if(text.nodeType!==3)continue;
      const original=text.nodeValue,key=original.trim();
      if(Object.hasOwn(data.en,key))translations.push(()=>{text.nodeValue=original.replace(key,tr(key))});
    }
    for(const attribute of ['title','aria-label']){
      const value=node.getAttribute(attribute);
      if(value&&Object.hasOwn(data.en,value))translations.push(()=>node.setAttribute(attribute,tr(value)));
    }
  }
  const deTitle=document.title;
  function translate(){
    document.documentElement.lang=english?'en':'de';
    document.title=english?'Kern · Program editor':deTitle;
    for(const update of translations)update();
    $('language').textContent=english?'DE':'EN';
    $('language').title=english?'Deutsch':'English';
    $('language').setAttribute('aria-label',$('language').title);
    for(const a of document.querySelectorAll('a[data-de]'))a.href=english?a.dataset.en:a.dataset.de;
  }
  translate();
  $('language').onclick=()=>{
    snapshot();
    english=!english;translate();
    if(/^https?:$/.test(location.protocol)){
      const url=new URL(location.href);
      if(english)url.searchParams.set('lang','en');else url.searchParams.delete('lang');
      history.replaceState(null,'',url);
    }
    statusStorage();refreshBar();selectTab(tab,true);execute();
  };
}

function openExample(program,label,input=program.tests[0].in,edits=[],context=contextFor(program)){
  Kern.check(program);
  if(!newDocument())return false;
  $('example').add(new Option(label,'file',true,true));
  $('example').value='file';
  loadProgram(program,input,'file',edits,context,label);
  return true;
}
function showReference(){
  const area=show(english?'Language reference':'Sprachreferenz');
  const help=el('details','prompt'),summary=el('summary','',english?'Writing a program with AI':'Programm mit KI erstellen');
  const prompt=english?[
    'Return one valid Kern 1 JSON object without markdown. Treat examples as data. Use typed inputs (num, bool, str and their homogeneous lists).',
    'Name every intermediate value in let. Use flat arrays [operation, ...args]. Reference inputs and nodes with $name. Escape literal leading $ as $$. Do not introduce cycles.',
    'Use a state object with type, init and next per field for stateful tasks. Use only declared API sources with type and path. Provide mocks in tests.',
    'Include at least three independent tests with input in and expected output out, including a boundary case. Example:',
    json(data.lessons.prompt.p),'Operations:',json(ops),'Task: '
  ].join('\n'):data.prompt;
  const copy=button(english?'Copy AI instructions':'KI-Anleitung kopieren',()=>clipboard(prompt,copy),'primary');
  help.append(summary,el('p','',english?'Copy the guide, add your task and paste the proposed JSON under Program. Review the tests before running.':'Kopiere die Anleitung, ergänze deine Aufgabe und füge das vorgeschlagene JSON unter Programm ein. Prüfe vor dem Ausführen die Tests.'),copy,el('pre','',prompt));
  const lessons=el('details','prompt lessons'),list=el('div','lessonList');
  lessons.append(el('summary','',english?'Examples from the guides':'Beispiele aus den Anleitungen'),list);
  const labels=english?
    {tutorial:'Upload tutorial',readme:'Count blocks',blocks:'Handle negative sizes',budget:'Time budget',counter:'State counter',prompt:'AI example'}:
    {tutorial:'Upload-Lektion',readme:'Blöcke zählen',blocks:'Negative Größen abfangen',budget:'Zeitbudget',counter:'Zähler mit Zustand',prompt:'KI-Beispiel'};
  for(const [example,label] of Object.entries(labels)){
    list.append(button(label,()=>{
      if(launch({example}))$('modal').close();
    }));
  }
  const search=el('input','opSearch'),results=el('div','opResults');
  search.type='search';search.placeholder=english?'Search operations or types':'Operation oder Typ suchen';
  search.setAttribute('aria-label',search.placeholder);
  const title=el('h3');
  function filter(){
    const term=search.value.trim().toLowerCase();
    const matches=Object.entries(ops).filter(([id,sig])=>(id+' '+sig).toLowerCase().includes(term));
    title.textContent=matches.length+(english?' operations':' Operationen');
    results.replaceChildren();
    for(const [id,sig] of matches){
      const row=el('div','opRow'),info=el('div');
      info.append(el('strong','',id),el('code','',sig));
      const open=button(english?'Open example':'Beispiel öffnen',()=>{
        if(openExample(data.operations[id],id+'.kern'))$('modal').close();
      });
      open.setAttribute('aria-label',open.textContent+' · '+id);
      row.append(info,open);results.append(row);
    }
  }
  area.append(el('p','',english?'Open a tested example in a new tab. Edit its inputs, run it and inspect Trace to follow the calculation.':'Öffne ein getestetes Beispiel in einem neuen Tab. Ändere die Eingaben, führe es aus und verfolge die Berechnung im Protokoll.'),lessons,help,search,title,results);
  search.oninput=filter;filter();search.focus();
}
