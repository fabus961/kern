async page=>{
  const url=page.url();
  const results=[];
  for(const [width,height,zoom] of [[1280,900,1],[1280,900,2],[320,680,1]]){
    const p=await page.context().newPage();
    try{
      p.setDefaultTimeout(4000);
      await p.setViewportSize({width,height});
      await p.goto(url);
      await p.evaluate(z=>document.body.style.zoom=String(z),zoom);
      const assert=(ok,key)=>{if(!ok)throw Error([width,zoom,key].join("/"))};
      const active=()=>p.evaluate(()=>document.activeElement.id);
      const key=async selector=>{await p.locator(selector).focus();await p.keyboard.press("Enter")};
      await key("#guide");
      assert(await p.locator("#modal").isVisible(),"dialog");
      await p.keyboard.press("Escape");
      assert(await active()==="guide","return");
      const source=p.locator("#codeText");
      await source.focus();
      assert(await source.evaluate(el=>getComputedStyle(el).outlineStyle!=="none"),"focus");
      await p.keyboard.press("Tab");
      assert(await active()!=="codeText","tab");
      await key("#runBtn");
      await key("#views [data-key=list]");
      assert((await p.innerText("#list")).includes("Abhängig von jobStarted, nasOnline"),"dependencies");
      const running="#list button:text-is(\"running\")";
      const description=await p.locator(running).evaluate(b=>document.getElementById(b.getAttribute("aria-describedby"))?.innerText);
      assert(description?.includes("Abhängig von jobStarted, nasOnline"),"accessible description");
      await key(running);
      assert(await active()==="codeText","source");
      const valid=await source.inputValue();
      await source.fill("{");
      await key("#runBtn");
      assert((await p.locator('#problem').getAttribute('aria-label')).includes('Zeile 1 · Spalte 2'),"error name");
      assert(await active()==="problem"&&(await p.innerText("#problem")).includes("Zeile"),"error");
      assert(await p.locator('#problem').getAttribute('role')==='group',"diagnosis focus");
      assert(await p.locator('#state').getAttribute('aria-live')==='off',"single announcement");
      await p.keyboard.press("Tab");
      await p.keyboard.press("Enter");
      assert(await active()==="codeText","location");
      await source.fill(valid);
      await key('#runBtn');
      assert(await p.locator('#state').getAttribute('aria-live')==='polite',"restore status");
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow");
      results.push({width,height,zoom});
    }finally{await p.close()}
  }
  return results;
}
