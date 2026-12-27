'use strict';
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const docs = (window.ediciones || []).sort((a,b)=>a.n-b.n);
if(!docs.length || docs.some((d,i)=>d.n!==i) || docs.at(-1).n < 169){
  $('warning').hidden=false;
  $('warning').innerHTML='No se ha podido cargar el archivo. <a href="./">Volver a intentarlo</a> · <a href="https://estrategiabyaleph.substack.com/archive">Ver la newsletter</a>';
  $('consulta').hidden=$('workspace').hidden=$('book').hidden=true;
  return;
}
const fmt = new Intl.DateTimeFormat('es-ES',{dateStyle:'long',timeZone:'UTC'});
const date = d => fmt.format(new Date(d.date));
const num = d => d.n ? '#'+d.n : 'Bienvenida';
const sections=['Artículo y editorial','Actualidad','IA en acción'];
const years=[...new Set(docs.map(d=>d.date.slice(0,4)))];
const norm = t => t.toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const stop=new Set('el la de en al un su se le me lo es ya mi no si que las los del con por hay eso para una unos unas mas como este esta estos estas son fue han tiene hace hacer donde entre sus cuando sobre desde antes tras hasta quien sera puede podria ano anos primer primera nuevo nueva mundo como todo todos otras otros cada hoy tambien muy dos ser nos hemos esto sobre estrategia contamos dijo hablamos decia deciamos dijimos publicado escribimos'.split(' '));
const stem = w => w.length>5 ? w.replace(/ciones$/,'cion').replace(/([aeiout])s$/,'$1') : w;
const tokenPattern=/\bchat[ -]?gpt\b|\bopen[ -]?ai\b|\bee\.?\s*uu\.?|\bgpt[ -]?\d+[a-z]?(?:\.\d+)?|[\p{L}\d]{2,}/giu;
const keyOf = s => stem(norm(s).replace(/[ -]/g,'').replace(/^ee\.?uu\.?$/,'eeuu'));
const words = s => s.match(tokenPattern)||[];
function clean(s){
  const all=words(s).filter(w=>!stop.has(norm(w))).map(keyOf);
  const useful=all.filter(w=>!['inteligencia','artificial'].includes(w));
  return useful.length?useful:all;
}
const rows=[], freq=new Map(), form=new Map(), byEdition=new Map();
function tokenise(s){
  const tokens=new Set();
  for(const w of words(s)){
    const k=keyOf(w);
    if(!form.has(k))form.set(k,w);
    tokens.add(k);
    if(/^gpt\d/.test(k))tokens.add('gpt');
  }
  return tokens;
}
for(const d of docs){
  d.tokens=tokenise(d.title);
  d.phrase=' '+words(d.title).map(keyOf).join(' ')+' ';
  const edition=[];
  d.rows.forEach(([section,t],i)=>{
    const tokens=tokenise(t);
    for(const w of tokens)freq.set(w,1+(freq.get(w)||0));
    const forecast=(t.match(/\b20\d\d\b/g)||[]).some(y=>y>d.date.slice(0,4))&&/prevé|espera|aspira|para |antes de|objetivo|apuesta|podr[íá]|será|estima|pron[oó]st|finales|partir de|alcanzar|en 20/i.test(t);
    const r={d,i,t,section,tokens,forecast,id:rows.length,phrase:' '+words(t).map(keyOf).join(' ')+' '};
    rows.push(r);edition.push(r);
  });
  byEdition.set(d.n,edition);
}
const weight = w => Math.log((rows.length+1)/(1+(freq.get(w)||0)));
$('year').innerHTML+=years.slice().reverse().map(y=>'<option>'+y+'</option>').join('');
const shortDate=new Intl.DateTimeFormat('es-ES',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
$('scope').textContent=docs.length+' ediciones · '+rows.length.toLocaleString('es-ES',{useGrouping:true})+' extractos · Hasta '+shortDate.format(new Date(docs.at(-1).date));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'}).format(new Date());
$('ref').value=today();
const key='estrategia-entre-lineas-v1';
let note='',pins=[],mode='search',limit=6,timer,toast,after=null,query='',draft='',terms=[],previous=null;
let allHits=[],visible=[],inBook=false,returnY=0,lastFocus=null;
const blocked=()=>{ $('warning').hidden=false; $('warning').textContent='El navegador no ha podido guardar el cuaderno. Descarga una copia antes de salir.'; };
try{
  const saved=JSON.parse(localStorage.getItem(key)||'{}');
  note=typeof saved.note==='string'?saved.note:'';
  // Keep the text of older pins even if a weekly update changes the selection.
  for(const [n,t] of saved.pins||[]){
    if(!byEdition.has(n)||typeof t!=='string')continue;
    pins.push(byEdition.get(n).find(r=>r.t===t)||{d:docs[n],t,section:-1});
  }
}catch{blocked()}
function save(){
  try{localStorage.setItem(key,JSON.stringify({note,pins:pins.map(r=>[r.d.n,r.t])}));return true}
  catch{blocked();return false}
}
function tell(msg){$('toast').textContent=msg;clearTimeout(toast);toast=setTimeout(()=>$('toast').textContent='',2400)}
function highlight(t){
  let html='',pos=0;
  for(const m of t.matchAll(tokenPattern)){
    const k=keyOf(m[0]);
    if(!terms.includes(k)&&!(terms.includes('gpt')&&/^gpt\d/.test(k)))continue;
    html+=esc(t.slice(pos,m.index))+'<mark>'+esc(m[0])+'</mark>';pos=m.index+m[0].length;
  }
  return html+esc(t.slice(pos));
}
const issueNumber=text=>text.match(/^(?:estrategia\s*)?(?:(?:n[uú]mero|n[.º°o]+|edici[oó]n)\s*)?#?\s*(\d{1,3})$/i)?.[1];
function rank(text){
  const compare=mode==='compare';
  const number=issueNumber(text);
  const count=new Map();
  if(number===undefined)for(const w of clean(text))count.set(w,1+(count.get(w)||0));
  const score=w=>weight(w)*Math.sqrt(count.get(w));
  terms=[...count.keys()].filter(w=>freq.has(w)||docs.some(d=>d.tokens.has(w))).sort((a,b)=>score(b)-score(a)).slice(0,22);
  if(!count.size&&number===undefined)terms=[...tokenise(text)].slice(0,5);
  const exact=words(text).map(keyOf).join(' '),section=$('section').value;
  const hits=new Map();
  const minimum=compare?Math.min(3,Math.max(1,Math.ceil(terms.length*.55))):count.size<=4?count.size:Math.min(4,Math.ceil(count.size*.55));
  for(const r of rows){
    if(section==='forecast'?!r.forecast:section&&String(r.section)!==section)continue;
    if(after!==null&&r.d.n<=after)continue;
    if(number!==undefined&&r.d.n!==Number(number))continue;
    let points=0, matched=0;
    for(const w of terms){
      const inText=r.tokens.has(w),title=r.d.tokens.has(w)&&!section;
      if(inText||title){matched++;points+=(inText?1:0.72)*Math.max(0.1,weight(w));}
    }
    if(number===undefined&&text){
      if(!matched||matched<minimum)continue;
      if(r.phrase.includes(' '+exact+' '))points+=5;
      if(!section&&r.d.phrase.includes(' '+exact+' '))points+=4;
    }
    if(!hits.has(r.d))hits.set(r.d,[]);
    hits.get(r.d).push({r,points:points*(1+matched/5)});
  }
  return [...hits.values()].map(list=>{
    list.sort((a,b)=>b.points-a.points);
    return {r:list[0].r,more:list.slice(1).map(x=>x.r),score:list[0].points};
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
function saveButton(r){
  const saved=pins.includes(r);
  return '<button class="save" aria-pressed="'+saved+'" data-save="'+r.id+'" aria-label="Guardar extracto '+(r.i+1)+' de '+num(r.d)+' en el cuaderno">'+(saved?'✓ Guardado':'+ Guardar')+'</button>';
}
function fragments(more){
  return more.map(a=>'<div class="fragment"><div class="row"><small>'+sections[a.section]+'</small>'+saveButton(a)+'</div><blockquote>'+highlight(a.t)+'</blockquote></div>').join('');
}
function card(entry){
  const {r,more=[]}=entry,d=r.d;
  const memes=d.memes.map((m,i)=>'<a href="../memes/'+m+'/">Meme'+(d.memes.length>1?' '+(i+1):'')+'</a>').join('');
  return '<article data-issue="'+d.n+'"><div class="meta"><b>'+num(d)+'</b><time datetime="'+d.date+'">'+date(d)+'</time><span>'+sections[r.section]+'</span></div>'+
  '<h3><a href="'+d.url+'">'+highlight(d.title)+'</a></h3><p>'+highlight(r.t)+'</p>'+
  '<div class="row actions"><a href="'+d.url+'">Leer original ↗</a>'+memes+
  (d.n<docs.at(-1).n?'<button data-follow="'+r.id+'">Seguir el hilo →</button>':'')+saveButton(r)+'</div>'+
  (more.length?'<details data-extra="'+d.n+'"><summary>'+more.length+(more.length===1?' extracto más':' extractos más')+' de esta edición</summary><div></div></details>':'')+'</article>';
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
      const entry=byEdition.get(d.n);
      result.push({r:entry[0],more:entry.slice(1),label:'Hace '+(age===1?'un año':age+' años')});
    }
  }
  return result;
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
    '<h2>Una pista</h2><p>'+({timeline:'Vuelve a pulsar el año seleccionado para recuperar la lista completa.',history:'Buscamos la edición más cercana al mismo día de cada año, con un margen de una semana.',compare:'Compara el vocabulario de la noticia con los extractos. Revisa las fechas y el contexto antes de sacar conclusiones.'}[mode]||'Puedes buscar un número concreto, por ejemplo #68. En el menú de secciones encontrarás también las previsiones por revisar.')+'</p><a href="#metodo">Cómo funciona el archivo</a>';
}
function bars(){
  const bins=years.map(y=>[y,allHits.filter(e=>e.r.d.date.startsWith(y)).length]);
  const max=Math.max(1,...bins.map(([,n])=>n));
  return '<div class="bars"><div class="row"><strong>Ediciones por año</strong><button data-year="" '+(!$('year').value?'hidden':'')+'>Ver todos los años</button></div>'+
    bins.map(([y,n])=>'<button data-year="'+y+'" aria-pressed="'+($('year').value===y)+'" '+(n?'':'disabled')+' aria-label="'+y+', '+n+(n===1?' edición':' ediciones')+'"><span>'+y+'</span><span class="track"><i style="width:'+n/max*100+'%"></i></span>'+n+'</button>').join('')+
    '<small>Selecciona un año para filtrar la lista. El gráfico muestra el periodo completo.</small></div>';
}
function appendResults(start){
  $('more')?.remove();
  const part=visible.slice(start,limit);
  let html=part.map(e=>(e.label?'<h3 class="period">'+e.label+'</h3>':'')+card(e)).join('');
  if(visible.length>limit)html+='<button id="more">Ver más ediciones ('+limit+' de '+visible.length+')</button>';
  $('results').insertAdjacentHTML('beforeend',html);
}
function render(){
  clearTimeout(timer);
  $('count').textContent=pins.length;
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  const history=mode==='history',compare=mode==='compare',line=mode==='timeline';
  $('query').hidden=history;
  $('clear').hidden=!$('q').value;
  $('search').hidden=compare;
  $('compare').hidden=!compare;
  $('history').hidden=!history;
  $('filters').hidden=history;
  $('examples').hidden=compare;
  $('guide').hidden=!line;
  $('guide').textContent='Escribe un tema para ver cuándo apareció y en qué años se trató más.';
  $('reset').hidden=!$('year').value&&!$('section').value;
  $('trail').hidden=after===null;
  $('trail').innerHTML=after===null?'':'<button id="back">← Volver a '+num(docs[after])+'</button>';
  terms=[];
  const text=compare?draft:query;
  let html='',message='';
  if(history){
    $('heading').textContent='¿Qué decíamos por estas fechas?';
    visible=historyList();
    message='Edición más cercana en cada año anterior, con un margen de una semana.';
  }else{
    $('heading').textContent=after!==null?'Después de '+num(docs[after]):compare?'Antecedentes':line?'Evolución':text?'Resultados':$('year').value||$('section').value?'Ediciones':'Últimas ediciones';
    // Calculate totals before filtering by year so the chart always stays comparable.
    allHits=compare&&!text?[]:rank(text);
    visible=$('year').value?allHits.filter(e=>e.r.d.date.startsWith($('year').value)):allHits;
    message=compare&&!text?'Introduce un texto para empezar.':visible.length+(visible.length===1?' edición':' ediciones')+
      ($('year').value?' en '+$('year').value:'')+
      (visible.length<2?'':line?' · De la más antigua a la más reciente':text?' · Por relevancia':' · Más recientes primero');
    if($('section').value==='forecast')message+=' · Posibles previsiones y objetivos. Revisa el contexto original.';
    if(line&&allHits.length)html+=bars();
  }
  if(!visible.length&&(!compare||text)){
    const filtered=$('year').value||$('section').value;
    const tips=history?'Prueba con una fecha posterior a septiembre de 2024.':filtered?'Prueba a quitar los filtros de año y sección.':after!==null?'Prueba con un solo término o vuelve al número de partida.':compare?'Prueba con un titular más corto o con los nombres propios de la noticia.':'Prueba con menos palabras o con el número de la edición, por ejemplo #68.';
    html+='<div class="sheet empty"><h3>'+(history?'No hay ediciones cercanas a esa fecha':after!==null?'No hay coincidencias posteriores':'No se han encontrado coincidencias')+'</h3><p>'+tips+'</p><button id="retry">'+(history?'Volver a hoy':filtered?'Quitar filtros':compare?'Editar texto':'Editar búsqueda')+'</button></div>';
  }
  $('status').textContent=message;
  $('results').innerHTML=html;
  appendResults(0);
  sidebar(visible);
}
function scrollToQuery(){
  $('consulta').scrollIntoView({block:'start'});
}
function filters(){ $('year').value=$('section').value=''; }
function change(next){
  mode=next;after=null;previous=null;limit=6;
  if(next==='compare'||next==='history')filters();
  render();
  if($('consulta').getBoundingClientRect().top>innerHeight*.45)scrollToQuery();
}
function search(value){
  query=value.trim();$('q').value=value;limit=6;after=null;previous=null;
  if(mode!=='timeline')mode='search';
  render();
}
function jump(){
  $('heading').focus({preventScroll:true});
  // Keep the search terms and mode switch within reach above the results.
  scrollToQuery();
}
function notebook(){
  return '# Entre líneas · estrategIA\n\n'+note+'\n\n'+pins.map(r=>'## '+num(r.d)+' · '+r.d.title+'\n\n> '+r.t+'\n\n['+date(r.d)+' · Leer edición original]('+r.d.url+')').join('\n\n');
}
function renderPins(){
  $('count').textContent=pins.length;
  $('saved-count').textContent=pins.length===1?'1 extracto guardado':pins.length+' extractos guardados';
  $('saved').innerHTML=pins.map(({d,t,section},i)=>
    '<article><div class="meta"><b>'+num(d)+'</b><time datetime="'+d.date+'">'+date(d)+'</time><span>'+ (sections[section]||'Archivo') +'</span></div>'+
    '<h3><a href="'+d.url+'">'+esc(d.title)+'</a></h3><p>'+esc(t)+'</p><div class="row actions"><a href="'+d.url+'">Leer original ↗</a><button data-remove="'+i+'">Quitar del cuaderno</button></div></article>'
  ).join('')||'<p>Pulsa «+ Guardar» junto a cualquier extracto para añadirlo aquí.</p>';
}
function openBook(){
  clearTimeout(timer);
  $('to-search').hidden=true;
  $('toast').textContent='';
  returnY=scrollY;lastFocus=document.activeElement;inBook=true;
  $('workspace').hidden=$('consulta').hidden=$('hero').hidden=true;
  $('book').setAttribute('aria-pressed','true');
  $('notebook').hidden=false;
  $('notes').value=note;
  renderPins();window.scrollTo(0,0);$('book-title').focus({preventScroll:true});
}
function closeBook(){
  inBook=false;
  $('notebook').hidden=true;
  $('saved').replaceChildren();
  $('workspace').hidden=$('consulta').hidden=$('hero').hidden=false;
  $('book').setAttribute('aria-pressed','false');
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  window.scrollTo(0,returnY);
}
function togglePin(r){
  const was=pins.includes(r);
  pins=was?pins.filter(x=>x!==r):[...pins,r];
  const stored=save();$('count').textContent=pins.length;
  if(r.id!==undefined){
    const button=$('results').querySelector('[data-save="'+r.id+'"]');
    if(button){
      button.textContent=was?'+ Guardar':'✓ Guardado';
      button.setAttribute('aria-pressed',!was);
    }
  }
  tell(stored?(was?'Extracto retirado':'Guardado en tu cuaderno'):'Cambio solo para esta sesión');
}
function follow(r){
  previous={query,mode,year:$('year').value,section:$('section').value,after,limit,previous,y:scrollY,n:r.d.n,
    open:[...$('results').querySelectorAll('details[open]')].map(e=>e.dataset.extra)};
  const candidates=[...new Set(clean(r.t+' '+r.d.title))].filter(w=>freq.get(w)>1&&w.length>3);
  const fallback=candidates.sort((a,b)=>weight(b)-weight(a));
  // Preserve the reader's own phrase instead of silently substituting other words.
  if(mode==='compare'||mode==='history'||!query||issueNumber(query)!==undefined){
    const common=terms.filter(w=>candidates.includes(w));
    // For a reader starting from an edition, prefer terms that actually recur later.
    const later=rows.filter(a=>a.d.n>r.d.n);
    const matches=(a,w)=>a.tokens.has(w)||a.d.tokens.has(w);
    const first=fallback.find(w=>later.some(a=>matches(a,w)));
    const second=first&&fallback.find(w=>w!==first&&later.some(a=>matches(a,first)&&matches(a,w)));
    const seeds=common.length?common.slice(0,2):first?[first,second].filter(Boolean):fallback.slice(0,2);
    query=$('q').value=seeds.map(w=>form.get(w)).join(' ')||r.d.title;
  }
  mode='timeline';after=r.d.n;limit=6;filters();render();jump();
}
function restore(){
  const p=previous;if(!p)return;
  query=$('q').value=p.query;mode=p.mode;after=p.after;limit=p.limit;previous=p.previous;
  $('year').value=p.year;$('section').value=p.section;render();
  for(const n of p.open){
    const el=$('results').querySelector('[data-extra="'+n+'"]');
    if(el){fillDetails(el);el.open=true}
  }
  $('results').querySelector('[data-issue="'+p.n+'"] [data-follow]')?.focus({preventScroll:true});
  window.scrollTo(0,p.y);
}
function fillDetails(el){
  const box=el.querySelector('div');
  if(!box.hasChildNodes()){
    const entry=visible.find(e=>e.r.d.n===Number(el.dataset.extra));
    if(entry)box.innerHTML=fragments(entry.more);
  }
}
$('results').addEventListener('toggle',e=>{
  if(e.target.matches('details[data-extra][open]'))fillDetails(e.target);
},true);
$('examples').innerHTML='<span>Prueba con</span>'+['Agentes de IA','Desinformación','Robots humanoides en China','Renta básica'].map(s=>'<button data-query="'+s+'">'+s+'</button>').join('');
$('search').onsubmit=e=>{e.preventDefault();search($('q').value);jump()};
$('clear').onclick=()=>{search('');$('q').focus()};
$('q').oninput=()=>{$('clear').hidden=!$('q').value;clearTimeout(timer);timer=setTimeout(()=>search($('q').value),180)};
$('compare').onsubmit=e=>{e.preventDefault();draft=$('draft').value.trim();limit=6;render();jump()};
$('draft').oninput=()=>{if(draft){draft='';render()}};
$('erase').onclick=()=>{$('draft').value=draft='';render();$('draft').focus()};
$('ref').onchange=render;
$('today').onclick=()=>{$('ref').value=today();render()};
$('section').onchange=$('year').onchange=()=>{limit=6;render()};
$('book').onclick=()=>{
  if(inBook){closeBook();return}
  if(timer&&mode!=='history'&&mode!=='compare'&&$('q').value.trim()!==query)search($('q').value);
  openBook();
};
$('return').onclick=closeBook;
$('notes').oninput=e=>{note=e.target.value;save()};
$('reset').onclick=()=>{filters();limit=6;render();$('section').focus({preventScroll:true})};
$('to-search').onclick=()=>{if(inBook)closeBook();scrollToQuery();$(mode==='compare'?'draft':mode==='history'?'ref':'q').focus({preventScroll:true})};
const observer=new IntersectionObserver(()=>{$('to-search').hidden=inBook||$('consulta').getBoundingClientRect().bottom>70},{rootMargin:'-70px 0px 0px'});
observer.observe($('consulta'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&inBook)closeBook()});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const a=b.dataset;
  if(a.mode){change(a.mode);return}
  if(a.query){
    const fromAside=!!b.closest('aside');
    filters();search(a.query);if(fromAside)jump();
  }
  if('year' in a){
    const y=a.year;
    $('year').value=$('year').value===y?'':y;
    limit=6;render();
    ($('results').querySelector('[data-year="'+y+'"]:not([hidden])')||$('year')).focus({preventScroll:true});
  }
  if('save' in a)togglePin(rows[a.save]);
  if('remove' in a){
    togglePin(pins[a.remove]);renderPins();
    ($('saved').querySelectorAll('[data-remove]')[Math.min(Number(a.remove),pins.length-1)]||$('return')).focus();
  }
  if('follow' in a)follow(rows[a.follow]);
  if(b.id==='back')restore();
  if(b.id==='retry'){
    if(mode==='history')$('today').click();
    else if(!$('reset').hidden)$('reset').click();
    else {scrollToQuery();$(mode==='compare'?'draft':'q').select()}
  }
  if(b.id==='more'){
    const n=limit;limit+=8;appendResults(n);
    $('results').querySelectorAll('article')[n]?.querySelector('a').focus({preventScroll:true});
  }
  if(b.id==='download'){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([notebook()],{type:'text/markdown;charset=utf-8'}));
    link.download='Entre-lineas-estrategIA.md';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);
  }
  if(b.id==='copy'){
    try{await navigator.clipboard.writeText(notebook());tell('Cuaderno copiado')}catch{tell('Utiliza Descargar notas y fuentes')}
  }
  if(b.id==='delete'&&confirm('¿Borrar las notas y todos los extractos guardados?')){
    pins=[];note='';$('notes').value='';save();renderPins();
    for(const button of $('results').querySelectorAll('[data-save]')){
      button.textContent='+ Guardar';button.setAttribute('aria-pressed','false');
    }
    $('notes').focus();
  }
});
function openMethod(){if(location.hash==='#metodo')$('metodo').open=true}
window.addEventListener('hashchange',openMethod);
openMethod();
render();
})();
