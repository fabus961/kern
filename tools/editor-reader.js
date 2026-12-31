async page=>{
  // Keep the virtual reader in the test harness. The shipped document only permits its built script.
  await page.addInitScript({path:"reader.js"});
  await page.reload();
  return page.evaluate(async()=>{
    const v=screenTest.virtual;
    const steps=[];
    async function find(container,pattern,click=true){
      await v.start({container:document.querySelector(container)});
      try{
        for(let i=0;i<180;i++){
          const text=await v.lastSpokenPhrase();
          if(pattern.test(text)){
            steps.push(text);
            if(click)await v.click();
            return;
          }
          await v.next();
        }
        throw Error(String(pattern)+" "+(await v.spokenPhraseLog()).slice(0,8).join("/"));
      }finally{await v.stop()}
    }
    await find("header",/button, Ausführen/);
    await find("#views",/button, Liste/);
    await find("#list",/Abhängig von jobStarted, nasOnline/,false);
    await find("#list",/button, running/);
    const editor=document.querySelector("#codeText");
    if(!editor.value.slice(editor.selectionStart).startsWith("\"running\""))throw Error("source");
    await find("#list",/button, Teilprogramm/);
    await find("#modal",/Teilprogramm für eine Ausgabe/,false);
    await find("#modal",/button, Schließen/);
    editor.value="{";editor.dispatchEvent(new Event("input"));
    await find("header",/button, Ausführen/);
    await find("#problem",/Zeile/,false);
    await find("#problem",/button, Zur Fehlerstelle/);
    if(editor.selectionStart!==1)throw Error("location");
    return steps;
  });
}
