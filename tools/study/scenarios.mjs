// Planning arithmetic only. No participants, model calls, filesystem or service access.
import {pathToFileURL} from 'node:url';
import {halfWidth,requiredGroups} from './analysis.mjs';

export function capacity(){
  const groups=12,tasksPerGroup=2,arms=6,models=2,timeoutSeconds=90,maxOutput=1024;
  const attempts=groups*tasksPerGroup*arms*models;
  return {groups,tasksPerGroup,arms,models,attempts,maxResponseTokens:attempts*maxOutput,
    serialRequestHours:attempts*timeoutSeconds/3600,halfWidthAll:halfWidth(groups),
    halfWidthPerFamily:halfWidth(groups/4),groupsForFivePointsPerFamily:requiredGroups};
}

// Use the same unit for each cost. Input minutes must already include rework and failed attempts.
export function scenarios({monthly,setupHours,setupOther,extraFixed,hourly,current,kern}){
  for(const n of [monthly,setupHours,setupOther,extraFixed,hourly,current?.minutes,current?.other,kern?.minutes,kern?.other]){
    if(!Number.isFinite(n)||n<0)throw Error('Missing or invalid assumption');
  }
  const setup=setupHours*hourly+setupOther;
  const each=({minutes,other})=>minutes*hourly/60+other;
  const difference=each(current)-each(kern);
  return [0.5,1,2].map(factor=>{
    const changes=monthly*factor;
    const net=changes*difference-extraFixed;
    const months=net>0?setup/net:null;
    if(![changes,setup,difference,net,months??0].every(Number.isFinite))throw Error('Out of range');
    return {factor,changes,setup,difference,net,months};
  });
}
export const example={monthly:24,setupHours:12,setupOther:0,extraFixed:60,hourly:60,
  current:{minutes:15,other:0},kern:{minutes:10,other:0}};

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(JSON.stringify({kind:'assumptions',planning:capacity(),example,scenarios:scenarios(example)},null,2));
}
