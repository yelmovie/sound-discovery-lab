// Words a child must read on the screen in front of them (2026-12-22). Counting is done by the shared tool named in
// QA_TEXT (the science-34 text audit: visible text without buttons, spaces and punctuation); without QA_TEXT nothing is read.
// A dialog is counted alone: the page behind it is hidden for the count and shown again. `controls` is the number of
// buttons, sliders and choices of the activity itself (the experiment board or the dialog, not the page's own bars)
// that can be used at that moment.
const textAudit=process.env.QA_TEXT?(await import(process.env.QA_TEXT)).textAudit:null;
export const readsText=Boolean(textAudit);
export async function readText(page){
  if(!textAudit)return null;
  const hide=on=>page.evaluate(on=>{if(document.querySelector('dialog[open]'))document.querySelector('#app').style.visibility=on?'hidden':'';},on);
  await hide(true);
  // The shared tool counts the text inside a closed <details> (Chrome still gives it a box) and text covered by another
  // layer (the 3D stage over the lesson). Both are hidden for the count; rawChars keeps the tool's own number.
  const raw=(await textAudit(page)).chars;
  await page.evaluate(()=>{
    const mark=e=>e.setAttribute('data-qa-hide','');
    for(const d of document.querySelectorAll('details:not([open])'))for(const c of d.children)if(c.tagName!=='SUMMARY')mark(c);
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),seen=new Set();
    for(let n=walker.nextNode();n;n=walker.nextNode()){
      const p=n.parentElement;if(!p||seen.has(p)||!n.nodeValue.trim())continue;seen.add(p);
      const r=p.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      if(r.width<2||x<0||y<0||x>=innerWidth||y>=innerHeight)continue;
      const hit=document.elementFromPoint(x,y);if(hit&&!p.contains(hit)&&!hit.contains(p))mark(p);
    }
    const s=document.createElement('style');s.id='qa-text-hide';s.textContent='[data-qa-hide]{visibility:hidden!important}';document.head.append(s);
  });
  try{
    const text=await textAudit(page);text.rawChars=raw;
    text.controls=await page.evaluate(()=>{
      const scope=document.querySelector('dialog[open]')||document.querySelector('.experiment-board')||document.querySelector('main')||document.body;
      return [...scope.querySelectorAll('button,[role="button"],input,select')].filter(e=>{
        if(e.disabled||e.getAttribute('aria-disabled')==='true')return false;
        for(let p=e;p&&p!==document.body;p=p.parentElement){const c=getComputedStyle(p);if(c.display==='none'||c.visibility==='hidden'||Number(c.opacity)===0)return false;}
        const r=e.getBoundingClientRect();return r.width>1&&r.height>1&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
      }).length;
    });
    text.dialog=await page.evaluate(()=>document.querySelector('dialog[open]')?.getAttribute('aria-label')||null);
    // The blocks behind the count, longest first (same rules as the shared tool), to see what to cut.
    text.list=await page.evaluate(()=>{
      const skip='button,a,[role=button],input,select,textarea,nav,script,style,noscript,svg,[aria-hidden="true"]',blocks=new Map();
      const visible=el=>{for(let e=el;e&&e!==document.body;e=e.parentElement){const c=getComputedStyle(e);if(c.display==='none'||c.visibility==='hidden'||Number(c.opacity)===0)return false;}const r=el.getBoundingClientRect();return r.width>=2&&r.height>=2&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth;};
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      for(let n=walker.nextNode();n;n=walker.nextNode()){const t=n.nodeValue.replace(/\s+/g,' ').trim(),p=n.parentElement;if(!t||!p||p.closest(skip)||!visible(p))continue;blocks.set(p,((blocks.get(p)||'')+' '+t).trim());}
      return [...blocks].map(([p,t])=>({chars:t.replace(/[\s\p{P}\p{S}]/gu,'').length,where:(p.closest('[class]')?.className||p.tagName).toString().split(' ')[0],text:t.slice(0,90)})).sort((a,b)=>b.chars-a.chars);
    });
    return text;
  }finally{await page.evaluate(()=>{document.querySelector('#qa-text-hide')?.remove();for(const e of document.querySelectorAll('[data-qa-hide]'))e.removeAttribute('data-qa-hide');}).catch(()=>{});await hide(false);}
}
