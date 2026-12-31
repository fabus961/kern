// Public controls only. Never reuse these specifications as hidden study tasks.
export function rehearsal(){
  const counter={
    id:'counter',group:'g1',family:'state',sliceApproved:true,
    goal:'Set ok at and above 3. Preserve the running sum, the prior sum and the count.',
    inputs:{x:'num'},initial:{sum:0,count:0},target:'ok',changeState:[],api:{},
    base:{
      js:'({x},{sum,count})=>({out:{ok:x>3,prior:sum},state:{sum:sum+x,count:count+1}})',
      program:{kern:1,in:{x:'num'},
        state:{sum:{type:'num',init:0,next:'$total'},count:{type:'num',init:0,next:'$n'}},
        let:{ok:['gt','$x',3],total:['add','$sum','$x'],n:['add','$count',1]},
        out:{ok:'$ok',prior:'$sum'}}
    },
    cases:[
      {input:{x:3},mock:{},reads:[],out:{ok:true,prior:0},next:{sum:3,count:1}},
      {input:{x:2},mock:{},reads:[],out:{ok:false,prior:3},next:{sum:5,count:2}}
    ]
  };
  const api={reading:{type:'num',path:['v']},offset:{type:'num',path:['bias']}};
  const sensor={
    id:'sensor',group:'g2',family:'mock',goal:'Add the offset to value. Keep the unadjusted reading.',
    inputs:{},initial:{},target:'value',changeState:[],api,
    base:{
      js:'(input,state,read)=>{const a=read("reading"); read("offset");return {out:{value:a,original:a},state:{}}}',
      program:{kern:1,in:{},api:structuredClone(api),let:{n:['add','$reading',0]},out:{value:'$n',original:'$reading'}}
    },
    cases:[
      {input:{},mock:{reading:{v:9},offset:{bias:2}},reads:['reading','offset'],out:{value:11,original:9},next:{}},
      {input:{},mock:{reading:{v:4},offset:{bias:-1}},reads:['reading','offset'],out:{value:3,original:4},next:{}}
    ]
  };
  return {protocol:'S2',kind:'synthetic',author:'example',reviewer:'check',seed:42,
    repeats:1,model:'fixture',digest:'0'.repeat(64),tasks:[counter,sensor]};
}
