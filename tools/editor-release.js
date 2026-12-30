async page=>{
  const p=await page.context().newPage();
  try{
    p.setDefaultTimeout(5000);
    await p.goto(page.url());
    const tab=k=>p.locator('#sources [data-key='+k+']').click();
    const context=async()=>{await tab('context');return JSON.parse(await p.locator('#codeText').inputValue())};
    const run=()=>p.locator('#runBtn').click();
    const check=(test,stage)=>{if(!test)throw Error(stage)};
    await p.selectOption('#example','upload');
    await tab('input');
    for(const [sizeMB,mode,count] of [[50,'direct',1],[51,'chunked',6]]){
      await p.fill('#codeText',JSON.stringify({sizeMB}));
      await run();
      const values=await p.locator('#outputs b').allTextContents();
      check(values.join(',')===JSON.stringify(mode)+','+count,'upload '+sizeMB);
    }
    await p.selectOption('#example','monitor');
    await run();await run();
    const saved=await context();
    check(saved.state.runs===2,'second run');
    await p.click('#saveBtn');
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#dialogBody button').filter({hasText:'Sitzung'}).click()]);
    try{
      check(download.suggestedFilename()==='monitor.session.json','filename');
      await p.click('#resetBtn');
      check((await context()).state.runs===0,'reset');
      await p.setInputFiles('#file',await download.path());
      await p.waitForFunction(()=>document.querySelector('#example').value==='file');
      check(JSON.stringify(await context())===JSON.stringify(saved),'restore');
      await run();
      check((await context()).state.runs===3,'continue');
    }finally{await download.delete()}
    return 'OK · Upload 50/51, Zustand 2, Download, Reset, Import, Zustand 3';
  }finally{await p.close()}
}
