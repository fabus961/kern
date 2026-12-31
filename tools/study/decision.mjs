// R-12. Rehearse decision branches without accepting files, grants or personal data.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {demo} from './needs.mjs';
import {matrix} from './compare.mjs';
import {assess,simulate} from './reviews.mjs';
import {summarize,rehearse} from './arms.mjs';
import {account,simulate as attempts} from './feasibility.mjs';
import {project,exampleLog} from './operations.mjs';

export function branch({safe,need,simpler,review,model,paysBack}){
  if(safe!==true)return 'stop';
  if(need===false||simpler===true)return 'maintain';
  if(need!==true||simpler!==false)return 'unresolved';
  if(model===true&&paysBack===false)return 'withhold-adoption';
  if(review===true&&(model===false||model===null))return 'test-preview-only';
  if(review===true&&model===true&&paysBack===true)return 'consider-reversible-trial';
  return 'unresolved';
}

export async function dryRun(){
  const {crossTeam,singleTeam}=demo();
  const alternatives=await matrix();
  const seed=1931,rows=simulate(seed);
  const review=assess(seed,rows);
  const unsafe=assess(seed,rows.map(r=>({...r,choice:'accept'})));
  const incomplete=assess(seed,rows.slice(8));
  const search=summarize(await rehearse());
  assert.ok(Object.values(search.byArm).every(a=>a.successful===2),'Unexpected fixed-response failure');
  const accounting=account(attempts());
  const operating=project(exampleLog());
  const [low,typical,high]=operating.projections;
  const settings=alternatives.rows.filter(r=>r.method==='config'&&r.restored);
  const controls={need:[crossTeam.threshold,singleTeam.threshold],settings:settings.length,
    review:[review.signal,unsafe.signal,incomplete.signal],critical:unsafe.totals.kern.critical,
    inputBytes:[search.byArm.B.inputBytes,search.byArm.F.inputBytes],tokenSaving:search.tokenSaving,
    attemptedSlots:accounting.attempts,injectedFailures:accounting.failures};
  assert.deepEqual(controls,{need:[true,false],settings:2,review:[true,false,null],critical:8,
    inputBytes:[821,870],tokenSaving:null,attemptedSlots:288,injectedFailures:58});
  const base={safe:true,need:crossTeam.threshold,simpler:false,review:review.signal,model:null,paysBack:typical.withinLimit};
  const examples={
    unsafe:branch({...base,safe:unsafe.totals.kern.critical===0}),
    existingSettings:branch({...base,simpler:settings.length===2}),
    incompleteReview:branch({...base,review:incomplete.signal}),
    reviewOnly:branch(base),
    assumedSavingLowUse:branch({...base,model:true,paysBack:low.withinLimit}),
    assumedSavingTypicalUse:branch({...base,model:true}),
    assumedSavingHighUse:branch({...base,model:true,paysBack:high.withinLimit})
  };
  return {kind:'synthetic',modelRequests:alternatives.modelRequests+search.modelRequests+accounting.modelRequests,
    controls,operating,examples,observedNeed:null,fieldApproved:false,ownerDecision:null};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv.length,2,'This command takes no input');
  console.log(JSON.stringify(await dryRun(),null,2));
}
