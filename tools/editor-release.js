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
    for(const [sizeMB,mode,count] of [[50,'direct',1],[50.25,'chunked',6],[51,'chunked',6]]){
      await p.fill('#codeText',JSON.stringify({sizeMB}));
      await run();
      const values=await p.locator('#outputs b').allTextContents();
      check(values.join(',')===JSON.stringify(mode)+','+count,'upload '+sizeMB);
    }
    check(await p.locator('#score').innerText()==='6/6','upload cases');
    await tab('patch');
    const before=await p.inputValue('#codeText');
    await p.fill('#codeText',JSON.stringify([{id:'chunked',was:['gt','$sizeMB',50],set:['gt','$sizeMB',50.5]}]));
    await p.click('#patchBtn');
    check(await p.locator('#modalTitle').innerText()==='Patch abgewiesen','fractional boundary');
    await p.click('#dismiss');
    await p.fill('#codeText',before);
    await tab('input');
    const exportFile=async label=>{
      await p.click('#saveBtn');
      const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#dialogBody button').filter({hasText:label}).click()]);
      return download;
    };
    const prompts=[];
    let accept=false;
    p.on('dialog',async d=>{prompts.push(d.message());await (accept?d.accept():d.dismiss())});
    await (await exportFile('Programm')).delete();
    await p.selectOption('#example','monitor');
    check(prompts.at(-1)?.includes('Eingaben')&&await p.inputValue('#example')==='upload','keep input');
    await tab('patch');await p.fill('#codeText','[');
    await (await exportFile('Sitzung')).delete();
    await p.selectOption('#example','monitor');
    check(prompts.at(-1)?.includes('Patch')&&await p.inputValue('#codeText')==='[','keep draft');
    const draft=await exportFile('Patch');
    check(draft.suggestedFilename()==='upload.patch.txt','draft filename');
    await draft.delete();
    await p.selectOption('#example','monitor');
    check(prompts.length===2&&await p.inputValue('#example')==='monitor','saved');
    await run();await run();
    const saved=await context();
    check(saved.state.runs===2,'second run');
    await p.click('#saveBtn');
    const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#dialogBody button').filter({hasText:'Sitzung'}).click()]);
    try{
      check(download.suggestedFilename()==='monitor.session.json','filename');
      await p.click('#resetBtn');
      check((await context()).state.runs===0,'reset');
      accept=true;
      await p.setInputFiles('#file',await download.path());
      await p.waitForFunction(()=>document.querySelector('#example').value==='file');
      check(prompts.length===3&&prompts.at(-1).includes('Laufzeit'),'reset protected');
      check(JSON.stringify(await context())===JSON.stringify(saved),'restore');
      await run();
      check((await context()).state.runs===3,'continue');
    }finally{await download.delete()}
    await p.click('#newDoc');
    await p.fill('#codeText','{');
    await p.click('#undo');
    check(JSON.parse(await p.inputValue('#codeText')).kern===1,'undo');
    await p.click('#redo');
    check(await p.inputValue('#codeText')==='{','redo');
    await p.click('#language');
    check((await p.innerText('#problem')).includes('Line 1 · Column 2'),'English diagnostic');
    await p.click('#guide');
    check(await p.locator('.opRow').count()===30,'reference');
    await p.fill('.opSearch','fold');
    await p.click('.opRow button');
    check(JSON.parse(await p.inputValue('#codeText')).let.result[0]==='fold','operation');
    await p.click('#guide');
    await p.click('.lessons summary');
    check(await p.locator('.lessonList button').count()===6,'guides');
    await p.locator('.lessonList button',{hasText:'Time budget'}).click();
    check(await p.locator('#outputs b').innerText()==='45','guide example');
    await p.locator('.docName').nth(1).click();
    check(await p.inputValue('#codeText')==='{','draft');
    await p.locator('.docName').first().click();
    check((await context()).state.runs===3,'preserved state');
    await p.locator('.docName').nth(1).click();
    await tab('patch');await p.fill('#codeText','["unfinished');
    const workspace=await exportFile('Workspace');
    try{
      check(workspace.suggestedFilename()==='Kern.workspace.json','workspace filename');
      await p.fill('#codeText','[]');
      await p.click('#newDoc');
      await p.setInputFiles('#file',await workspace.path());
      await p.waitForFunction(()=>document.querySelectorAll('.docName').length===4);
      check(await p.inputValue('#codeText')==='["unfinished','import draft');
      await tab('program');
      check(await p.inputValue('#codeText')==='{','import invalid program');
      await p.locator('.docName').first().click();
      check((await context()).state.runs===3,'import workspace state');
      check(await p.locator('#autosave').getAttribute('aria-pressed')==='false','storage opt-in');
    }finally{await workspace.delete()}
    return 'OK · Upload 50/50.25/51, Zustand 2, Download, Reset, Import, Zustand 3, Arbeitsbereich';
  }finally{await p.close()}
}
