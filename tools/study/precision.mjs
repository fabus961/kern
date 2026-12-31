// R-13 planning only. Use the existing S1 estimator on artificial paired groups.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {analyze,method,requiredGroups} from './analysis.mjs';

const seed=314159;
const designs={
  sparse:{groups:12,baseline:10,kern:10,cost:70},
  small:{groups:12,baseline:75,kern:75,cost:70},
  noSaving:{groups:requiredGroups,baseline:75,kern:75,cost:100},
  sameQuality:{groups:requiredGroups,baseline:75,kern:75,cost:70},
  higherQuality:{groups:requiredGroups,baseline:75,kern:78,cost:70}
};

function sample({groups,baseline,kern,cost},random){
  const results=[];
  for(let group=0;group<groups;group++){
    // Half the groups share the success draw. Both arms share the task size.
    const left=random(),right=random()<0.5?left:random();
    const tokens=random()<0.5?800:1200;
    const relative=cost*(random()<0.5?90:110);
    function record(mode,success,total){
      results.push({family:'synthetic',mode,group,task:group,repeat:0,success,
        input:total-100,output:100,error:success?null:'WRONG',regression:false,judgeMs:null,modelMs:null});
    }
    record('js',left<baseline/100,tokens);
    record('kern',right<kern/100,tokens*relative/10000);
  }
  return analyze({results}).comparisons[0];
}

export function simulate(name,trials=100){
  assert.ok(Object.hasOwn(designs,name)&&Number.isSafeInteger(trials)&&trials>=1&&trials<=1000,'Design');
  const spec=designs[name];
  // Reset the stream so scenarios with the same group count use the same draws.
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
  let costDefined=0,width=0,qualityPass=0,costPass=0,jointPass=0;
  for(let i=0;i<trials;i++){
    const {qualityInterval,tokenSavingInterval}=sample(spec,random);
    const quality=qualityInterval[0]>=-method.qualityMargin;
    if(quality)qualityPass++;
    if(tokenSavingInterval===null)continue;
    costDefined++;
    width+=tokenSavingInterval[1]-tokenSavingInterval[0];
    if(tokenSavingInterval[0]<method.minSaving)continue;
    costPass++;
    if(quality)jointPass++;
  }
  return {name,...spec,trials,expectedSaving:1-spec.cost/100*spec.baseline/spec.kern,
    costUndefined:trials-costDefined,meanCostWidth:costDefined?width/costDefined:null,
    qualityPass,costPass,jointPass};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  assert.equal(process.argv.length,2,'This command takes no input');
  console.log(JSON.stringify({kind:'synthetic-planning',modelRequests:0,seed,method,
    results:Object.keys(designs).map(name=>simulate(name))},null,2));
}
