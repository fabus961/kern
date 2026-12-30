import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,packet} from '../tools/study/cohort.mjs';
import {validate} from '../tools/study/protocol.mjs';
import {tasks} from '../tools/study/fixtures.mjs';
import {tasks as pilot} from '../tools/study/tasks.mjs';

const study=()=>({protocol:'S1',kind:'synthetic',author:'example',reviewer:'check',seed:42,
  repeats:3,model:'fixture',digest:'0'.repeat(64),tasks:[{
    id:'unit',family:'count',group:'one',goal:'Count items in a list of words.',
    inputs:{words:'str[]'},initial:{},cases:[[],['TEST_ONLY']].map(words=>({
      input:{words},out:{value:words.length},next:{},mock:{}
    }))
  }]});

test('S1 · Planung zählt Gruppen unabhängig von Varianten und Wiederholungen',async()=>{
  const data=study(),first=data.tasks[0];
  data.tasks.push({...first,id:'variation'},{...first,id:'other',group:'two'});
  const report=await plan(data);
  assert.equal(report.requiredGroups,2952);
  assert.equal(report.count,18);
  const [comparison]=report.comparisons;
  assert.equal(comparison.groups,2);
  assert.equal(comparison.pairs,9);
  assert.equal(comparison.missingGroups,2950);
  assert.ok(Math.abs(comparison.halfWidth-Math.sqrt(Math.log(40)))<1e-10);
  assert.doesNotMatch(JSON.stringify(report),/TEST_ONLY|variation|fixture|Count items/);
  const unreviewed={...data,kind:'independent'};
  await assert.rejects(plan(unreviewed),/review/);
  await assert.rejects(plan(unreviewed,packet(unreviewed)),/review/);
});
test('S1 · ungültige Werte, Zustandsfelder und Prüfkennzeichen vor dem Start ablehnen',()=>{
  for(const change of [
    t=>t.cases[0].input.words=[3],t=>t.cases[1].input={words:[],other:true},
    t=>t.cases[1].out={different:0},t=>t.cases[0].next={extra:1},
    t=>t.sliceApproved='false',t=>t.target='value'
  ]){
    const data=study();change(data.tasks[0]);
    assert.throws(()=>validate(data));
  }
});
test('S1 · veröffentlichte Aufgaben bleiben auch unter neuer Kennung ausgeschlossen',()=>{
  for(const task of tasks){
    const data={...study(),kind:'independent',tasks:[{...task,id:'renamed',goal:'Other words'}]};
    assert.throws(()=>validate(data),/Published task/);
  }
  for(const task of pilot){
    const data={...study(),kind:'independent'};
    data.tasks[0].goal='  '+task.goal.toUpperCase();
    assert.throws(()=>validate(data),/Published task/);
  }
});
