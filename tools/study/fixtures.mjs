const step=(input,out,next={},mock={})=>({input,out,next,mock});
const common={initial:{},inputs:{x:'num'}};
export const tasks=[
  {...common,id:'edge',group:'g1',family:'threshold',target:'ok',sliceApproved:true,
    goal:'Set ok when x is at least 3. Preserve keep.',
    base:{js:'({x})=>({out:{ok:x>3,keep:x+1},state:{}})',
      program:{kern:1,in:common.inputs,let:{k:['add','$x',1],ok:['gt','$x',3]},out:{ok:'$ok',keep:'$k'}}},
    cases:[step({x:3},{ok:true,keep:4}),step({x:2},{ok:false,keep:3})]},
  {id:'sum',group:'g2',family:'lists',initial:{},inputs:{xs:'num[]'},goal:'Output the sum as value.',
    cases:[step({xs:[]},{value:0}),step({xs:[-3,5]},{value:2})]},
  {...common,id:'state',group:'g3',family:'state',initial:{n:0},goal:'Add x to n and return the new n in value.',
    cases:[step({x:1},{value:1},{n:1}),step({x:3},{value:4},{n:4})]},
  {id:'api',group:'g4',family:'mock',initial:{},inputs:{},goal:'Return the string at api a path ["text"] as label.',
    cases:[step({},{label:'HIDDEN_GOLD_17'},{},{a:{text:'HIDDEN_GOLD_17'}}),step({},{label:''},{},{a:{text:''}})]},
  {...common,id:'fn',group:'g5',family:'shared',target:'value',sliceApproved:true,
    goal:'Change value to twice x using scale. Preserve other.',
    base:{js:'({x})=>({out:{value:x+1,other:3},state:{}})',
      program:{kern:1,in:common.inputs,fn:{scale:{params:[['v','num']],let:{a:['add','$v',1]},return:'$a'}},
        let:{a:['call','scale','$x'],b:['call','scale',2]},out:{value:'$a',other:'$b'}}},
    cases:[step({x:4},{value:8,other:3}),step({x:1},{value:2,other:3})]}
];
