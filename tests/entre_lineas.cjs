const playwright=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
async function checkBrowser(engine){
 const browserType=playwright[engine];
 console.log('Entre líneas · '+engine);
 const browser=await browserType.launch({channel:process.env.CHROME?'chrome':undefined,downloadsPath:process.env.QA?path.resolve(process.env.QA,'descargas'):undefined});
 try{
 const p=await browser.newPage({viewport:{width:1380,height:940}});
 p.setDefaultTimeout(12000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ancho de página');
 const first=sel=>p.locator(sel).first();
 const query=async value=>{await p.fill('#q',value);await p.press('#q','Enter')};
 const results=()=>p.locator('#results article').evaluateAll(nodes=>nodes.map(el=>el.dataset.issue));
 const audit=async label=>{
   if(!process.env.AXE||engine!=='chromium')return;
   const failures=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
   assert.deepEqual(failures,[],label);
 };
 const snap=async name=>{if(process.env.QA)await p.screenshot({path:process.env.QA+'/'+name+'.png'})};
 await p.goto(pathToFileURL(path.resolve(__dirname,'../docs/entre-lineas/index.html')).href);
 console.log(await p.innerText('#scope'));
 await p.evaluate(()=>{
   if(!window.ediciones?.length||ediciones.length<170||ediciones.some((d,n)=>d.n!==n||!d.title||!d.rows.length||!/^https:\/\/estrategiabyaleph\.substack\.com\/p\/[a-z0-9-]+$/.test(d.url)||isNaN(Date.parse(d.date))))throw Error('Datos inválidos');
 });
 await snap('portada');
 if(process.env.AXE&&engine==='chromium')await p.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 await audit('Portada');
 for(const w of [320,390,768,1024,1440]){
   await p.setViewportSize({width:w,height:860});await check();
   if(w===390)await snap('movil');
   await p.click('[data-mode=compare]');await check();
   await p.click('[data-mode=history]');await check();
   await p.click('[data-mode=search]');await p.selectOption('#section','forecast');await check();
   await p.click('#reset');
 }
 await p.setViewportSize({width:390,height:844});
 for(const [a,b] of [['Chat GPT','ChatGPT'],['Open AI','OpenAI'],['renta básica','renta basica']]){
   await query(a);const list=await results();assert(list.length>0);
   await query(b);assert.deepEqual(await results(),list);
 }
 await query('número 68');assert.deepEqual(await results(),['68']);
 await query('#170');assert.deepEqual(await results(),['170']);
 assert.equal(await first('article time').getAttribute('datetime'),'2026-12-30');
 assert.equal(await first('article h3 a').getAttribute('href'),'https://estrategiabyaleph.substack.com/p/estrategia-170-feliz-2027-el-anuario');
 assert.equal(await p.locator('article a[href*="memes/"]').count(),0);
 await query('estrategIA #169');assert.deepEqual(await results(),['169']);
 await p.click('article summary');await p.waitForSelector('article blockquote');
 assert.equal(await p.locator('article [data-save]').count(),await p.evaluate(()=>ediciones.find(d=>d.n===169).rows.length));
 await first('.fragment [data-save]').click();
 await p.click('#book');assert.equal(await p.locator('#saved article').count(),1);
 await p.click('[data-remove]');await p.keyboard.press('Escape');
 assert(await p.isVisible('.fragment'));assert.equal(await first('.fragment [data-save]').getAttribute('aria-pressed'),'false');
 await p.click('#clear');await p.click('#more');assert.equal((await results()).length,14);
 await p.click('#to-search');assert.equal(await p.evaluate(()=>document.activeElement.id),'q');
 for(const s of ['Agentes de IA','Desinformación','Renta básica','Robots humanoides en China']){
   await p.click('[data-query="'+s+'"]');assert(await p.locator('article').count()>0);console.log(s,await p.innerText('#status'));
 }
 assert.match(await first('article').innerText(),/humanoide/i);
 await p.click('[data-mode=timeline]');
 assert.match(await first('article').innerText(),/#6\b/);
 const chart=()=>p.locator('.bars [aria-pressed]').allTextContents();
 const before=await chart();await p.click('[data-year="2023"]');assert.deepEqual(await chart(),before);
 await audit('Evolución');await check();await p.click('[data-year="2023"]');
 await p.selectOption('#section','forecast');assert.match(await first('article').innerText(),/2027/);
 await p.selectOption('#section','');
 await first('[data-follow]').click();assert.doesNotMatch(await first('article').innerText(),/#6\b/);
 const follow=await results();
 await p.click('#book');await p.click('#return');
 assert.deepEqual(await results(),follow);assert(await p.isVisible('#back'));
 await p.click('#back');await p.click('[data-year="2023"]');assert.equal(await p.locator('article').count(),1);
 await p.click('[data-mode=compare]');await p.fill('#draft','La apuesta de Gary Marcus y Miles Brundage');await p.click('#compare .solid');
 assert.match(await first('article').innerText(),/#68\b/);
 assert(!(await results()).includes('141'));await audit('Comparación');
 await first('.save').click();await p.click('#book');await p.fill('#notes','Prueba privada <img src=x>');
 await audit('Cuaderno');await check();
 assert(!await p.evaluate(()=>JSON.stringify(localStorage).includes('La apuesta de Gary Marcus y Miles Brundage')));
 await p.reload();await p.click('#book');assert.equal(await p.inputValue('#notes'),'Prueba privada <img src=x>');
 assert.equal(await p.locator('#saved article').count(),1);
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
 assert.match(fs.readFileSync(await download.path(),'utf8'),/Prueba privada[\s\S]*https:\/\/estrategiabyaleph/);
 await p.click('#return');await p.click('[data-mode=history]');await p.fill('#ref','2026-12-27');assert.equal((await results()).length,3);
 await p.click('[data-mode=search]');await p.fill('#q','#169');await p.press('#q','Enter');
 assert.equal((await results()).length,1);await p.click('#results article summary');
 await p.selectOption('#section','2');assert.match(await first('article').innerText(),/IA en acción/i);
 await p.click('#reset');assert.equal(await p.inputValue('#q'),'#169');
 await query('zzznoexiste');assert.equal((await results()).length,0);
 await p.click('#retry');assert.equal(await p.evaluate(()=>document.activeElement.id),'q');
 assert.deepEqual(errors,[]);
 await p.goto(pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href);
 await p.selectOption('#filter-type','archivo');assert(await p.isVisible('#entre-lineas'));
 assert.equal(await p.locator('.site-nav [href="entre-lineas/"]').count(),1);
 await p.locator('#entre-lineas').scrollIntoViewIfNeeded();
 if(process.env.QA) await p.locator('#entre-lineas').screenshot({path:process.env.QA+'/ficha.png'});
 console.log('OK');
 }finally{await browser.close()}
}
(async()=>{
 const engines=process.argv.includes('--all')?['chromium','firefox','webkit']:[process.env.ENGINE||'chromium'];
 for(const engine of engines)await checkBrowser(engine);
})().catch(err=>{console.error(err);process.exitCode=1});
