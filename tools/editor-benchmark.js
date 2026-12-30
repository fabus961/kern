async page=>{
  await page.reload();
  await page.setViewportSize({width:1440,height:900});
  return page.evaluate(async()=>{
    const $=id=>document.getElementById(id);
    const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const times=[];
    for(const n of [149,150,151,2048]){
      const raw=JSON.stringify({kern:1,in:{},let:Object.fromEntries(Array.from({length:n},(_,i)=>['v'+i,['add',i,1]])),out:{answer:'$v'+(n-1)}});
      const samples=[];
      for(let i=0;i<6;i++){
        const dt=new DataTransfer();
        dt.items.add(new File([raw],'sample.json',{type:'application/json'}));
        $('file').files=dt.files;
        const t=performance.now();
        await $('file').onchange();
        await paint();
        const opened=performance.now();
        if(($('graph').querySelectorAll('.node').length!==(n<=150?n:0))||!$('outputs').textContent.includes(String(n)))throw Error('load '+n);
        $('runBtn').click();
        await paint();
        const run=performance.now();
        document.querySelector('#views [data-key=list]').click();
        await paint();
        const list=performance.now();
        const filter=document.querySelector('#list input');
        filter.value='v'+(n-1);filter.dispatchEvent(new Event('input'));
        const buttons=document.querySelectorAll('#list li button');
        if(buttons.length!==1)throw Error('filter');
        buttons[0].click();
        const source=$('codeText');
        if(!source.value.slice(source.selectionStart).startsWith('"v'+(n-1)+'"'))throw Error('location');
        document.querySelector('#list .listControls button:last-child').click();
        if(!$('modal').open||!$('dialogBody').textContent.includes('v'+(n-1)))throw Error('slice');
        $('dismiss').click();
        if(i)samples.push([opened-t,run-opened,list-run]);
      }
      times.push([n,...[0,1,2].map(j=>Math.round(samples.map(s=>s[j]).sort((a,b)=>a-b)[2]))]);
    }
    return times;
  });
}
