'use strict';
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const docs = (window.ediciones || []).sort((a,b)=>a.n-b.n);
if(!docs.length || docs.some((d,i)=>d.n!==i) || docs.at(-1).n < 169){
  $('warning').hidden=false;
  $('warning').textContent='No se ha podido cargar todo el archivo. Recarga la página para volver a intentarlo.';
  return;
}
const fmt = new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'UTC'});
const date = d => fmt.format(new Date(d.date));
const num = d => d.n ? '#'+d.n : 'Bienvenida';
const sections=['Artículo y editorial','Actualidad','IA en acción'];
const years=[...new Set(docs.map(d=>d.date.slice(0,4)))];
const norm = t => t.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const stop=new Set('el la de en al un su se le me lo es ya mi no si que las los del con por hay eso para una unos unas mas como este esta estos estas son fue han tiene hace hacer donde entre sus cuando sobre desde antes tras hasta quien sera puede podria ano anos primer primera nuevo nueva mundo como todo todos otras otros cada hoy tambien muy dos ser nos hemos esto sobre inteligencia artificial estrategia contamos dijo hablamos'.split(' '));
const stem = w => w.length>5 ? w.replace(/ciones$/,'cion').replace(/([aeiout])s$/,'$1') : w;
const words = s => norm(s).match(/[a-z0-9]{2,}/g)||[];
const clean = s => words(s).filter(w=>!stop.has(w)).map(stem);
const tokenise = s => new Set(words(s).map(stem));
const rows=[], freq=new Map(), form=new Map();
for(const d of docs){
  d.tokens=tokenise(d.title);
  d.rows.forEach(([section,t],i)=>{
    const tokens=tokenise(t);
    for(const w of words(t))if(!form.has(stem(w)))form.set(stem(w),w);
    for(const w of tokens)freq.set(w,1+(freq.get(w)||0));
    const forecast=(t.match(/\b20\d\d\b/g)||[]).some(y=>y>d.date.slice(0,4))&&/prevé|espera|aspira|para |antes de|objetivo|apuesta|podr[íá]|será|estima|pron[oó]st|finales|partir de|alcanzar|en 20/i.test(t);
    rows.push({d,i,t,section,tokens,forecast});
  });
}
const weight = w => Math.log((rows.length+1)/(1+(freq.get(w)||0)));
$('year').innerHTML+=years.slice().reverse().map(y=>'<option>'+y+'</option>').join('');
$('scope').textContent=docs.length+' ediciones  ·  '+rows.length.toLocaleString('es-ES',{useGrouping:true})+' extractos  ·  Hasta el '+date(docs.at(-1));
$('ref').value=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
const key='estrategia-entre-lineas-v1';
let note='',pins=[],mode='search',limit=6,timer,toast,after=null,items=[],query='',draft='',terms=[];
const blocked=()=>{ $('warning').hidden=false; $('warning').textContent='No se ha podido guardar el cuaderno en este navegador. Descárgalo antes de salir.'; };
try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  note=typeof saved.note==='string'?saved.note:'';
  pins=(saved.pins||[]).map(([n,t])=>rows.find(r=>r.d.n===n&&r.t===t)).filter(Boolean);
}catch{blocked()}
function save(){
  try{localStorage.setItem(key,JSON.stringify({note,pins:pins.map(r=>[r.d.n,r.t])}));}catch{blocked()}
}
function tell(msg){$('toast').textContent=msg;clearTimeout(toast);toast=setTimeout(()=>$('toast').textContent='',2400)}
function highlight(t){
  return esc(t).replace(/[\p{L}\d]+/gu,w=>terms.includes(stem(norm(w)))?'<mark>'+w+'</mark>':w);
}
function rank(text){
  const count=new Map();
  for(const w of clean(text))count.set(w,1+(count.get(w)||0));
  const score=w=>weight(w)*Math.sqrt(count.get(w));
  terms=[...count.keys()].filter(w=>freq.has(w)||docs.some(d=>d.tokens.has(w))).sort((a,b)=>score(b)-score(a)).slice(0,22);
  if(!count.size)terms=[...tokenise(text)].slice(0,5);
  const number=text.match(/^#?(\d{1,3})$/);
  const exact=norm(text);
  const hits=new Map();
  for(const r of rows){
    if($('year').value&&!r.d.date.startsWith($('year').value))continue;
    const section=$('section').value;
    if(section==='forecast'?!r.forecast:section&&String(r.section)!==section)continue;
    if(after!==null&&r.d.n<=after)continue;
    if(number&&r.d.n!==Number(number[1]))continue;
    let points=0, matched=0;
    for(const w of terms){
      const inText=r.tokens.has(w),title=r.d.tokens.has(w)&&!$('section').value;
      if(inText||title){matched++;points+=(inText?1:0.72)*Math.max(0.1,weight(w));}
    }
    if(!number&&text){
      if(!matched||(!terms.length&&count.size))continue;
      if(mode!=='compare'&&count.size<=4&&matched<count.size)continue;
      if(mode==='compare'&&terms.length>3&&matched<2)continue;
      if(norm(r.t).includes(exact))points+=5;
      if(norm(r.d.title).includes(exact))points+=4;
    }
    if(!hits.has(r.d))hits.set(r.d,[]);
    hits.get(r.d).push({r,points:points*(1+matched/5)});
  }
  return [...hits.values()].map(list=>{
    list.sort((a,b)=>b.points-a.points);
    return {r:list[0].r,more:list.slice(1,5).map(x=>x.r),score:list[0].points};
  }).sort((a,b)=>mode==='timeline'?a.r.d.n-b.r.d.n:b.score-a.score||b.r.d.n-a.r.d.n);
}
function connections(list){
  const related=new Map();
  for(const {r} of list.slice(0,12)){
    for(const w of r.tokens)if(w.length>4&&!stop.has(w)&&!terms.includes(w)&&weight(w)>2.8)
      related.set(w,(related.get(w)||0)+1);
  }
  return [...related].filter(([,n])=>n>=2).sort(([a,x],[b,y])=>y*weight(b)-x*weight(a)).slice(0,4).map(([w])=>form.get(w));
}
function card(entry){
  const {r,more=[]}=entry,d=r.d,k=items.push(r)-1;
  const saved=pins.includes(r);
  const memes=d.memes.map((m,i)=>'<a href="../memes/'+m+'/">Ver meme'+(d.memes.length>1?' '+(i+1):'')+'</a>').join('');
  return '<article><div class="meta"><b>'+num(d)+'</b><time datetime="'+d.date+'">'+date(d)+'</time><span>'+sections[r.section]+'</span></div>'+
  '<h3><a href="'+d.url+'">'+highlight(d.title)+'</a></h3><p>'+highlight(r.t)+'</p>'+
  (more.length?'<details><summary>Más extractos de esta edición</summary>'+more.map(a=>'<blockquote>'+highlight(a.t)+'</blockquote><button data-save="'+(items.push(a)-1)+'">'+(pins.includes(a)?'Quitar del cuaderno':'+ Guardar extracto')+'</button>').join('')+'</details>':'')+
  '<div class="row actions"><a href="'+d.url+'">Leer original ↗</a>'+memes+
  (mode!=='book'&&d.n<docs.at(-1).n?'<button data-follow="'+k+'">Seguir el hilo →</button>':'')+
  '<button class="save" aria-pressed="'+saved+'" data-save="'+k+'">'+(saved?'Quitar del cuaderno':'+ Guardar')+'</button></div></article>';
}
function sidebar(list){
  const links=connections(list);
  const t=norm(terms.join(' '));
  const paths=[
    [/europa|ue\b|gobern|regul|ministr|soberan/,'atlas-ia-ue/','Atlas de la gobernanza de la IA en la UE'],
    [/renta|empleo|trabajo|laboral|salario/,'renta-basica/','Renta básica en la era de la IA'],
    [/partido|eleccion|programa|voto/,'#entre-programas','Entre programas'],
    [/alcald|municip|ayuntam|ciudad/,'#ribera-del-molino','La ribera del Molino'],
    [/gobiern|poder|politic|legislat/,'legislatura-ia/','La legislatura de la IA']
  ];
  $('related').innerHTML=(links.length&&terms.length?'<h2>Otras pistas</h2><p>Palabras que se repiten en los resultados.</p>'+links.map(x=>'<button data-query="'+esc(x)+'">'+esc(x)+' →</button>').join('')+'<hr>':'')+
    '<p class="eyebrow">En el laboratorio</p><h2>Lecturas cruzadas</h2>'+
    paths.filter(([re])=>re.test(t)).map(([,url,label])=>'<a href="../'+url+'">'+label+' →</a>').join('')+
    '<a href="../memes/">Los memes de estrategIA →</a><a href="../historias/">Archivo historIAs →</a><a href="../#proyectos">Todos los proyectos →</a>'+
    '<a href="https://institucioneducativaaleph.com/encuentra-todas-las-herramientas-de-ia-mostradas-en-nuestra-newsletter-estrategia/">Herramientas recomendadas ↗</a><hr>'+
    '<h2>Una pista</h2><p>'+({book:'Guarda una copia en Markdown para conservar tus fuentes y tus notas fuera del navegador.',timeline:'Cada barra cuenta ediciones con alguna coincidencia. Pulsa sobre ella para leer las de ese año.',history:'Buscamos la edición más cercana al mismo día de cada año, con un margen de una semana.',compare:'Compara el vocabulario de la noticia con los extractos. Revisa las fechas y el contexto antes de sacar conclusiones.'}[mode]||'Busca por número, por ejemplo #68. Con «Seguir el hilo» podrás rastrear un asunto en las ediciones posteriores.')+'</p><a href="#metodo">Cómo funciona el archivo</a>';
}
function historyList(){
  const ref=$('ref').value;
  if(!ref)return [];
  const result=[];
  for(const y of years.slice().reverse()){
    const age=Number(ref.slice(0,4))-Number(y);
    if(age<1)continue;
    const target=Date.parse(y+ref.slice(4));
    const distance=d=>Math.abs(Date.parse(d.date)-target);
    const d=docs.filter(d=>distance(d)<=7*86400000).sort((a,b)=>distance(a)-distance(b))[0];
    if(d){
      const entry=rows.filter(r=>r.d===d);
      result.push({r:entry[0],more:entry.slice(1,4),label:'Hace '+(age===1?'un año':age+' años')});
    }
  }
  return result;
}
function render(){
  clearTimeout(timer);
  $('count').textContent=pins.length;
  $('book').setAttribute('aria-pressed',mode==='book');
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  const book=mode==='book',history=mode==='history',compare=mode==='compare',line=mode==='timeline';
  $('query').hidden=book||history;
  $('search').hidden=compare;
  $('compare').hidden=!compare;
  $('history').hidden=!history;
  $('section').hidden=$('year').hidden=book||history;
  $('examples').hidden=compare;
  $('reset').textContent=book?'Volver a explorar':'Limpiar';
  $('reset').hidden=history;
  terms=[];items=[];
  const text=compare?draft:query;
  let html='',list=[],message='';
  if(book){
    $('heading').textContent='Mi cuaderno';
    list=pins.map(r=>({r}));
    message='Las notas y los extractos se guardan en este navegador.';
    html='<div class="sheet"><label for="notes">Mis notas</label><textarea rows="4" id="notes">'+esc(note)+'</textarea><div class="row"><button id="download" class="solid">Descargar Markdown</button><button id="copy">Copiar con fuentes</button><button id="delete">Vaciar cuaderno</button></div></div>';
  }else if(history){
    $('heading').textContent='Por estas fechas';
    list=historyList();
    message='La edición más próxima a la fecha elegida en cada año anterior.';
  }else{
    $('heading').textContent=after!==null?'Después de '+num(docs[after]):compare?'Antecedentes':line?'Evolución':text?'Resultados':'Últimas ediciones';
    if(!compare||text)list=rank(text);
    message=compare&&!text?'Introduce un texto para empezar.':list.length+(list.length===1?' edición':' ediciones')+(line?' · De la más antigua a la más reciente':text?' · Por relevancia':' · De la más reciente a la más antigua');
    if($('section').value==='forecast')message+=' · Posibles previsiones y objetivos. Comprueba en el original quién los formuló.';
    if(after!==null)html+='<button id="back">← Volver a la consulta anterior</button>';
    if(line&&list.length){
      const bins=years.map(y=>[y,list.filter(e=>e.r.d.date.startsWith(y)).length]);
      const max=Math.max(...bins.map(([,n])=>n));
      html+='<div class="bars">'+bins.map(([y,n])=>'<button data-year="'+y+'" '+(n?'':'disabled')+' aria-label="'+y+', '+n+' ediciones"><span>'+y+'</span><i style="width:'+n/max*100+'%"></i>'+n+'</button>').join('')+'</div>';
      if($('year').value)html+='<button data-year="">Ver todos los años</button>';
    }
  }
  if(!list.length&&(!compare||text))html+='<p class="sheet">'+(book?'Pulsa «+ Guardar» en cualquier resultado para conservarlo aquí.':history?'No hay ediciones cercanas a esa fecha en años anteriores.':after!==null?'No aparecen más coincidencias en las ediciones posteriores.':'Sin coincidencias. Prueba con menos palabras o quita los filtros.')+'</p>';
  const total=book?list.length:limit;
  html+=list.slice(0,total).map(e=>(e.label?'<h3 class="period">'+e.label+'</h3>':'')+card(e)).join('');
  if(list.length>total)html+='<button id="more">Ver más ediciones</button>';
  $('status').textContent=message;
  $('results').innerHTML=html;
  if(book)$('notes').oninput=e=>{note=e.target.value;save()};
  sidebar(list);
}
function jump(){
  $('heading').focus({preventScroll:true});
  $('workspace').scrollIntoView({block:'start'});
}
function filters(){ $('year').value=$('section').value=''; }
function change(next){
  mode=next;after=null;limit=6;
  if(next==='timeline'&&!query){query='Desinformación';$('q').value=query}
  if(next==='compare'||next==='history')filters();
  render();
}
function search(value){
  query=value.trim();$('q').value=value;limit=6;after=null;
  if(mode!=='timeline')mode='search';
  render();
}
function notebook(){
  return '# Entre líneas · estrategIA\n\n'+note+'\n\n'+pins.map(r=>'## '+num(r.d)+' · '+r.d.title+'\n\n> '+r.t+'\n\n['+date(r.d)+' · Leer edición original]('+r.d.url+')').join('\n\n');
}
let previous;
$('examples').innerHTML='<span>Prueba con</span>'+['Agentes de IA','Desinformación','Robots humanoides en China','Renta básica'].map(s=>'<button data-query="'+s+'">'+s+'</button>').join('');
$('search').onsubmit=e=>{e.preventDefault();search($('q').value);jump()};
$('q').oninput=()=>{clearTimeout(timer);query=$('q').value.trim();timer=setTimeout(()=>search($('q').value),180)};
$('compare').onsubmit=e=>{e.preventDefault();draft=$('draft').value.trim();limit=6;render();jump()};
$('draft').oninput=()=>{if(draft){draft='';render()}};
$('erase').onclick=()=>{$('draft').value=draft='';render();$('draft').focus()};
$('ref').onchange=render;
$('section').onchange=$('year').onchange=()=>{limit=6;render()};
$('book').onclick=()=>{change(mode==='book'?'search':'book');$('consulta').scrollIntoView();};
$('reset').onclick=()=>{
  if(mode==='book'){change('search');return}
  filters();query=$('q').value=draft=$('draft').value='';after=null;limit=6;render();
  $(mode==='compare'?'draft':'q').focus();
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const a=b.dataset;
  if(a.mode){change(a.mode);return}
  if(a.query){
    filters();search(a.query);
    if(b.closest('aside'))$('consulta').scrollIntoView();
  }
  if('year' in a){$('year').value=a.year;limit=6;render();jump()}
  if('save' in a){
    const r=items[a.save],was=pins.includes(r);
    pins=was?pins.filter(x=>x!==r):[...pins,r];save();
    if(mode==='book')render();
    else{
      $('count').textContent=pins.length;
      b.textContent=was?'+ Guardar':'Quitar del cuaderno';
      b.setAttribute('aria-pressed',!was);
    }
    tell(was?'Extracto retirado':'Extracto guardado');
  }
  if('follow' in a){
    const r=items[a.follow];
    previous={query,mode,year:$('year').value,section:$('section').value,after,limit,previous};
    const candidates=[...new Set(clean(r.t))].filter(w=>freq.get(w)>1&&w.length>3);
    const wordsToFollow=candidates.filter(w=>terms.includes(w)).slice(0,3);
    if(!wordsToFollow.length)wordsToFollow.push(...candidates.sort((a,b)=>weight(b)-weight(a)).slice(0,2));
    query=$('q').value=wordsToFollow.map(w=>form.get(w)).join(' ')||r.d.title;
    mode='timeline';after=r.d.n;limit=6;filters();render();$('consulta').scrollIntoView();
  }
  if(b.id==='back'){
    const p=previous;query=$('q').value=p.query;mode=p.mode;after=p.after;limit=p.limit;previous=p.previous;
    $('year').value=p.year;$('section').value=p.section;render();$('consulta').scrollIntoView();
  }
  if(b.id==='more'){
    const n=limit;limit+=8;render();
    $('results').querySelectorAll('article')[n]?.querySelector('a').focus({preventScroll:true});
  }
  if(b.id==='download'){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([notebook()],{type:'text/markdown;charset=utf-8'}));
    link.download='Entre-lineas-estrategIA.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  }
  if(b.id==='copy'){
    try{await navigator.clipboard.writeText(notebook());tell('Cuaderno copiado')}catch{tell('Utiliza Descargar Markdown')}
  }
  if(b.id==='delete'&&confirm('¿Borrar las notas y todos los extractos guardados?')){pins=[];note='';save();render()}
});
function openMethod(){if(location.hash==='#metodo')$('metodo').open=true}
window.addEventListener('hashchange',openMethod);
openMethod();
render();
})();
