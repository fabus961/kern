// Standalone exercise. No storage, external scripts, free text or requests.
const $=id=>document.getElementById(id);
let en=new URLSearchParams(location.search).get('lang')==='en';
const t=(de,english)=>en?english:de;
const text=(id,de,english)=>{$(id).textContent=t(de,english)};
const options=(id,list)=>$(id).replaceChildren(...list.map(([k,de,english])=>new Option(t(de,english),k)));
let session,rows,task,started,timer,blob;
const elapsed=()=>(performance.now()-started)/1000;

function show(title,intro,stage,button){
  clearInterval(timer);
  $('time').textContent='';
  $('stage').textContent=stage;
  $('title').textContent=title;
  $('intro').textContent=intro;
  $('next').hidden=!button;
  $('next').textContent=button||'';
  $('work').hidden=$('setup').hidden=$('download').hidden=true;
  $('title').focus();
  window.scrollTo(0,0);
}

function start(){
  if(blob)URL.revokeObjectURL(blob);
  session=null;
  document.documentElement.lang=en?'en':'de';
  document.title=t('Kern · Regeländerungen prüfen','Kern · Review rule changes');
  text('language','EN','DE');
  text('badge','Prüfübung','Review exercise');
  text('privacy','Nur im Tab · Keine Übertragung','In this tab only · No transmission');
  $('language').hidden=false;
  $('experience').required=false;
  $('restart').hidden=true;
  show(t('Würdest du die Änderung freigeben?','Would you approve the change?'),
    t('Prüfe acht erfundene Änderungen in zwei Blöcken. Vor jedem Block kannst du ohne Zeitdruck üben. Danach hast du fünf Minuten pro Aufgabe. Die Übung ist keine Studie. Beim Schließen gehen deine Eingaben verloren.',
      'Review eight fictional changes in two blocks. Practice without a timer before each block. Then take up to five minutes per task. This is a practice run. Closing the tab discards your entries.'),
    t('JavaScript und Kern','JavaScript and Kern'),t('Zur Übung','Start practice'));
  $('setup').hidden=false;
  text('slotLabel','Übungsplatz · bestimmt die Reihenfolge','Practice slot · determines the order');
  options('slot',Array.from({length:8},(_,i)=>[i+1,'Platz '+(i+1),'Slot '+(i+1)]));
  $('next').onclick=()=>{
    session={protocol:data.protocol,seed:data.seed,kind:'synthetic',person:Number($('slot').value),blocks:[],answers:[]};
    rows=data.plan.filter(r=>r.person===session.person);
    $('language').hidden=true;
    exercise(true);
  };
}
function inspect(){
  const result=task.probes[Number($('probe').value)];
  const yes=ok=>ok?t('ja','yes'):t('nein','no');
  $('outcome').textContent=task.upload?
    t('Aufteilen · ','Split · ')+yes(result.split)+t(' · Kein Folgezustand',' · No next state'):
    t('Warnung · ','Warning · ')+yes(result.show)+t(' · Zähler danach · ',' · Next count · ')+(2+Number(result.increment));
}
function exercise(practice){
  const row=rows[session.answers.length];
  const method=row.method;
  task=data.tasks[method][practice?'practice':row.id];
  const n=task.limit,unit=task.upload?' MB':' ms';
  const heading=task.upload?t('Teile Dateien über '+n+' MB auf.','Split files above '+n+' MB.'):
    t('Warne ab '+n+' ms. Zähle nur Überschreitungen.','Warn at '+n+' ms or more. Count only readings above the limit.');
  const stage=t('Block ','Block ')+row.block+' / 2 · '+(practice?t('Übung','Practice'):t('Aufgabe ','Task ')+row.position+' / 4');
  show(heading,practice?t('Wähle einen Wert und prüfe das Ergebnis. Die Übungszeit zählt separat.','Select a value and check the result. Practice time is recorded separately.'):
    t('Prüfe den Vorschlag. Begründe deine Entscheidung.','Check the proposal and give a reason for your decision.'),stage,practice?t('Block starten','Start block'):null);
  $('work').hidden=false;
  $('decision').hidden=practice;
  $('experience').hidden=$('experienceLabel').hidden=!practice;
  $('method').textContent=method==='kern'?t('Kern · Vorschau','Kern · Preview'):t('JavaScript · Vorschlag','JavaScript · Proposal');
  $('code').textContent=task.code;
  text('legend','gt oder > bedeutet größer. ge oder >= schließt den Gleichstand ein.','gt or > means greater than. ge or >= includes equality.');
  $('probeLabel').textContent=task.upload?t('Dateigröße','File size'):t('Mittelwert · Zähler vorher 2','Average · Previous count 2');
  options('probe',task.probes.map(({value},i)=>[i,value+unit,value+unit]));
  $('probe').onchange=inspect;
  $('reset').onclick=()=>{$('probe').selectedIndex=0;inspect()};
  text('reset','Wert zurücksetzen','Reset value');
  inspect();
  text('testCount',task.tests+' von 2 Tests bestanden · '+(n-1)+unit+' und '+(n+1)+unit,
    task.tests+' of 2 tests passed · '+(n-1)+unit+' and '+(n+1)+unit);
  text('experienceLabel','Erfahrung mit dieser Darstellung','Experience with this format');
  options('experience',[['','Bitte wählen','Select'],['new','Neu','New'],['some','Gelegentlich','Occasional'],['regular','Regelmäßig','Regular']]);
  $('experience').required=true;
  $('helped').checked=false;
  text('helpLabel','Technische Hilfe erhalten','Received technical help');
  text('reasonLabel','Begründung','Reason');
  options('reason',[['','Bitte wählen','Select'],
    ['match','Die Regel passt auch am Grenzwert.','The rule also matches at the limit.'],
    ...(task.upload?[['split','Die Aufteilung stimmt am Grenzwert nicht.','Splitting is wrong at the limit.']]:
      [['display','Die Warnung stimmt nicht.','The warning is wrong.'],['count','Der Zähler ändert sich falsch.','The counter changes incorrectly.']]),
    ['other','Anderer Grund','Other reason']]);
  text('message','','');
  text('accept','Freigeben','Approve');
  text('reject','Ablehnen','Reject');
  text('abort','Abbrechen','Skip');
  started=performance.now();
  if(practice){
    $('next').onclick=()=>{
      if(!$('experience').reportValidity())return;
      session.blocks.push({method,seconds:elapsed(),experience:$('experience').value});
      exercise(false);
    };
  }else{
    const tick=()=>{
      const left=Math.ceil(data.deadline-elapsed());
      if(left<=0)return record('abort');
      $('time').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    };
    timer=setInterval(tick,250);
    tick();
  }
}
function record(choice){
  if($('decision').hidden||$('work').hidden)return;
  const seconds=Math.min(data.deadline,elapsed());
  if(seconds>=data.deadline)choice='abort';
  if(choice!=='abort'&&!$('reason').value){
    text('message','Bitte wähle eine Begründung.','Select a reason first.');
    $('reason').focus();
    return;
  }
  const i=session.answers.length;
  session.answers.push({id:rows[i].id,choice,seconds,helped:$('helped').checked,
    reason:choice==='abort'?null:$('reason').value});
  if(i===7){
    show(t('Übung abgeschlossen','Practice complete'),
      t('Alle acht Aufgaben sind erfasst. Du kannst die Übungsdaten für die lokale Auswertung speichern.','All eight tasks are recorded. You can save the practice data for local scoring.'),
      t('Beide Blöcke','Both blocks'));
    blob=URL.createObjectURL(new Blob([JSON.stringify(session)],{type:'application/json'}));
    $('download').href=blob;
    $('download').download='R08-'+session.person+'.json';
    text('download','Übungsdaten speichern','Save practice data');
    text('restart','Neu beginnen','Start over');
    $('restart').hidden=$('download').hidden=false;
    return;
  }
  show(choice==='abort'?t('Aufgabe abgebrochen','Task skipped'):t('Entscheidung erfasst','Decision recorded'),
    t('Die Uhr für die nächste Aufgabe startet erst beim Anzeigen.','The timer starts when the next task appears.'),
    (i+1)+' / 8',i===3?t('Zweite Übung','Second practice'):t('Nächste Aufgabe','Next task'));
  $('next').onclick=()=>exercise(i===3);
}
for(const choice of ['accept','reject','abort'])$(choice).onclick=()=>record(choice);
$('language').onclick=()=>{
  const slot=$('slot').value;
  en=!en;
  start();
  $('slot').value=slot;
};
$('restart').onclick=start;
start();
