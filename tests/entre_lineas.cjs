const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:process.env.CHROME?'chrome':undefined,downloadsPath:process.env.QA?path.resolve(process.env.QA,'descargas'):undefined});
 try{
 const p=await browser.newPage({viewport:{width:1380,height:940}});
 p.setDefaultTimeout(12000);
 const errors=[];
 p.on('pageerror',e=>{errors.push(String(e));console.error(e)});
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ancho de página');
 const first=sel=>p.locator(sel).first();
 const snap=async name=>{if(process.env.QA)await p.screenshot({path:process.env.QA+'/'+name+'.png'})};
 await p.goto(pathToFileURL(path.resolve(__dirname,'../docs/entre-lineas/index.html')).href);
 console.log(await p.innerText('#scope'));
 await p.evaluate(()=>{
   if(!window.ediciones?.length||ediciones.length<170||ediciones.some((d,n)=>d.n!==n||!d.title||!d.rows.length||!/^https:\/\/estrategiabyaleph\.substack\.com\/p\/[a-z0-9-]+$/.test(d.url)||isNaN(Date.parse(d.date))))throw Error('Datos inválidos');
 });
 await snap('portada');
 for(const w of [320,390,768,1024,1440]){
   await p.setViewportSize({width:w,height:860});await check();
   if(w===390)await snap('movil');
 }
 for(const s of ['Agentes de IA','Desinformación','Renta básica','Robots humanoides en China']){
   await p.click('[data-query="'+s+'"]');assert(await p.locator('article').count()>0);console.log(s,await p.innerText('#status'));
 }
 assert.match(await first('article').innerText(),/humanoide/i);
 await p.click('[data-mode=timeline]');
 assert.match(await first('article').innerText(),/#6\b/);
 await p.selectOption('#section','forecast');assert.match(await first('article').innerText(),/2027/);
 await p.selectOption('#section','');
 await first('[data-follow]').click();assert.doesNotMatch(await first('article').innerText(),/#6\b/);
 await p.click('#back');await p.click('[data-year="2023"]');assert.equal(await p.locator('article').count(),1);
 await p.click('[data-mode=compare]');await p.fill('#draft','La apuesta de Gary Marcus y Miles Brundage');await p.click('#compare .solid');
 assert.match(await first('article').innerText(),/#68\b/);
 await first('.save').click();await p.click('#book');await p.fill('#notes','Prueba privada <img src=x>');
 await p.reload();await p.click('#book');assert.equal(await p.inputValue('#notes'),'Prueba privada <img src=x>');
 assert.equal(await p.locator('article').count(),1);
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#download')]);
 assert.match(fs.readFileSync(await download.path(),'utf8'),/Prueba privada[\s\S]*https:\/\/estrategiabyaleph/);
 await p.click('[data-mode=history]');await p.fill('#ref','2026-12-27');assert.equal(await p.locator('article').count(),3);
 await p.click('[data-mode=search]');await p.fill('#q','#169');await p.press('#q','Enter');
 assert.equal(await p.locator('article').count(),1);await p.click('article summary');
 await p.selectOption('#section','2');assert.match(await first('article').innerText(),/IA en acción/i);
 await p.click('#reset');await p.fill('#q','zzznoexiste');await p.press('#q','Enter');assert.equal(await p.locator('article').count(),0);
 assert.deepEqual(errors,[]);
 await p.goto(pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href);
 await p.selectOption('#filter-type','archivo');assert(await p.isVisible('#entre-lineas'));
 assert.equal(await p.locator('.site-nav [href="entre-lineas/"]').count(),1);
 await p.locator('#entre-lineas').scrollIntoViewIfNeeded();
 if(process.env.QA) await p.locator('#entre-lineas').screenshot({path:process.env.QA+'/ficha.png'});
 console.log('OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
