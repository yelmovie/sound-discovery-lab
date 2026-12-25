// Android tablet audit (2026-12-22): landscape and portrait, touch + Android user agent, audio muted.
// geometry: every screen fresh and finished → controls off-screen, clipped, covered, under 44px, or with a cut label.
// input: rapid taps, the system Back key, taps instead of drags (slider tracks, the drum), the volume note before the first loud
// sound, the sound-off note, and re-entering experiments in teacher mode from an empty record.
// map: a finished facility leads back to the map, its villain can be beaten there, and the learner walks on to the next one.
// Usage: node scripts/qa-android-tablet.mjs <run-name> [geometry] [input] [map] [--views=land-1280,port-800] [--only=6,12] [--shots]
// --only: activity numbers (1-based) for the geometry part; home, map, settings and the final screen are then skipped.
import {chromium} from '/Volumes/T7 Shield/DevCaches/playwright-runner/node_modules/playwright/index.mjs';
import {mkdir,rm,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2),run=args.find(a=>/^[a-z0-9-]+$/.test(a)&&!['geometry','input','map'].includes(a))||'audit';
const parts=['geometry','input','map'].filter(p=>args.includes(p)),doing=p=>!parts.length||parts.includes(p);
const out=path.join(root,'.tmp/android-tablet-20261222',run),temp=path.join(out,'tmp');
await rm(out,{recursive:true,force:true});await mkdir(path.join(out,'shots'),{recursive:true});await mkdir(temp,{recursive:true});
for(const name of ['TMPDIR','TMP','TEMP'])process.env[name]=temp;
const KEY='ullim-city-v1',port=Number(process.env.QA_PORT||4412),base=process.env.QA_BASE||`http://127.0.0.1:${port}`;
// CSS sizes of a 10-inch (1280×800) and an 8-inch (960×600) Android tablet, both ways up.
const VIEWS={'land-1280':[1280,800],'port-800':[800,1280],'land-960':[960,600],'port-600':[600,960]};
const chosen=(args.find(a=>a.startsWith('--views='))?.slice(8).split(',')||Object.keys(VIEWS)).filter(v=>VIEWS[v]);
const only=args.find(a=>a.startsWith('--only='))?.slice(7).split(',').map(Number);
const UA='Mozilla/5.0 (Linux; Android 14; SM-X210) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const server=process.env.QA_BASE?null:spawn(process.execPath,[path.join(root,'scripts/server.mjs')],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
const findings=[],runtime=[],checks=[],texts=[];
// QA_TEXT=<shared text-audit.mjs>: also counts the words on every screen looked at (qa-text.mjs).
const {readText}=await import('./qa-text.mjs');
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:process.env.QA_HEADFUL!=='1',
  args:['--disable-crash-reporter','--disable-breakpad','--noerrdialogs','--use-mock-keychain','--mute-audio','--enable-unsafe-swiftshader',`--disk-cache-dir=${path.join(out,'cache')}`,`--crash-dumps-dir=${path.join(out,'crashes')}`]});

async function open(view,reducedMotion='reduce',{volume=true}={}){
  const [width,height]=VIEWS[view];
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true,userAgent:UA,reducedMotion});
  const page=await context.newPage();page.setDefaultTimeout(15000);
  // The one-time volume note before the first loud sound is answered already, except where it is the thing under test.
  if(volume)await page.addInitScript(()=>{try{sessionStorage.setItem('ullim-volume-ok','1');}catch{}});
  page.on('pageerror',e=>runtime.push({view,type:'pageerror',text:String(e)}));
  page.on('console',m=>{if(m.type()==='error')runtime.push({view,type:'console',text:m.text()});});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))runtime.push({view,type:'http',status:r.status(),url:r.url()});});
  return {context,page};
}
/** Finishes the activities before `upTo` with the game's own rules, then opens `route` (default: activity upTo). */
async function seed(page,upTo,route=`lesson/${Math.min(upTo,19)}`,tweak=''){
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.evaluate(async({upTo,route,KEY,tweak})=>{
    const m=await import('/src/model.js'),{lessons,legacyLessons,transferCases}=await import('/src/data.js'),{expectedProof}=await import('/src/challenge-rules.js');
    const observations=[
      {seen:['rubber','fork'],choice:0},{started:true,stopped:true,choice:1},
      {a:1,b:3,force:1},{heardA:true,heardB:true,pairKey:'1,3',choice:1},
      {lengths:[18,6],length:18,choice:0},{targetHeard:true,pattern:[18,6,12]},
      {media:['air','water','solid'],choice:legacyLessons[6].answer},{verified:transferCases.map(c=>c.answer)},
      {heard:true,place:'library',situation:'reading',person:'reader'},
      {solutions:['pad'],before:true,after:true,afterKey:'pad',reason:'path',choice:legacyLessons[9].answer}
    ];
    const s=m.freshState();
    for(let i=0;i<upTo;i++){
      const lesson=lessons[i];
      s.work[i]=structuredClone(lesson.challenge?{challenge:{proof:expectedProof[lesson.challenge]}}:observations[lesson.base]);
      if(!m.recordEvidence(s,i).ok)throw Error(`seed ${i}`);
    }
    if(tweak)Function('s',tweak)(s);
    s.lastRoute=route;if(route.startsWith('lesson/'))s.resumeLesson=Number(route.split('/')[1]);
    localStorage.setItem(KEY,JSON.stringify(s));
  },{upTo,route,KEY,tweak});
  await page.reload({waitUntil:'domcontentloaded'});await closeRotate(page);
}
/** Upright and under 700px wide the page shows a closable turn-the-screen notice over everything. */
const closeRotate=page=>page.evaluate(()=>{const n=document.querySelector('.rotate-notice');if(!n||getComputedStyle(n).display==='none')return false;n.querySelector('button').click();return true;});
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
/** Runs in the page. hard = a control the child cannot reach or read; soft = reachable by scrolling. */
function auditControls(){
  const W=innerWidth,H=innerHeight,list=[],doc=document.scrollingElement;
  const visible=e=>{if(!e||e.closest('[hidden],[inert],.sr-only,.visually-hidden,dialog:not([open])'))return false;for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p);if(c.display==='none'||c.visibility==='hidden'||+c.opacity<.05)return false;if(p.tagName==='DETAILS'&&!p.open){const s=[...p.children].find(x=>x.tagName==='SUMMARY');if(!s?.contains(e))return false;}}const r=e.getBoundingClientRect();return r.width>1&&r.height>1;};
  const name=e=>(e.getAttribute('aria-label')||e.textContent||e.id||e.className).trim().replace(/\s+/g,' ').slice(0,40);
  const add=(type,e,detail='')=>{const r=e.getBoundingClientRect();list.push({type,label:name(e),cls:String(e.className?.baseVal??e.className).slice(0,60),rect:[r.x,r.y,r.width,r.height].map(Math.round).join(','),detail});};
  const modal=document.querySelector('dialog[open]');
  const pageScrollsY=doc.scrollHeight>doc.clientHeight+2;
  for(const e of (modal||document).querySelectorAll('button,a[href],input,select,textarea,summary,[role="button"]')){
    if(!visible(e))continue;
    const r=e.getBoundingClientRect();let cut='';
    for(let p=e.parentElement;p&&!cut;p=p.parentElement){
      const c=getComputedStyle(p),b=p.getBoundingClientRect();
      const y=(r.top<b.top-2||r.bottom>b.bottom+2)&&/auto|scroll|hidden|clip/.test(c.overflowY),x=(r.left<b.left-2||r.right>b.right+2)&&/auto|scroll|hidden|clip/.test(c.overflowX);
      if(y||x)cut=(y&&/auto|scroll/.test(c.overflowY)&&p.scrollHeight>p.clientHeight+2)||(x&&/auto|scroll/.test(c.overflowX)&&p.scrollWidth>p.clientWidth+2)?'scroll':'clip';
    }
    const offX=r.left<-2||r.right>W+2,offY=r.top<-2||r.bottom>H+2;
    // The map is a world the child pans: a facility outside the camera is reached with the travel button or by panning.
    if(cut==='clip'&&e.closest('.map-viewport'))add('map-pan',e,'지도 카메라 밖');
    else if(cut==='clip')add('clipped',e,'잘림: 스크롤할 수 없는 부모 밖');
    else if(offX)add('offscreen',e,'화면 좌우 밖');
    else if(offY&&!pageScrollsY&&cut!=='scroll')add('offscreen',e,'화면 위아래 밖(스크롤 없음)');
    else if(offY||cut==='scroll')add('needs-scroll',e,'스크롤해야 보임');
    if(e.type!=='range'&&(r.width<43.5||r.height<43.5))add('small',e,`${r.width.toFixed(0)}×${r.height.toFixed(0)}`);
    if(!cut&&!offX&&!offY){const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);if(hit&&!e.contains(hit)&&!hit.contains(e))add(e.matches('.map-node')&&hit.closest('.map-encounter-attack,summary')?'map-pan':'covered',e,`${hit.tagName}.${String(hit.className).slice(0,40)}`);}
    if(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflowX!=='visible')add('label-cut',e,`${e.scrollWidth}>${e.clientWidth}`);
  }
  // Rows squeezed into a full board overlap instead of overflowing, so a picture or a button ends up under its neighbour.
  const kids=[...(document.querySelector('.experiment-content')?.children||[])].filter(e=>visible(e)&&!/absolute|fixed/.test(getComputedStyle(e).position));
  for(let i=0;i<kids.length;i++)for(let j=i+1;j<kids.length;j++){const a=kids[i].getBoundingClientRect(),b=kids[j].getBoundingClientRect(),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>6&&y>6)add('squeezed',kids[j],`${name(kids[i]).slice(0,18)} 와 ${Math.round(y)}px 겹침`);}
  if(doc.scrollWidth>doc.clientWidth+2)list.push({type:'page-x-scroll',label:'',cls:'',rect:'',detail:`${doc.scrollWidth}>${doc.clientWidth}`});
  return {list,scrollY:pageScrollsY?doc.scrollHeight-doc.clientHeight:0,fit:document.querySelector('.experiment-board')?.dataset.fitScale||''};
}
// Both drums heard and the question open; the mix with a comparison shown and in its second round.
const EXTRA={6:[['heard',"s.work[5]={heardA:true,heardB:true,pairKey:'1,3'}"]],12:[['compare',"s.work[11]={challenge:{proof:[],compare:'pitch'}}"],['round2',"s.work[11]={challenge:{proof:['6,1']}}"]]};
const HARD=new Set(['clipped','offscreen','covered','label-cut','page-x-scroll','squeezed']);
async function look(page,view,screen,shot=args.includes('--shots')){
  await settle(page);await page.waitForTimeout(250);
  const {list,scrollY,fit}=await page.evaluate(auditControls);
  for(const f of list)findings.push({view,screen,...f});
  const hard=list.filter(f=>HARD.has(f.type)).length,text=await readText(page);if(text)texts.push({view,screen,...text});
  if(shot||hard)await page.screenshot({path:path.join(out,'shots',`${view}-${screen.replace(/[^a-z0-9]+/gi,'-')}.png`)});
  console.log(`${hard?'!!':'ok'} · ${view} · ${screen} · 문제 ${hard} · 스크롤 ${scrollY}px · 작은 버튼 ${list.filter(f=>f.type==='small').length}${fit?` · 맞춤 ${fit}`:''}`);
  return list;
}
const closeAll=async context=>{await context.close();};

async function geometry(view){
  const {context,page}=await open(view);
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.evaluate(k=>localStorage.removeItem(k),KEY);await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('[data-action]');
  if(await closeRotate(page))checks.push({view,check:'rotate-notice',ok:await page.evaluate(()=>!document.querySelector('.rotate-notice')),note:'세로 700px 미만: 가로 안내가 뜨고 「이대로 볼게」로 닫힘'});
  if(!only){
  await look(page,view,'home');
  await seed(page,8,'map');await page.waitForSelector('.map-page');await page.waitForTimeout(600);await look(page,view,'map');
  await page.locator('[data-action="settings"]').first().tap().catch(()=>{});
  if(await page.locator('dialog[open]').count()){await look(page,view,'settings');await page.keyboard.press('Escape');}
  }
  for(let i=0;i<20;i++){
    if(only&&!only.includes(i+1))continue;
    await seed(page,i);await page.waitForSelector(`.lesson-page[data-lesson="${i}"]`);await look(page,view,`lesson-${i+1}-fresh`);
    // Past the prediction: the workspace the child actually uses.
    const guess=page.locator('.predict-group [data-action="predict"]').first();
    if(await guess.count()){await guess.tap();await page.waitForTimeout(400);await look(page,view,`lesson-${i+1}-work`);}
    await seed(page,i+1,`lesson/${i}`);await page.waitForSelector(`.lesson-page[data-lesson="${i}"]`);await look(page,view,`lesson-${i+1}-done`);
    // States between fresh and done that carry the most on screen.
    for(const [name,tweak] of EXTRA[i+1]||[]){await seed(page,i,`lesson/${i}`,tweak);await page.waitForSelector(`.lesson-page[data-lesson="${i}"]`);await look(page,view,`lesson-${i+1}-${name}`);}
  }
  if(!only){await seed(page,20,'final');await page.waitForSelector('.final-focus,.final-page,[data-action^="final"]').catch(()=>{});await look(page,view,'final');}
  await closeAll(context);
  // The five 3D stretches with motion allowed.
  const stage=await open(view,'no-preference');
  for(const i of [3,6,10,14,18]){
    if(only&&!only.includes(i+1))continue;
    await seed(stage.page,i);
    const ready=await stage.page.waitForFunction(()=>Boolean(document.querySelector('.run-stage')?.runProbe?.()),null,{timeout:20000}).then(()=>true,()=>false);
    if(ready)await stage.page.waitForSelector('.run-loading',{state:'detached',timeout:20000}).catch(()=>{});
    await look(stage.page,view,`run-stage-${i+1}${ready?'':'-2d'}`);
  }
  await closeAll(stage.context);
}

const where=page=>page.evaluate(()=>{const m=document.querySelector('main');return !m?'none':m.classList.contains('lesson-page')?`lesson/${m.dataset.lesson}`:m.classList.contains('map-page')?'map':m.classList.contains('title-screen')?'home':m.className;});
const saved=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),KEY);
const dialogs=page=>page.locator('dialog[open]').count();
/** Taps the same spot `times` in a row, `gap` ms apart: a child drumming on a button. */
async function fastTap(page,selector,times=2,gap=70){
  const box=await page.locator(selector).first().boundingBox();if(!box)return false;
  for(let n=0;n<times;n++){await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);if(n<times-1)await page.waitForTimeout(gap);}
  return true;
}
const trackTap=async(page,selector,part)=>{const box=await page.locator(selector).boundingBox();await page.locator(selector).tap({position:{x:box.width*part,y:box.height/2}});await page.waitForTimeout(250);return page.locator(selector).inputValue();};
const predict=async page=>{const guess=page.locator('.predict-group [data-action="predict"]').first();if(await guess.count()){await guess.tap();await page.waitForTimeout(450);}};
const back=async page=>{await page.goBack({waitUntil:'commit'}).catch(()=>{});await page.waitForTimeout(500);};

async function input(view){
  const check=(name,ok,note='')=>{checks.push({view,check:name,ok:Boolean(ok),note:String(note)});console.log(`${ok?'ok':'!!'} · ${view} · 입력 · ${name}${note?` · ${note}`:''}`);};
  const step=async(name,run)=>{try{await run();}catch(error){check(name,false,`오류: ${String(error).split('\n')[0].slice(0,160)}`);}};
  let {context,page}=await open(view);

  await step('연타: 활동 화면 「뒤로」 두 번',async()=>{
    await seed(page,6,'lesson/5');await page.waitForSelector('.lesson-page[data-lesson="5"]');await page.waitForTimeout(450);
    await fastTap(page,'[data-action="back"]',2);await page.waitForTimeout(600);
    const at=await where(page);check('연타: 활동 화면 「뒤로」 두 번',at==='lesson/4',`한 칸만 이동해야 함 → ${at}`);
  });
  await step('연타: 「다음 활동」 세 번',async()=>{
    await seed(page,8,'lesson/4');await page.waitForSelector('.lesson-page[data-lesson="4"]');await page.waitForTimeout(450);
    await fastTap(page,'[data-action="continue"]',3);await page.waitForTimeout(700);
    const at=await where(page);check('연타: 「다음 활동」 세 번',at==='lesson/5',`다음 활동 하나만 넘어가야 함 → ${at}`);
  });
  await step('연타: 예측 보기와 북',async()=>{
    await seed(page,4);await page.waitForSelector('.lesson-page[data-lesson="4"]');await page.waitForTimeout(450);
    await fastTap(page,'.predict-group [data-action="predict"]',3);await page.waitForTimeout(600);
    let w=(await saved(page)).work?.[4]||{};
    check('연타: 예측 보기 세 번',w.predict!==undefined&&w.a===undefined&&!await page.locator('.predict-group').count(),`예측 ${w.predict} · 북 기록 ${w.a??'없음'}`);
    await fastTap(page,'[data-action="hit"]',5,60);await page.waitForTimeout(1500);
    w=(await saved(page)).work?.[4]||{};const s=await saved(page);
    check('연타: 북 다섯 번',!s.evidence?.[4]&&await where(page)==='lesson/4',`A ${w.a??'-'} · B ${w.b??'-'} · 완료 기록 ${s.evidence?.[4]?'생김':'없음'}`);
  });
  await step('드래그 대체: 슬라이더 길 누르기',async()=>{
    await seed(page,4);await page.waitForSelector('.lesson-page[data-lesson="4"]');await predict(page);
    const force=[await trackTap(page,'#force',.97),await page.locator('#force-scope .vibe-chip b').textContent(),await trackTap(page,'#force',.5),await trackTap(page,'#force',.03),await page.locator('#force-scope .vibe-chip b').textContent()];
    check('슬라이더 길 누르기: 치는 세기',force.join()==='3,크게,2,1,작게',force.join(' · '));
    await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(900);
    const w=(await saved(page)).work?.[4]||{};check('북은 쓸지 않고 눌러도 쳐짐',w.a===1||w.force===1&&w.a!==undefined,`A ${w.a??'-'}`);
    await seed(page,8);await page.waitForSelector('.lesson-page[data-lesson="8"]');await predict(page);
    const ruler=[await trackTap(page,'#ruler-length',.03),await page.locator('#ruler-scope .vibe-chip b').textContent(),await trackTap(page,'#ruler-length',.97),await page.locator('#ruler-scope .vibe-chip b').textContent()];
    check('슬라이더 길 누르기: 떨리는 길이',ruler.join()==='6,빠르게,18,느리게',ruler.join(' · '));
    await seed(page,11);await page.waitForSelector('.lesson-page[data-lesson="11"]');await page.waitForTimeout(450);
    const mix=[await trackTap(page,'#mix-length',.03),await page.locator('.pitch-channel .vibe-chip b').textContent(),await page.locator('.volume-channel .vibe-chip b').textContent()];
    check('슬라이더 길 누르기: 주문 소리 길이(세기 칩은 그대로)',mix.join()==='6,빠르게,작게',mix.join(' · '));
  });
  await step('뒤로: 활동 → 지도 → 첫 화면',async()=>{
    await seed(page,6,'lesson/5');await page.waitForSelector('.lesson-page[data-lesson="5"]');await page.waitForTimeout(450);
    await page.locator('[data-action="settings"]').first().tap();await page.waitForTimeout(400);
    const opened=await dialogs(page);await back(page);
    check('뒤로: 활동에서 설정 창만 닫힘',opened===1&&await dialogs(page)===0&&await where(page)==='lesson/5',`창 ${opened}→${await dialogs(page)} · ${await where(page)}`);
    await back(page);const first=await where(page);await back(page);const second=await where(page);
    check('뒤로: 활동 → 지도 → 첫 화면',first==='map'&&second==='home',`${first} → ${second}`);
  });
  await step('뒤로: 첫 화면에서 연 창',async()=>{
    await page.goto('about:blank');await page.goto(base,{waitUntil:'domcontentloaded'});await page.evaluate(k=>localStorage.removeItem(k),KEY);await page.reload({waitUntil:'domcontentloaded'});await closeRotate(page);
    await page.waitForSelector('main.title-screen');await page.waitForTimeout(450);
    await fastTap(page,'[data-action="settings"]',2);await page.waitForTimeout(500);
    const opened=await dialogs(page);await back(page);
    check('뒤로: 첫 화면 설정 창(연타로 열기)',opened===1&&await dialogs(page)===0&&await where(page)==='home'&&page.url().startsWith(base),`창 ${opened}→${await dialogs(page)} · ${await where(page)} · ${page.url()}`);
    await page.locator('[data-action="settings"]').first().tap();await page.waitForTimeout(400);
    await page.locator('dialog [data-action="guide-voice"]').tap();await page.waitForTimeout(700);
    const scene=await page.locator('dialog.npc-stage-dialog[open]').count();await back(page);
    check('뒤로: 삐오 안내 목소리 창',scene===1&&await dialogs(page)===0&&await where(page)==='home'&&page.url().startsWith(base),`창 ${scene}→${await dialogs(page)} · ${await where(page)}`);
    await fastTap(page,'[data-action="start"]',2);await page.waitForTimeout(900);
    const film=await page.locator('dialog[open] #intro-video').count();
    if(film){await back(page);check('뒤로: 처음 이야기 영상',await dialogs(page)===0&&await where(page)==='home'&&page.url().startsWith(base),`영상 창 닫힘 · ${await where(page)}`);}
    else check('연타: 「시작」 두 번',await where(page)==='map',await where(page));
  });
  await step('교사용 도구: 빈 기록에서 실험 다시 들어가기',async()=>{
    await page.goto(base,{waitUntil:'domcontentloaded'});await page.evaluate(k=>localStorage.removeItem(k),KEY);await page.reload({waitUntil:'domcontentloaded'});await closeRotate(page);
    await page.waitForSelector('main.title-screen');await page.waitForTimeout(450);
    await page.locator('[data-action="settings"]').first().tap();await page.waitForTimeout(400);
    await page.locator('dialog summary',{hasText:'교사용 가이드'}).tap();await page.locator('dialog summary',{hasText:'교사용 도구'}).tap();
    await page.locator('dialog [data-action="admin"]').tap();await page.waitForTimeout(500);
    await look(page,view,'settings-teacher');
    await page.locator('dialog[open] [data-action="close"]:visible').first().tap();await page.waitForTimeout(400);
    const banner=await page.getByText('교사용 시연',{exact:false}).first().isVisible(),path=[await where(page)];
    // No keyboard on a tablet: 시작하기 → 지도 → the next-activity button, then the book menu's 「다음 스테이지」 jumps a facility ahead.
    await page.locator('[data-action="start"]').first().tap();await page.waitForTimeout(600);
    if(await page.locator('dialog[open] .film-skip').count())await page.locator('dialog[open] .film-skip').tap();
    await page.locator('.map-load-state').first().waitFor({state:'hidden',timeout:30000}).catch(()=>{});await page.waitForTimeout(800);path.push(await where(page));
    await page.locator('.map-next').tap();await page.locator('.lesson-page[data-lesson="0"]').waitFor({timeout:20000});await page.waitForTimeout(500);path.push(await where(page));
    const open3=await page.locator('.chapter-switch button:not([disabled])').count();let dock=0;
    for(const want of [4,8]){
      await page.locator('[data-action="activity-tools"]').tap();await page.waitForTimeout(400);dock+=await page.locator('dialog[open] .admin-dock').count();if(want===4)await look(page,view,'teacher-menu');
      await page.locator('dialog[open] .admin-skip').tap();await page.locator(`.lesson-page[data-lesson="${want}"]`).waitFor({timeout:20000});await page.waitForTimeout(500);path.push(await where(page));
    }
    await page.locator('.chapter-switch button').nth(0).waitFor();
    const s=await saved(page);
    check('교사용 도구: 별·기록 없이 활동 5·9 입장',banner&&dock===2&&path.includes('lesson/4')&&path.at(-1)==='lesson/8',`${path.join(' → ')} · 시설 안 활동 버튼 ${open3}개 열림`);
    await predict(page);const length=await trackTap(page,'#ruler-length',.03);await page.locator('[data-action="pluck"]').first().tap();await page.waitForTimeout(600);
    check('교사용 도구: 들어간 실험이 조작됨',length==='6'&&await page.locator('#ruler-scope .vibe-chip b').textContent()==='빠르게',`길이 ${length} cm`);
    check('교사용 도구: 학생 기록은 그대로',Object.keys(s?.evidence||{}).length===0&&!s?.settings?.admin,`저장된 증거 ${Object.keys(s?.evidence||{}).length}개`);
    await page.reload({waitUntil:'domcontentloaded'});await closeRotate(page);await page.waitForTimeout(500);
    check('교사용 도구: 새로 고치면 학생 모드',!await page.locator('.admin-dock').count()&&['home','map'].includes(await where(page)),await where(page));
  });
  await step('기록이 있으면 별 없이 다시 실험',async()=>{
    await seed(page,20,'lesson/4');await page.waitForSelector('.lesson-page[data-lesson="4"]');await page.waitForTimeout(450);
    const before=await trackTap(page,'#force',.97);await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(700);
    const s=await saved(page);
    check('완료한 활동 다시 실험(지도 별 0개)',before==='3'&&await where(page)==='lesson/4'&&Object.keys(s.evidence).length===20,`세기 ${before} · 증거 ${Object.keys(s.evidence).length}/20 유지`);
  });
  await step('소리 꺼짐 안내',async()=>{
    await seed(page,4,'lesson/4','s.settings.muted=true');await page.waitForSelector('.lesson-page[data-lesson="4"]');await predict(page);
    await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(700);
    const bar=page.locator('.experiment-audio-notice'),text=await bar.locator('p').textContent(),shown=await bar.isVisible(),retry=await bar.locator('[data-action="audio-retry"]').isVisible();
    await look(page,view,'lesson-5-muted');
    await bar.locator('[data-action="audio-dismiss"]').tap();await page.waitForTimeout(300);await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(700);
    check('소리 꺼짐: 안내가 뜨고 한 번 닫으면 다시 안 뜸',shown&&/꺼짐/.test(text)&&!retry&&!await bar.isVisible()&&await page.locator('#force-scope .vibe-chip').isVisible(),`「${text}」 · 다시 듣기 ${retry?'보임':'숨김'}`);
  });
  await context.close();

  ({context,page}=await open(view,'reduce',{volume:false}));
  await step('큰 소리 전 음량 안내',async()=>{
    await seed(page,4);await page.waitForSelector('.lesson-page[data-lesson="4"]');await predict(page);
    await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(700);const soft=await page.locator('.volume-notice').count();
    await trackTap(page,'#force',.97);await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(600);
    const first=await page.locator('dialog.volume-notice[open]').count();await look(page,view,'volume-notice');
    await back(page);const afterBack=[await page.locator('.volume-notice').count(),await where(page),await page.evaluate(()=>sessionStorage.getItem('ullim-volume-ok'))];
    await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(600);const again=await page.locator('dialog.volume-notice[open]').count();
    // While the note is open no coach line is read; the answer plays the held sound before anything else.
    await page.waitForTimeout(1500);const engine=()=>page.evaluate(async()=>{const {sound,voice}=await import('/src/app.js');return {voice:voice.playing,held:sound.loudHeld,sounding:sound.nodes.length>0||sound.holdUntil>Date.now()};});
    const waiting=await engine();
    await fastTap(page,'.volume-notice .primary',2);await page.waitForTimeout(450);const answered=await engine();await page.waitForTimeout(250);
    const kept=await page.evaluate(()=>sessionStorage.getItem('ullim-volume-ok'));
    await page.locator('[data-action="hit"]').tap();await page.waitForTimeout(600);const later=await page.locator('.volume-notice').count();
    check('큰 소리 전 음량 안내',soft===0&&first===1&&afterBack.join()==='0,lesson/4,'&&again===1&&kept==='1'&&later===0&&waiting.held&&!waiting.voice&&!waiting.sounding&&!answered.held&&answered.sounding&&!answered.voice,
      `약하게 ${soft} · 세게 ${first} · 뒤로 뒤 ${afterBack.join('/')} · 다시 ${again} · 확인 뒤 ${later} · 창 열린 동안 대사 ${waiting.voice||'없음'}·소리 ${waiting.sounding?'남':'보류'} · 답한 뒤 소리 ${answered.sounding?'남':'안 남'}·대사 ${answered.voice||'기다림'}`);
  });
  await context.close();

  ({context,page}=await open(view,'no-preference'));
  await step('뒤로: 3D 달리기',async()=>{
    await seed(page,3);
    const ready=await page.waitForFunction(()=>Boolean(document.querySelector('.run-stage')?.runProbe?.()),null,{timeout:20000}).then(()=>true,()=>false);
    await page.waitForTimeout(600);await back(page);
    check('뒤로: 3D 달리기에서 지도로',await where(page)==='map'&&!await page.locator('.run-stage').count(),`${ready?'3D':'2D'} · ${await where(page)} · 남은 3D 무대 ${await page.locator('.run-stage').count()}`);
  });
  await context.close();
}

/** One facility: walk in from the map, press on past its last activity, beat the villain, move, and walk to the next place. */
// 2026-12-24: every core question is checked as it is answered: a wrong pick shows a hint and closes the options, names no answer.
async function finalCore(page,step,view){
  const {finalTasks}=await import('../src/data.js'),pick=(q,k)=>page.locator(`[data-action="final-choice"][data-question="${q}"][data-choice="${k}"]`).tap(),shot=n=>page.screenshot({path:path.join(out,'shots',`${view}-final-${n}.png`)});
  step('소리 코어에 손가락이 없다',!await page.locator('.tap-cue').count());await shot('start');
  for(const [q,t] of finalTasks.entries()){
    const card=page.locator('.final-task');await page.locator(`[data-question="${q}"]`).first().waitFor();
    await pick(q,(t.answer+1)%3);const text=await card.innerText();
    step(`문제 ${q+1}: 틀리면 힌트만 주고 정답은 안 알려 준다`,text.includes(t.hint)&&!text.includes(t.why)&&!await page.locator('.is-right').count()&&await page.locator('[data-action="final-choice"]:enabled').count()===0);
    if(q===0||q===3)await shot(`${q+1}-wrong`);
    await page.locator('.final-evidence-hint [data-action="final-retry"]').tap();await page.locator('.modal-notebook .modal-heading [data-action="close"]').tap();await pick(q,t.answer);
    step(`문제 ${q+1}: 맞으면 코어가 켜진다`,(await page.locator('.final-progress').innerText())===`${q+1} / 5`&&(await card.innerText()).includes(t.why));
    if(q===0||q===4)await shot(`${q+1}-right`);
    if(q<4)await page.locator('[data-next]').tap();
  }
  await page.locator('[data-action="restore"]').tap();await page.locator('.cert-paper:not(.preview)').waitFor();
  if(await page.locator('dialog #finale-video').count())await page.locator('dialog .film-skip').tap();
  step('인증서에 손가락이 없다',!await page.locator('.tap-cue').count());await page.waitForTimeout(2500);await shot('certificate');
}
async function mapReturn(view,stage){
  const {context,page}=await open(view,'no-preference'),label=`${view} 시설 ${stage+1}`,step=(name,ok,detail='')=>checks.push({view,name:`${label}: ${name}`,ok:Boolean(ok),detail});
  const route=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).lastRoute,KEY),hits=()=>page.evaluate(([k,n])=>JSON.parse(localStorage.getItem(k)).mapHits?.[n]||0,[KEY,stage]);
  const at=want=>page.waitForFunction(([k,w])=>JSON.parse(localStorage.getItem(k)).lastRoute===w,[KEY,want],{timeout:40000});
  try{
    // Odd facilities are entered from the map, even ones without it (start and resume): the villain must be in reach both ways.
    const fromMap=stage%2===1;
    await seed(page,(stage+1)*4,fromMap?'map':`lesson/${stage*4}`,`s.mapHits={${Array.from({length:stage},(_,n)=>`${n}:3`).join(',')}}`);
    if(fromMap){await page.waitForFunction(()=>document.querySelector('.map-load-state')?.hidden);await page.locator(`.map-node[data-stage="${stage}"]`).dispatchEvent('click');}
    await at(`lesson/${stage*4}`);await page.locator('.lesson-page:visible,[data-action="resume"]:visible,[data-action="start"]:visible').first().waitFor({timeout:40000}); // a live address paints later than the local server
    if(!await page.locator('.lesson-page').count()){await page.locator('[data-action="resume"],[data-action="start"]').first().tap();await page.locator('.lesson-page').waitFor();}
    for(let n=1;n<4;n++){await page.waitForTimeout(450);await page.locator('[data-action="continue"]').tap();await at(`lesson/${stage*4+n}`);}
    await page.waitForTimeout(450);await page.locator('[data-action="continue"]').tap();
    await page.locator('dialog.modal-concept .modal-footer .primary').tap();await page.waitForTimeout(500);
    step('끝나면 지도로 돌아온다',await route()==='map',await route());
    step('지난 활동의 손가락이 남지 않는다',!await page.locator('.tap-cue').count());
    const attack=page.locator('.map-encounter-attack');await attack.waitFor({state:'visible'});
    await page.screenshot({path:path.join(out,'shots',`${view}-map-${stage+1}-villain.png`)});
    for(let n=1;n<=3;n++){await attack.tap();await page.waitForFunction(([k,s,n])=>(JSON.parse(localStorage.getItem(k)).mapHits?.[s]||0)>=n,[KEY,stage,n]);await page.waitForTimeout(650);}
    step('세 번 치면 악당이 물러난다',await hits()===3);
    await page.locator('.rc-take.is-ready').tap({force:true}); // it bobs, so it never counts as still
    if(stage===4){await page.locator('.rc-complete').waitFor();await page.waitForTimeout(800);await page.locator('.rc-take.is-ready').tap({force:true});}
    await page.waitForFunction(()=>!document.querySelector('.rc-layer')&&!document.querySelector('#app[inert]'));
    step('새 카드를 넣으면 지도가 다시 열린다',await route()==='map');
    // Walking: the camera follows the explorer, so a held arrow key moves the painted world or the explorer on it.
    const picture=()=>page.evaluate(()=>{const c=document.querySelector('#world');return c.getContext('2d').getImageData(0,0,c.width,c.height).data.reduce((h,v,i)=>i%97?h:(h*31+v)|0,7)+getComputedStyle(document.querySelector('.map-world')).transform;});
    const before=await picture();for(const key of ['ArrowDown','ArrowLeft']){await page.keyboard.down(key);await page.waitForTimeout(350);await page.keyboard.up(key);}
    step('방향키로 움직인다',await picture()!==before&&await route()==='map',await route());
    await page.screenshot({path:path.join(out,'shots',`${view}-map-${stage+1}-free.png`)});
    const next=stage===4?'final':`lesson/${(stage+1)*4}`;
    await page.locator('.map-next').tap();await at(next);step('걸어서 다음 곳에 들어간다',true,next);
    if(stage===4)await finalCore(page,step,view);
  }catch(error){step('흐름',false,`${await route().catch(()=>'')} ${String(error).slice(0,220)}`);await page.screenshot({path:path.join(out,'shots',`${view}-map-${stage+1}-fail.png`)}).catch(()=>{});}
  await context.close();
}

try{
  if(doing('geometry'))for(const view of chosen)await geometry(view);
  if(doing('input'))for(const view of chosen)await input(view);
  if(doing('map'))for(const view of chosen)await Promise.all([0,1,2,3,4].map(stage=>mapReturn(view,stage)));
}finally{
  await browser.close();server?.kill();
  const hard=findings.filter(f=>HARD.has(f.type));
  const failed=checks.filter(c=>!c.ok);
  await writeFile(path.join(out,'results.json'),JSON.stringify({run,base,views:chosen,hard:hard.length,failed:failed.length,findings,runtime,checks,texts},null,1));
  console.log(`\n끝: 문제 ${hard.length} · 입력 점검 ${checks.length-failed.length}/${checks.length} · 스크롤 필요 ${findings.filter(f=>f.type==='needs-scroll').length} · 작은 버튼 ${findings.filter(f=>f.type==='small').length} · 런타임 오류 ${runtime.length} → ${path.join(out,'results.json')}`);
}
