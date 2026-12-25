const $=s=>document.querySelector(s),CHIAVE='diario-tamapoke';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SVC='7a3e0001-5b1c-4d62-9f0e-7461706f6b65',CHR=[2,3,4].map(n=>'7a3e000'+n+'-5b1c-4d62-9f0e-7461706f6b65');
let rete=leggiRete(),erroreRete='',db=carica(),vista='oggi',esempio=false,disp=null,chrs=null,timer=null,leggendo=false,filtro={q:'',r:'0',s:'tutti'},quanti=120;

function carica(){try{const d=JSON.parse(localStorage.getItem(CHIAVE));if(d&&d.v===1&&Array.isArray(d.allevati))return d}catch{}return vuoto()}
// ---------- internet: indirizzo del server e chiave di sola lettura
function leggiRete(){try{const n=JSON.parse(localStorage.getItem(CHIAVE+'-rete'));if(n?.u&&n?.r)return n}catch{}return null}
function daLink(){
  const h=new URLSearchParams(location.hash.slice(1)),u=h.get('u'),r=h.get('r');
  if(!u||!r)return;
  history.replaceState(null,'',location.pathname);
  if(!/^https:\/\/[^\s"'<>]+\/foto$/.test(u)||!/^[0-9a-f]{64}$/.test(r)){avvisa('Il link di collegamento non è completo. Ripeti la configurazione dal computer.');return}
  if(rete&&rete.u!==u&&!confirm('Sostituire il collegamento internet già presente con quello nuovo?'))return;
  rete={u,r};localStorage.setItem(CHIAVE+'-rete',JSON.stringify(rete));
}
async function scarica(){
  if(!rete||leggendo)return;leggendo=true;const n=rete;
  try{
    const x=await fetch(n.u,{headers:{Authorization:'Bearer '+n.r},cache:'no-store'});
    if(x.status===404){erroreRete='Aspetto il primo invio del TamaPoke';return}
    if(!x.ok)throw 0;
    const b=await x.arrayBuffer(),q=Number(x.headers.get('X-Quando'))||0;
    const f=leggiFoto(new DataView(b,0,Math.min(92,b.byteLength)),new DataView(b,Math.min(92,b.byteLength),Math.min(170,Math.max(0,b.byteLength-92))),new DataView(b,Math.min(262,b.byteLength)));
    erroreRete='';
    if(rete!==n)return;
    if(esempio){esempio=false;db=carica()}
    if(q>db.quando){registra(db,f,q);salva()}
    if(document.activeElement?.id!=='q')disegna();
  }catch(e){erroreRete=/firmware|incompleti/.test(e?.message)?e.message:'Server non raggiungibile'}
  finally{leggendo=false;aggiornaStato()}
}
function salva(){if(esempio)return;try{localStorage.setItem(CHIAVE,JSON.stringify(db))}catch{avvisa('Il telefono non ha salvato i dati: esporta una copia dal Diario.')}}
function avvisa(t){$('#avviso').hidden=!t;$('#avviso').innerHTML=t?'<div>'+esc(t)+'</div>':''}
const giorno=t=>t?new Date(t).toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'2-digit'}):'';
const num=n=>n.toLocaleString('it-IT');
function aggiornaStato(){
  const on=!!chrs;
  $('#collega').textContent=on||rete?'Aggiorna':'Collega';
  $('#stato').textContent=esempio?'Dati di esempio':on?'Collegato, si aggiorna da solo':erroreRete&&rete?erroreRete:db.quando?(rete?'Ultimi dati: ':'Ultima lettura: ')+new Date(db.quando).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Non collegato';
}

// ---------- Bluetooth
async function collega(){
  avvisa('');
  if(!navigator.bluetooth){avvisa('Questo browser non usa il Bluetooth. Apri l\u2019app con Chrome su Android.');return}
  const b=$('#collega');b.disabled=true;
  try{
    if(!chrs){
      if(!disp){
        disp=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]}]});
        disp.addEventListener('gattserverdisconnected',()=>{chrs=null;clearInterval(timer);aggiornaStato()});
      }
      $('#stato').textContent='Mi collego…';
      const s=await(await disp.gatt.connect()).getPrimaryService(SVC);
      const c=[];for(const u of CHR)c.push(await s.getCharacteristic(u));
      chrs=c;
      clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)leggi().catch(()=>{})},30000);
    }
    await leggi();
  }catch(e){
    if(e.name==='NotFoundError'){disp=null}
    else{if(disp?.gatt.connected)disp.gatt.disconnect();disp=null;chrs=null;
      avvisa(/firmware|incompleti/.test(e.message)?e.message:'Collegamento non riuscito. Accendi lo schermo del TamaPoke, aspetta una decina di secondi, avvicina il telefono e riprova.')}
  }finally{b.disabled=false;aggiornaStato()}
}
async function leggi(){
  if(leggendo||!chrs)return;leggendo=true;
  try{
    const c=chrs,v=[];for(const x of c)v.push(await x.readValue());
    const f=leggiFoto(...v);
    if(esempio){esempio=false;db=carica()}
    registra(db,f);salva();aggiornaStato();
    // non ridisegnare mentre si scrive nella ricerca
    if(document.activeElement?.id!=='q')disegna();
  }finally{leggendo=false}
}

// ---------- schermate
const tinta=sp=>TINTA[TIPI[sp-1]?.[0]||0];
const tipi=sp=>TIPI[sp-1].filter(Boolean).map(t=>TIPO[t]).join(' / ');
const segni=m=>(m.shiny?' ★':'')+(m.sesso?(m.femmina?' ♀':' ♂'):'');
function vuotoHtml(){if(rete)return `<section class="vuoto"><h2>Internet è configurato</h2><p>I progressi compariranno qui dopo il primo invio del TamaPoke. Tienilo acceso, vicino al Wi-Fi e fuori dalle lotte.</p><div class="gruppo"><button class="primario" data-a="scarica">Controlla adesso</button><button class="secondario" data-a="collega">Leggi via Bluetooth</button></div></section>`;return `<section class="vuoto"><h2>Collega il tuo TamaPoke</h2><ol><li>Accendi lo schermo del TamaPoke e aspetta una decina di secondi.</li><li>Tieni acceso il Bluetooth del telefono.</li><li>Tocca Collega e scegli TamaPoke.</li></ol><div class="gruppo"><button class="primario" data-a="collega">Collega</button><button class="secondario" data-a="esempio">Prova con dati di esempio</button></div><p class="quieto" style="margin-top:20px">Serve il firmware con il Bluetooth. <a href="installa/">Installalo dal computer</a><br>Vuoi vedere i progressi anche fuori casa? <a href="internet/">Configura internet</a></p></section>`}

function anello(p){
  const V=[['Cibo',p.cibo],['Gioia',p.gioia],['Energia',p.energia],['Igiene',p.igiene]],R=88,L=2*Math.PI*R,q=L/4,g=14;
  const archi=V.map(([,v],i)=>{const t=q-g,a=`cx="100" cy="100" r="${R}" fill="none" stroke-width="11" stroke-linecap="round" transform="rotate(${i*90-90+g/2/L*360} 100 100)"`;
    return `<circle ${a} stroke="var(--pista)" stroke-dasharray="${t} ${L}"/>`+(v>0?`<circle ${a} stroke="${v<35?'var(--male)':'var(--tinta)'}" stroke-dasharray="${Math.max(.1,t*v/100)} ${L}"/>`:'')}).join('');
  const centro=p.uovo?`<h2>Uovo</h2><p>Non si è ancora schiuso</p>`:`<p>${esc(p.nick?nome(p.sp,p.form):'N. '+p.sp)}${segni(p)}</p><h2>${esc(p.nick||nome(p.sp,p.form))}</h2><div class="num">Lv. ${p.lv}</div><p>${p.dorme?'Sta dormendo':p.evolve?'Pronto a evolversi':tipi(p.sp)}</p>`;
  return `<div class="tondo"><svg viewBox="0 0 200 200" aria-hidden="true">${archi}</svg><div class="centro">${centro}</div></div><div class="legenda">${V.map(([n,v])=>`<div class="${v<35?'basso':''}"><b>${v}</b>${n}</div>`).join('')}</div>`;
}
function eta(min){const g=Math.floor(min/1440),h=Math.floor(min%1440/60);return g?`${g} g ${h} h`:h?`${h} h`:`${min} min`}
const riga=(a,b)=>`<div class="riga"><span>${a}</span><span>${b}</span></div>`;
function oggi(){
  const {p,squadra}=db.foto;let h=anello(p);
  if(!p.uovo){
    const a=p.lv**3,b=(p.lv+1)**3,pc=p.lv>=100?100:Math.max(0,Math.min(100,(p.exp-a)/(b-a)*100)),[ev,el]=EVO[p.sp-1];
    h+=`<h2>Crescita</h2><div class="righe"><div style="padding:14px 0"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><span>${p.lv>=100?'Livello massimo':'Verso il livello '+(p.lv+1)}</span><b>${Math.floor(pc)}%</b></div><div class="barra"><i style="width:${pc}%"></i></div></div>`
      +riga('Evoluzione',p.evolve?'Pronta, tocca il pulsante sul TamaPoke':ev?esc(NOMI[ev-1])+(el>0&&el<=100?' dal livello '+el:''):'Forma finale')
      +riga('Età',eta(p.eta))+riga('PS',p.ps+' / '+p.psMax)+riga('Legame',p.legame)+riga('Peso',p.peso)+riga('Sviste',p.sviste)+`</div>`
      +`<h2>Statistiche</h2><div class="righe"><table class="tab"><tr><th></th><th>Geni</th><th>Allenamento</th></tr>${['PS','Attacco','Difesa','Att. Speciale','Dif. Speciale','Velocità'].map((n,i)=>`<tr><td>${n}</td><td>${p.geni[i]}%</td><td>${p.allen[i]}</td></tr>`).join('')}</table></div>`;
  }
  const altri=squadra.filter(m=>!m.titolare);
  if(altri.length)h+=`<h2>In squadra</h2><div class="righe">${altri.map(m=>riga(esc(m.nick||nome(m.sp,m.form))+segni(m)+(m.nick?` <span class="quieto">${esc(nome(m.sp,m.form))}</span>`:''),'Lv. '+m.lv)).join('')}</div>`;
  h+=`<h2>Avventura</h2><div class="righe">${riga('Vittorie',num(p.vittorie))}${riga('Catture',num(p.catture))}${riga('Regione attuale',REGIONI[p.regione]||'?')}${p.palestre.map((n,i)=>n?riga('Sfide vinte a '+REGIONI[i],n):'').join('')}</div>`;
  return h;
}
function listaDex(){
  const f=db.foto,da=+filtro.r?(+filtro.r>1?FINE_REGIONE[filtro.r-2]:0)+1:1,a=+filtro.r?FINE_REGIONE[filtro.r-1]:1025,q=filtro.q.trim().toLowerCase(),o=[];
  for(let i=da;i<=a;i++){
    const r=bit(f.reg,i),s=bit(f.shiny,i),v=r||bit(f.visti,i);
    if(filtro.s==='presi'&&!r||filtro.s==='shiny'&&!s||filtro.s==='visti'&&(!v||r)||filtro.s==='mancano'&&r)continue;
    if(q&&!NOMI[i-1].toLowerCase().includes(q)&&String(i)!==q)continue;
    o.push(`<li class="${r?'':'no'}" style="--t:${tinta(i)}"><small>${String(i).padStart(4,'0')}</small><b>${esc(NOMI[i-1])}</b><small>${s?'<span class="sh">★ Shiny</span> ':''}${r?(db.dexData[i]?giorno(db.dexData[i]):s?'':'Registrato'):v?'Visto':'Mai visto'}</small></li>`);
  }
  return (o.length?`<p class="quieto" style="margin-bottom:8px">${num(o.length)} specie</p><ul class="dex">${o.slice(0,quanti).join('')}</ul>`:'<p class="quieto">Nessuna specie con questi filtri.</p>')+(o.length>quanti?'<div class="gruppo"><button class="secondario" data-a="altri">Mostra altre</button></div>':'');
}
function dex(){
  const f=db.foto,n=conta(f.reg),opt=(v,t,k)=>`<option value="${v}" ${filtro[k]===v?'selected':''}>${t}</option>`;
  return `<div class="serie"><span class="num">${num(n)}</span><span>registrati su 1.025<br><span class="sh">★ ${conta(f.shiny)} shiny</span></span></div><div class="barra" style="margin-top:10px"><i style="width:${n/10.25}%"></i></div>
  <div class="filtri"><input id="q" type="search" placeholder="Cerca nome o numero" aria-label="Cerca nome o numero" value="${esc(filtro.q)}"><select id="r" aria-label="Regione">${opt('0','Tutte le regioni','r')}${REGIONI.map((x,i)=>opt(String(i+1),x,'r')).join('')}</select><select id="s" aria-label="Stato">${[['tutti','Tutti'],['presi','Registrati'],['shiny','Shiny'],['visti','Solo visti'],['mancano','Mancanti']].map(x=>opt(...x,'s')).join('')}</select></div><div id="lista">${listaDex()}</div>`;
}
function medaglie(){
  const p=db.foto.p,ok=i=>(p.medaglie>>>i)&1,n=MEDAGLIE.filter((_,i)=>ok(i)).length,pros=[3,7,30,100].find(x=>x>p.serie);
  return `<div class="serie"><span class="num">${p.serie}</span><span>${p.serie===1?'giorno':'giorni'} di fila<br><span class="quieto">Record: ${p.serieMax}</span></span></div><p class="quieto">${pros?`Prossimo traguardo: ${pros} giorni`:'Hai superato tutti i traguardi della serie'}</p><h2>${n} medaglie su ${MEDAGLIE.length}</h2><ul class="med">${MEDAGLIE.map(([a,b],i)=>`<li class="${ok(i)?'fatta':''}"><span class="segno">${ok(i)?'✓':''}</span><span><b>${a}</b><br><small>${b}</small></span><small>${ok(i)?giorno(db.medData[i])||'Ottenuta':''}</small></li>`).join('')}</ul>`;
}
function curva(a){
  if(a.lv.length<2)return'';
  const t0=a.lv[0][0],t1=a.lv.at(-1)[0],l=a.lv.map(x=>x[1]),mi=Math.min(...l),ma=Math.max(...l),P=a.lv.map(([t,v])=>[4+292*(t1>t0?(t-t0)/(t1-t0):1),60-50*(ma>mi?(v-mi)/(ma-mi):1)]);
  return `<svg viewBox="0 0 300 70" preserveAspectRatio="none" role="img" aria-label="Livello da ${l[0]} a ${l.at(-1)}"><polyline points="${P.map(x=>x.map(y=>y.toFixed(1)).join()).join(' ')}" fill="none" stroke="var(--t)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function diario(){
  const l=[...db.allevati].sort((a,b)=>b.titolare-a.titolare||b.inSquadra-a.inSquadra||b.visto-a.visto);
  const ev=([t,k,sp,lv])=>`<li><time>${giorno(t)}</time><span>${k==='inizio'?`Entra nel diario: ${esc(NOMI[sp-1])}, livello ${lv}`:k==='evo'?`Si evolve in ${esc(NOMI[sp-1])} al livello ${lv}`:k==='shiny'?'Diventa shiny':`Raggiunge il livello ${lv}`}</span></li>`;
  return `<p class="quieto" style="margin-bottom:14px">Ogni Pokémon che passa dalla squadra resta qui, dal primo collegamento in poi.</p>${l.map(a=>`<details class="all" style="--t:${tinta(a.sp)}"><summary><span><h3>${esc(a.nick||nome(a.sp,a.form))}${segni(a)}</h3><span class="quieto">${a.nick?esc(nome(a.sp,a.form))+', ':''}${a.titolare?'con te adesso':a.inSquadra?'in squadra':'fuori squadra, visto il '+giorno(a.visto)}</span></span><b class="num">Lv. ${a.lv.at(-1)[1]}</b></summary>${curva(a)}<ol>${a.ev.map(ev).join('')}</ol></details>`).join('')||'<p>Il primo Pokémon comparirà quando l\u2019uovo si schiude.</p>'}
  <h2>Collegamento</h2><p class="quieto">${rete?'Internet attivo: vedi i progressi anche lontano dal TamaPoke.':'Solo Bluetooth. Per vedere i progressi anche fuori casa, <a href="internet/">configura internet dal computer</a>.'}</p><div class="gruppo"><button class="secondario" data-a="collega">Leggi via Bluetooth</button>${rete?'<button class="secondario" data-a="scollega">Togli internet</button>':''}</div>
  <h2>Copia di sicurezza</h2><p class="quieto">La storia dei tuoi Pokémon è solo su questo telefono. Esportali prima di cambiarlo o di cancellare i dati di Chrome.</p><div class="gruppo"><button class="secondario" data-a="esporta">Esporta</button><button class="secondario" data-a="importa">Importa</button></div><p class="quieto" style="margin-top:20px">Firmware ${esc(db.foto.p.fw)||'sconosciuto'}</p>`;
}
function disegna(){
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===vista?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const p=db.foto?.p;document.documentElement.style.setProperty('--tinta',p&&!p.uovo?tinta(p.sp):TINTA[0]);
  const aperti=[...document.querySelectorAll('.all')].map(d=>d.open);
  $('#vista').innerHTML=(esempio?'<div class="gruppo" style="margin:0 0 14px"><button class="secondario" data-a="fine">Esci dai dati di esempio</button></div>':'')+(db.foto?{oggi,dex,medaglie,diario}[vista]():vuotoHtml());
  document.querySelectorAll('.all').forEach((d,i)=>{if(aperti[i])d.open=true});
}

// ---------- dati di esempio, mai salvati
function mostraEsempio(){
  const G=86400000,ora=Date.now(),map=()=>Array(129).fill(0),on=(a,...n)=>n.forEach(i=>a[(i-1)>>3]|=1<<((i-1)&7));
  const reg=map(),sh=map(),vis=map(),mk=(sp,lv,geni,x={})=>({uovo:false,shiny:false,femmina:false,sesso:true,dorme:false,evolve:false,sp,lv,exp:Math.floor(lv**3+((lv+1)**3-lv**3)*.62),geni,form:0,nick:'',titolare:false,...x});
  const base={cibo:72,gioia:88,energia:28,igiene:64,peso:12,legame:46,sviste:1,evoluzioni:0,eta:2,allen:[8,24,6,10,4,31],ps:41,psMax:52,medTot:5,serieMax:12,regione:0,palestre:[3,0,0,0,0,0,0,0,0],fw:'1.67'};
  const A=[104,97,101,110,95,106],B=[92,108,99,96,103,100];
  db=vuoto();esempio=true;
  on(reg,1,4,16,19,25);on(vis,41,74,150);
  let t=mk(4,9,A,{nick:'Brace',titolare:true});registra(db,{p:{...base,...t,medaglie:0,serie:3,vittorie:6,catture:4},squadra:[t],reg:[...reg],shiny:[...sh],visti:vis},ora-6*G);
  on(reg,5,133);t=mk(5,17,A,{nick:'Brace',titolare:true});registra(db,{p:{...base,...t,medaglie:1,serie:6,vittorie:21,catture:9},squadra:[t,mk(133,14,B,{femmina:true})],reg:[...reg],shiny:[...sh],visti:vis},ora-3*G);
  on(reg,7,129,54);on(sh,129);t=mk(5,24,A,{nick:'Brace',titolare:true});registra(db,{p:{...base,...t,medaglie:1|16|1<<16,serie:9,vittorie:38,catture:15},squadra:[t,mk(133,19,B,{femmina:true}),mk(129,12,B,{shiny:true})],reg:[...reg],shiny:[...sh],visti:vis},ora);
  aggiornaStato();disegna();
}

$('#collega').onclick=async()=>{
  if(!rete||chrs)return collega();
  avvisa('');const b=$('#collega'),q=db.quando;b.disabled=true;await scarica();b.disabled=false;
  if(!erroreRete&&db.quando===q)avvisa('Sei già aggiornato. Il TamaPoke invia i dati ogni 15 minuti sotto carica e ogni 30 a batteria.');
};
$('nav').onclick=e=>{const b=e.target.closest('button');if(b){vista=b.dataset.v;quanti=120;disegna();scrollTo(0,0)}};
$('#vista').addEventListener('input',e=>{if(['q','r','s'].includes(e.target.id)){filtro[e.target.id]=e.target.value;quanti=120;$('#lista').innerHTML=listaDex()}});
$('#vista').addEventListener('click',e=>{
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(a==='collega')collega();
  if(a==='scarica')scarica();
  if(a==='scollega'&&confirm('Togliere il collegamento internet da questo telefono? Il diario resta.')){rete=null;erroreRete='';localStorage.removeItem(CHIAVE+'-rete');aggiornaStato();disegna()}
  if(a==='esempio')mostraEsempio();
  if(a==='fine'){esempio=false;db=carica();aggiornaStato();disegna()}
  if(a==='altri'){quanti+=240;$('#lista').innerHTML=listaDex()}
  if(a==='esporta'){const u=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='diario-tamapoke.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
  if(a==='importa'){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{
    try{const d=JSON.parse(await i.files[0].text());if(d.v!==1||!d.foto?.p||!Array.isArray(d.allevati))throw 0;
      if(!esempio&&db.foto&&!confirm('Sostituire il diario di questo telefono con quello importato?'))return;
      esempio=false;db=d;salva();avvisa('');aggiornaStato();disegna()}catch{avvisa('Questo file non è una copia del diario.')}};i.click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(chrs)leggi().catch(()=>{});else if(!esempio)scarica()});
setInterval(()=>{if(!document.hidden&&!chrs&&!esempio)scarica()},300000);
addEventListener('hashchange',()=>{daLink();aggiornaStato();disegna();scarica()});
navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
daLink();aggiornaStato();disegna();scarica();
