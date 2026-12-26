const $=s=>document.querySelector(s),CHIAVE='diario-tamapoke';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SVC='7a3e0001-5b1c-4d62-9f0e-7461706f6b65',CHR=[2,3,4].map(n=>'7a3e000'+n+'-5b1c-4d62-9f0e-7461706f6b65'),CHF=[5,6,7].map(n=>'7a3e000'+n+'-5b1c-4d62-9f0e-7461706f6b65');
let rete=leggiRete(),erroreRete='',db=carica(),vista='oggi',esempio=false,disp=null,chrs=null,timer=null,leggendo=false,canali=null,chOgg=null,chVia=null,tasca=0,prendendo=false,stadio='',filtro={q:'',r:'',s:'tutti'},quanti=60;

function carica(){try{const d=JSON.parse(localStorage.getItem(CHIAVE));if(d&&d.v===1&&Array.isArray(d.allevati))return d}catch{}return vuoto()}
// ---------- internet: indirizzo del server e chiave di sola lettura
function leggiRete(){try{const n=JSON.parse(localStorage.getItem(CHIAVE+'-rete'));if(n?.u&&n?.r)return n}catch{}return null}
function daLink(){
  const h=new URLSearchParams(location.hash.slice(1)),u=h.get('u'),r=h.get('r');
  if(!u||!r)return;
  history.replaceState(null,'',location.pathname);
  if(!/^https:\/\/[^\s"'<>]+\/foto$/.test(u)||!/^[0-9a-f]{64}$/.test(r)){avvisa('Il link di collegamento non è completo. Ripeti la configurazione dal computer.');return}
  if(rete&&rete.u!==u&&!confirm('Sostituire il collegamento internet già presente con quello nuovo?'))return;
  rete=rete?.c&&rete.u===u&&rete.r===r?rete:{u,r};localStorage.setItem(CHIAVE+'-rete',JSON.stringify(rete));
}
const daCorpo=b=>leggiFoto(new DataView(b,0,Math.min(92,b.byteLength)),new DataView(b,Math.min(92,b.byteLength),Math.min(170,Math.max(0,b.byteLength-92))),new DataView(b,Math.min(262,b.byteLength),Math.min(387,Math.max(0,b.byteLength-262))),b.byteLength>=887?new DataView(b,649,238):null,b.byteLength===943?new DataView(b,887,56):null);
async function scarica(){
  if(!rete||leggendo)return;leggendo=true;const n=rete;
  try{
    const x=await fetch(n.u,{headers:{Authorization:'Bearer '+n.r},cache:'no-store'});
    if(x.status===404){erroreRete='Aspetto il primo invio del TamaPoke';return}
    if(!x.ok)throw 0;
    const b=await x.arrayBuffer(),q=Number(x.headers.get('X-Quando'))||0;
    const f=daCorpo(b);
    erroreRete='';
    if(rete!==n)return;
    if(esempio){esempio=false;db=carica()}
    if(q>db.quando){aggiungi(f,q);salva()}
    if(document.activeElement?.id!=='q')disegna();
    apriNovita();
  }catch(e){erroreRete=/firmware|incompleti/.test(e?.message)?e.message:'Server non raggiungibile'}
  finally{leggendo=false;aggiornaStato()}
  scaricaRicordi();scaricaBatteria();
}
function salva(){if(esempio||!db.foto)return;try{localStorage.setItem(CHIAVE,JSON.stringify(db))}catch{avvisa('Il telefono non ha salvato i dati: esporta una copia dal Diario.')}}
let spegni;
function avvisa(t){
  const e=$('#avviso');clearTimeout(spegni);e.hidden=!t;
  // popover: resta visibile anche sopra una scheda aperta
  try{if(e.matches(':popover-open'))e.hidePopover();if(t)e.showPopover()}catch{}
  if(t&&document.querySelector('dialog[open]'))spegni=setTimeout(()=>avvisa(''),7000);
  e.innerHTML=t?'<div><p>'+esc(t)+'</p><button data-a="zitto" aria-label="Chiudi avviso">×</button></div>':'';
}
const giorno=t=>t?new Date(t).toLocaleDateString('it-IT',{day:'numeric',month:'short',year:'2-digit'}):'';
const num=n=>n.toLocaleString('it-IT');
function aggiornaStato(){
  const on=!!chrs;
  $('#collega').textContent=on||rete?'Aggiorna':'Collega';
  $('#stato').textContent=stadio?stadio:esempio?'Dati di esempio':on?'Collegato, si aggiorna da solo':erroreRete&&rete?erroreRete:db.quando?(rete?'Ultimi dati: ':'Ultima lettura: ')+new Date(db.quando).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Non collegato';
}

// ---------- Bluetooth
const VERSIONE='20';
let passi=[];
const passo=t=>{passi.push(new Date().toLocaleTimeString('it-IT')+' '+t);passi=passi.slice(-12);const d=$('#passi');if(d)d.textContent=passi.join('\n')};
const entro=(p,ms,t)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error('tempo scaduto: '+t)),ms))]);
async function collega(){
  if($('#collega').disabled){avvisa('Sto già provando a collegarmi, aspetta qualche secondo.');return}
  passo('Pulsante premuto');
  if(!chrs)avvisa('');
  if(navigator.brave&&!(await navigator.bluetooth?.getAvailability?.().catch(()=>false))){passo('Brave ha il Bluetooth disattivato');avvisa('Brave tiene spento il Bluetooth per i siti. Apri brave://flags, cerca Web Bluetooth, scegli Enabled e riavvia Brave. Oppure usa Google Chrome.');return}
  if(!navigator.bluetooth){passo('Il browser non offre il Bluetooth');avvisa(/iPhone|iPad/.test(navigator.userAgent)?'Su iPhone e iPad i browser non possono usare il Bluetooth: qui funziona solo internet.':'Questo browser non può usare il Bluetooth. Apri l\u2019app con Google Chrome, oppure con Brave dopo aver attivato Web Bluetooth in brave://flags.');return}
  const b=$('#collega');b.disabled=true;
  try{
    if(!chrs){
      if(!disp){
        passo('Chiedo l’elenco dei dispositivi');
        disp=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]},{namePrefix:'TamaPoke'}],optionalServices:[SVC]});
        passo('Scelto: '+(disp.name||'senza nome'));
        disp.addEventListener('gattserverdisconnected',()=>{chrs=null;canali=null;clearInterval(timer);aggiornaStato()});
      }
      $('#stato').textContent='Mi collego…';
      const srv=await entro(disp.gatt.connect(),25000,'collegamento');passo('Collegato');
      const s=await entro(srv.getPrimaryService(SVC),15000,'servizio');passo('Servizio trovato');
      const c=[];for(const u of CHR)c.push(await s.getCharacteristic(u));
      chrs=c;canali=null;chOgg=await s.getCharacteristic(SVC.replace('0001-','0008-')).catch(()=>null);chVia=await s.getCharacteristic(SVC.replace('0001-','0009-')).catch(()=>null);
      try{const f=[];for(const u of CHF)f.push(await s.getCharacteristic(u));await f[2].startNotifications();canali=f}catch{}   // firmware senza istantanee
      clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)leggi().then(prendiRicordi).catch(()=>{})},30000);
    }
    await entro(leggi(),20000,'lettura');passo('Dati letti');prendiRicordi();
  }catch(e){
    passo('Errore: '+e.name+', '+e.message);
    if(e.name==='NotFoundError'||e.name==='SecurityError'||e.name==='NotAllowedError'||e.name==='NotSupportedError'){
      disp=null;const m=e.message||'';
      avvisa(/cancel/i.test(m)?'Nessun dispositivo scelto. Se TamaPoke non era nell\u2019elenco, accendi il suo schermo, aspetta una decina di secondi e riprova.'
        :/adapter|not available|turned off/i.test(m)?'Chrome non riesce a usare il Bluetooth del telefono. Se è già acceso, di solito manca un permesso: Impostazioni > App > Chrome > Autorizzazioni > Dispositivi vicini > Consenti. Poi chiudi del tutto Chrome e riaprilo.'
        :/permission|denied|scan|location/i.test(m)?'Android non permette a Chrome di cercare dispositivi. Vai in Impostazioni > App > Chrome > Autorizzazioni, consenti Dispositivi vicini e Posizione, poi riprova.'
        :'Chrome ha bloccato il Bluetooth. Dettagli: '+(m||e.name));
    }
    else{try{disp?.gatt.disconnect()}catch{}disp=null;chrs=null;
      avvisa(/firmware|incompleti/.test(e.message)?e.message:'Collegamento non riuscito. Accendi lo schermo del TamaPoke, aspetta una decina di secondi, avvicina il telefono e riprova. Se continua, apri la diagnosi nel Diario.')}
  }finally{b.disabled=false;aggiornaStato()}
}
// ---------- istantanee
function ricevi(c,id,cmd){
  return new Promise((ok,no)=>{
    let tot=-1,pezzi=[],n=0,seq=0,t;
    const fine=(e,v)=>{clearTimeout(t);c.removeEventListener('characteristicvaluechanged',su);e?no(e):ok(v)};
    const veglia=()=>{clearTimeout(t);t=setTimeout(()=>fine(Error('tempo')),12000)};
    const su=()=>{
      const v=c.value,q=v.getUint16(0,true);
      if(q===0){if(v.byteLength!==8||v.getUint16(2,true)!==id)return;tot=v.getUint32(4,true);pezzi=[];n=0;seq=1;veglia();if(!tot)fine(Error('manca'));return}
      if(tot<0)return;
      if(q!==seq)return fine(Error('pezzo perso'));
      seq++;const b=new Uint8Array(v.buffer,v.byteOffset+2,v.byteLength-2).slice();pezzi.push(b);n+=b.length;veglia();
      if(n>=tot)n===tot?fine(null,new Blob(pezzi,{type:'image/jpeg'})):fine(Error('lunghezza'));
    };
    c.addEventListener('characteristicvaluechanged',su);veglia();cmd().catch(e=>fine(e));
  });
}
async function prendiRicordi(){
  if(!canali||prendendo||esempio)return 0;prendendo=true;const [l,cmd,dati]=canali;let fatte=0;
  try{
    const v=await l.readValue(),voci=[];
    for(let i=0;i<v.getUint8(2);i++){const o=4+i*10;voci.push({id:v.getUint16(o,true),sp:v.getUint16(o+2,true),lv:v.getUint16(o+4,true),q:v.getUint32(o+6,true)})}
    const da=voci.filter(x=>!ricordi.has(x.id+'-'+x.q)).reverse();
    for(const x of da){
      stadio=`Ricevo l’istantanea ${fatte+1} di ${da.length}…`;aggiornaStato();
      const blob=await ricevi(dati,x.id,()=>cmd.writeValue(new Uint8Array([2,x.id&255,x.id>>8]))),dt=db.foto.ora-x.q;
      await aggiungiRicordo(x.id+'-'+x.q,{blob,sp:x.sp,lv:x.lv,t:Date.now()-(dt>0?dt:0)*1000});fatte++;
    }
  }catch{}
  finally{prendendo=false;stadio='';aggiornaStato();if(fatte){festeggia();salva();if(!$('#scheda').open&&document.activeElement?.id!=='q')disegna();apriNovita()}}
  return fatte;
}
const pausa=ms=>new Promise(r=>setTimeout(r,ms));
let scattando=false;
// Con una specie (dalla sua scheda) la foto diventa l'immagine di quella figurina.
async function scatta(sp=0){
  if(scattando)return;
  if(sp&&foto.has(sp)&&!confirm('Sostituire l’immagine attuale di questa figurina?'))return;
  scattando=true;avvisa('');
  const testo=t=>{const b=$(sp?'#scheda [data-a=scattaqui]':'main [data-a=scatta]');if(b){b.disabled=!!t;b.textContent=t||'Scatta adesso'}};
  try{
    if(!chrs){testo('Mi collego…');await collega();if(!chrs)return}
    if(!canali){avvisa('Per le istantanee serve l’ultimo firmware del Diario.');return}
    testo('Preparo…');
    for(let i=0;i<40&&prendendo;i++)await pausa(500);
    await prendiRicordi();   // prima gli arretrati: cosi' la prossima nuova e' la nostra
    const prima=new Set(ricordi.keys());let k;
    testo('Scatto…');await canali[1].writeValue(new Uint8Array([1]));
    for(let i=0;i<6&&!k;i++){await pausa(2500);await prendiRicordi();k=[...ricordi.keys()].filter(x=>!prima.has(x)).sort((a,b)=>parseInt(b)-parseInt(a))[0]}
    if(!k){avvisa('Il TamaPoke non ha mandato la foto. Controlla che lo schermo sia acceso e che la scheda SD sia inserita.');return}
    if(!sp){vediRicordo(k);return}
    const v=ricordi.get(k);
    if(v.sp!==sp)await aggiungiRicordo(k,{blob:v.blob,sp,lv:0,t:v.t});
    await salvaFoto(sp,v.blob);
    if($('#scheda').open&&aperta===sp)scheda(sp);
    disegna();avvisa('Fatto: l’istantanea è nella figurina e nel Diario.');
  }catch{avvisa('Scatto non riuscito. Avvicina il telefono al TamaPoke e riprova.')}
  finally{scattando=false;testo('')}
}
async function scaricaRicordi(){
  if(!rete||prendendo||esempio)return;prendendo=true;const n=rete,h={Authorization:'Bearer '+n.r},base=n.u.replace(/foto$/,'ricordi');let fatte=0;
  try{
    const x=await fetch(base,{headers:h,cache:'no-store'});if(!x.ok)return;
    const voci=await x.json();   // un server vecchio risponde con del testo: si ignora
    for(const v of voci.filter(v=>/^\d+-\d+$/.test(v.k)&&!ricordi.has(v.k))){
      const y=await fetch(base+'/'+v.k,{headers:h});if(!y.ok||rete!==n)continue;
      const blob=new Blob([await y.arrayBuffer()],{type:'image/jpeg'});
      await aggiungiRicordo(v.k,{blob,sp:+v.sp||0,lv:+v.lv||0,t:+v.t||Date.now()});fatte++;
    }
  }catch{}
  finally{prendendo=false;if(fatte){festeggia();salva();if(!$('#scheda').open&&document.activeElement?.id!=='q')disegna();apriNovita()}}
}
async function scaricaBatteria(){
  if(!rete||esempio)return;const n=rete;
  try{const x=await fetch(n.u.replace(/foto$/,'batteria'),{headers:{Authorization:'Bearer '+n.r},cache:'no-store'});if(!x.ok)return;
    const l=(await x.json()).filter(v=>Array.isArray(v)&&v[0]>0&&v[1]>=0&&v[1]<=100);
    if(rete!==n||!l.length)return;unisciBatteria(l);salva();if(vista==='oggi'&&!document.querySelector('dialog[open]'))disegna()}catch{}
}
async function leggi(){
  if(leggendo||!chrs)return;leggendo=true;
  try{
    const c=chrs,v=[];for(const x of c)v.push(await x.readValue());
    if(chOgg)v.push(await chOgg.readValue().catch(()=>null));if(chVia)v.push(await chVia.readValue().catch(()=>null));
    const f=leggiFoto(...v);
    if(esempio){esempio=false;db=carica()}
    aggiungi(f,Date.now());salva();aggiornaStato();
    // non ridisegnare mentre si scrive nella ricerca
    if(document.activeElement?.id!=='q')disegna();
    apriNovita();
  }finally{leggendo=false}
}

// ---------- schermate
const tinta=sp=>TINTA[TIPI[sp-1]?.[0]||0];
const segni=m=>(m.shiny?' ★':'')+(m.sesso?(m.femmina?' ♀':' ♂'):'');
const etichette=sp=>TIPI[sp-1].filter(Boolean).map(t=>`<span class="tipo" style="--t:${TINTA[t]}">${simbolo(t)}${TIPO[t]}</span>`).join('');
function vuotoHtml(){
  const mazzo=`<div class="mazzo" aria-hidden="true">${[133,25,7].map(n=>figurina(n,{tag:'span',shiny:n===7})).join('')}</div>`;
  if(rete)return `<section class="vuoto">${mazzo}<h2>L’album è pronto</h2><p>Le figurine compariranno dopo il primo invio del TamaPoke. Tienilo acceso, vicino al Wi-Fi e fuori dalle lotte.</p><div class="gruppo"><button class="primario" data-a="scarica">Controlla adesso</button><button class="secondario" data-a="collega">Leggi via Bluetooth</button></div></section>`;
  return `<section class="vuoto">${mazzo}<h2>Inizia il tuo album</h2><ol><li>Accendi lo schermo del TamaPoke e aspetta una decina di secondi.</li><li>Tieni acceso il Bluetooth del telefono.</li><li>Tocca Collega e scegli TamaPoke.</li></ol><div class="gruppo"><button class="primario" data-a="collega">Collega</button><button class="secondario" data-a="esempio">Prova con dati di esempio</button></div><p class="quieto" style="margin-top:20px">Serve il firmware del Diario. <a href="installa/">Installalo dal computer</a><br>Vuoi vedere i progressi anche fuori casa? <a href="internet/">Configura internet</a></p></section>`;
}
function eta(min){const g=Math.floor(min/1440),h=Math.floor(min%1440/60);return g?`${g} g ${h} h`:h?`${h} h`:`${min} min`}
const riga=(a,b)=>`<div class="riga"><span>${a}</span><span>${b}</span></div>`;
const barra=(v,x='')=>`<div class="barra ${x}"><i style="--v:${Math.max(0,Math.min(100,v))}%"></i></div>`;

function carta(m,sotto=''){
  const c=catena(m.sp);
  return `<div class="scena"><div class="carta${m.shiny?' shiny':''}" style="--t:${tinta(m.sp)}">${arte(m.sp)}<div class="lv"><small>Lv.</small>${m.lv}</div><div class="piede"><h2>${esc(m.nick||nome(m.sp,m.form))}</h2><p>${m.nick?esc(nome(m.sp,m.form)):'N. '+m.sp}${segni(m)}</p><div class="tipi">${etichette(m.sp)}</div>${c.length>1?`<div class="stadi" role="img" aria-label="Stadio ${c.indexOf(m.sp)+1} di ${c.length}">${c.map(x=>`<i class="${c.indexOf(x)<=c.indexOf(m.sp)?'si':''}"></i>`).join('')}</div>`:''}</div></div></div>${sotto}`;
}
function bisogni(p){
  const L=2*Math.PI*26;
  return `<div class="bisogni">${[['Cibo',p.cibo],['Gioia',p.gioia],['Energia',p.energia],['Igiene',p.igiene]].map(([n,v],i)=>`<div class="${v<35?'basso':''}" style="--i:${i}"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle class="arco" cx="32" cy="32" r="26" style="--l:${L};--v:${L*(1-v/100)}"/></svg><b data-n="${v}">${v}</b><span>${n}</span></div>`).join('')}</div>`;
}
function oggi(){
  const {p,squadra}=db.foto;let h=p.batt!=null&&p.batt<=20&&!p.cavo?`<p class="scarica">Il TamaPoke ha solo il ${p.batt}% di batteria: mettilo in carica.</p>`:'';
  h+=`<button class="apri-tel" data-a="comandi">${icona(4).replace(/d="[^"]*"/,'d="M8 1h8a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3Zm4 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-3 9v2h2v-2Zm4 0v2h2v-2Zm-4 4v2h2v-2Zm4 0v2h2v-2Z"')}<span><b>Telecomando</b><small>${rete?.c||esempio?'Cibo, cure e avventure a distanza':'Prenditi cura di lui anche fuori casa'}</small></span></button>`;
  h+=strisciaViaggio();
  if(p.uovo)h+=`<div class="scena"><div class="uovo"><i></i></div></div><h2 class="centro">Un uovo da scoprire</h2><p class="centro quieto">La prossima figurina è ancora qui dentro.</p>`;
  else h+=carta(p,p.dorme||p.evolve?`<p class="stato-pet">${p.evolve?'Pronto a evolversi! Tocca il pulsante sul TamaPoke':'Sta dormendo'}</p>`:'');
  h+=bisogni(p);
  if(!p.uovo){
    const a=p.lv**3,b=(p.lv+1)**3,pc=p.lv>=100?100:Math.max(0,Math.min(100,(p.exp-a)/(b-a)*100)),[ev,el]=EVO[p.sp-1];
    h+=`<h2>Crescita</h2><div class="foglio"><div class="riga su"><span>${p.lv>=100?'Livello massimo':'Verso il livello '+(p.lv+1)}</span><span>${Math.floor(pc)}%</span></div>${barra(pc,'alta')}${riga('Evoluzione',p.evolve?'Pronta':ev?esc(NOMI[ev-1])+(el>0&&el<=100?' dal livello '+el:''):'Forma finale')}${riga('Età',eta(p.eta))}${riga('PS',p.ps+' / '+p.psMax)}${riga('Legame',p.legame)}${riga('Peso',p.peso)}${riga('Sviste',p.sviste)}${p.tiene?riga('Tiene',esc(STRUMENTI[p.tiene]||'?')):''}</div>
    <h2>Statistiche</h2><div class="foglio stat"><p class="quieto">Allenamento e geni</p>${['PS','Attacco','Difesa','Att. Speciale','Dif. Speciale','Velocità'].map((n,i)=>`<div><span>${n}</span>${barra(p.allen[i])}<b>${p.allen[i]}</b><small>${p.geni[i]}%</small></div>`).join('')}</div>`;
  }
  h+=batteria();
  const altri=squadra.filter(m=>!m.titolare);
  if(altri.length)h+=`<h2>In squadra</h2><div class="griglia">${altri.map((m,i)=>figurina(m.sp,{shiny:m.shiny,form:m.form,i,sotto:(m.nick?esc(m.nick)+', ':'')+'Lv. '+m.lv})).join('')}</div>`;
  h+=prossimi();
  return h+`<h2>Avventura</h2>${viaggio()?'':'<button class="secondario" data-a="viaggio" style="margin-bottom:12px">Avventura dal vivo</button>'}<div class="foglio">${riga('Vittorie',num(p.vittorie))}${riga('Catture',num(p.catture))}${riga('Regione attuale',REGIONI[p.regione]||'?')}${p.palestre.map((n,i)=>n?riga('Sfide vinte a '+REGIONI[i],n):'').join('')}</div>`;
}

// ---------- zaino
const TASCHE=[['Tenere',0],['Lotta',1],['Ball',2],['Pietre',3],['Chiave',4]];
const DISEGNO=['M8 4a4 4 0 0 1 8 0l1 3h2a1 1 0 0 1 1 1l1 13H3L4 8a1 1 0 0 1 1-1h2Zm2 3h4l-.6-3a1.500 1.500 0 0 0-2.800 0Z','M9 2h6v3l-1 1v3l4 7a4 4 0 0 1-3.500 6h-5A4 4 0 0 1 6 16l4-7V6L9 5Zm1 11-2 4a2 2 0 0 0 1.500 3h5a2 2 0 0 0 1.500-3l-2-4Z','M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18Zm-3 4a7 7 0 0 0-3 5h2.500a5 5 0 0 1 2-3.500Z','M7 3h10l5 7-10 12L2 10Zm1.500 2L6 9h4Zm7 0L14 9h4ZM9 11l3 7 3-7Z','M8 6a6 6 0 1 1-1 11.900A6 6 0 0 1 8 6Zm0 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm5 0h9v4h-2v3h-3v-3h-4Z'];
const icona=t=>`<svg class="sim" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${DISEGNO[t]}"/></svg>`;
function zaino(){
  const f=db.foto,b=f.borsa;
  if(!b)return `<section class="vuoto"><h2>Lo zaino è ancora chiuso</h2><p>Per vedere gli strumenti serve l’ultimo firmware del Diario, dalla versione 1.67.6. Dopo averlo installato, aspetta il primo invio.</p><div class="gruppo"><a class="secondario bottone" href="installa/">Pagina di installazione</a></div></section>`;
  const conti=TASCHE.map(([,t])=>b.reduce((n,q,i)=>n+(q&&TASCA[i]===t?1:0),0));
  if(!conti[tasca]&&conti.some(Boolean))tasca=conti.findIndex(Boolean);
  const cose=b.map((q,i)=>[i,q]).filter(([i,q])=>q&&i&&TASCA[i]===tasca).sort((x,y)=>STRUMENTI[x[0]].localeCompare(STRUMENTI[y[0]],'it'));
  return `<h2 class="primo">Tenuti dalla squadra</h2>${f.squadra.length?`<div class="foglio tenuti">${f.squadra.map((m,i)=>`<div style="--i:${i}">${figurina(m.sp,{tag:'span',shiny:m.shiny,form:m.form})}<span class="chi"><b>${esc(m.nick||nome(m.sp,m.form))}</b><small class="${m.tiene?'':'vuota'}">${m.tiene?esc(STRUMENTI[m.tiene]||'?'):'Non tiene niente'}</small></span>${m.tiene?`<i class="cosa k${TASCA[m.tiene]||0}">${icona(TASCA[m.tiene]||0)}</i>`:''}</div>`).join('')}</div>`:'<p class="quieto">La squadra è ancora vuota.</p>'}
  <h2>Nella borsa</h2><div class="tasche" role="group" aria-label="Tasca">${TASCHE.map(([n],i)=>`<button data-t="${i}" aria-pressed="${i===tasca}" ${conti[i]?'':'disabled'}><i class="cosa k${i}">${icona(i)}</i><b>${n}</b><small>${conti[i]}</small></button>`).join('')}</div>
  ${cose.length?`<ul class="borsa">${cose.map(([i,q],k)=>`<li style="--i:${Math.min(k,20)}"><i class="cosa k${tasca}">${icona(tasca)}</i><b>${esc(STRUMENTI[i])}</b><span>×${q}</span></li>`).join('')}</ul>`:'<p class="quieto">La borsa è vuota.</p>'}`;
}
const inizio=r=>r>1?FINE_REGIONE[r-2]+1:1;
function listaDex(){
  const f=db.foto,q=filtro.q.trim().toLowerCase(),r=+filtro.r,tutte=q||filtro.s!=='tutti'&&r===0,da=tutte||!r?1:inizio(r),a=tutte||!r?1025:FINE_REGIONE[r-1],o=[];
  for(let i=da;i<=a;i++){
    const p=bit(f.reg,i),s=bit(f.shiny,i),v=p||bit(f.visti,i);
    if(filtro.s==='presi'&&!p||filtro.s==='shiny'&&!s||filtro.s==='visti'&&(!v||p)||filtro.s==='mancano'&&p)continue;
    if(q&&!NOMI[i-1].toLowerCase().includes(q)&&String(i)!==q)continue;
    o.push([i,p,s,v]);
  }
  const vedi=o.slice(0,quanti);
  return (o.length?`<div class="griglia">${vedi.map(([i,p,s,v],k)=>p?figurina(i,{shiny:s,i:k}):casella(i,v)).join('')}</div>`:'<p class="quieto centro">Nessuna figurina con questi filtri.</p>')+(o.length>quanti?'<div class="gruppo centro"><button class="secondario" data-a="altri">Mostra altre</button></div>':'');
}
function dex(){
  const f=db.foto,n=conta(f.reg),cop=REGIONI.map((x,i)=>{let c=0;const da=inizio(i+1),a=FINE_REGIONE[i];for(let k=da;k<=a;k++)if(bit(f.reg,k))c++;return[x,c,a-da+1]});
  return `<div class="testa"><div><span class="gigante" data-n="${n}">${num(n)}</span><span>figurine<br>su 1.025</span></div><div class="olo"><span class="gigante" data-n="${conta(f.shiny)}">${conta(f.shiny)}</span><span>shiny</span></div></div>${barra(n/10.25)}
  <div class="pagine" role="group" aria-label="Regione">${cop.map(([x,c,t],i)=>`<button data-r="${i+1}" aria-pressed="${filtro.r===String(i+1)}" class="pag${i}"><b>${x}</b><small>${c} su ${t}</small></button>`).join('')}</div>
  <div class="filtri"><input id="q" type="search" placeholder="Cerca nome o numero" aria-label="Cerca nome o numero" value="${esc(filtro.q)}"><select id="s" aria-label="Mostra">${[['tutti','Tutte'],['presi','Trovate'],['shiny','Shiny'],['visti','Solo viste'],['mancano','Mancanti']].map(([v,t])=>`<option value="${v}" ${filtro.s===v?'selected':''}>${t}</option>`).join('')}</select></div><div id="lista">${listaDex()}</div>`;
}

const GLIFO=i=>i<3||i===8?[10,25,50,,,,,,100][i]:i===4?7:i===9?30:i===10?50:i===11?150:i===12?500:i===13||i===14?100:i===15?500:i===18?'x10':i>=21?REGIONI[i-21].slice(0,3):{3:simbolo(4),5:'♥',6:simbolo(12),7:simbolo(5),16:'★',17:simbolo(15),19:simbolo(7),20:'6'}[i]??simbolo(18);
function medaglie(){
  const p=db.foto.p,ok=i=>(p.medaglie>>>i)&1,n=MEDAGLIE.filter((_,i)=>ok(i)).length,T=[3,7,30,100];
  return `<div class="fiamma"><div class="fuoco">${simbolo(2)}<b data-n="${p.serie}">${p.serie}</b></div><div><h2>${p.serie===1?'giorno':'giorni'} di fila</h2><p class="quieto">Record: ${p.serieMax}</p></div></div><div class="tappe">${T.map((t,i)=>`<div class="${p.serie>=t?'si':''}">${barra((p.serie-(T[i-1]||0))/(t-(T[i-1]||0))*100)}<small>${t} giorni</small></div>`).join('')}</div>
  <h2>${n} medaglie su ${MEDAGLIE.length}</h2><ul class="spille">${MEDAGLIE.map(([a,b],i)=>`<li class="${ok(i)?'fatta':''}" style="--i:${Math.min(i,20)}"><span class="spilla m${i>=21?3:i<3||i===8?0:i<8||i===9?1:2}">${GLIFO(i)}</span><b>${a}</b><small>${ok(i)?giorno(db.medData[i])||'Ottenuta':b}</small></li>`).join('')}</ul>`;
}

function curva(punti,evo=[],et=''){
  if(punti.length<2)return'';
  const t0=punti[0][0],t1=punti.at(-1)[0],l=punti.map(x=>x[1]),mi=Math.min(...l),ma=Math.max(...l),X=t=>8+304*(t1>t0?(t-t0)/(t1-t0):1),Y=v=>74-56*(ma>mi?(v-mi)/(ma-mi):1),P=punti.map(([t,v])=>X(t).toFixed(1)+','+Y(v).toFixed(1)).join(' ');
  return `<figure class="curva"><svg viewBox="0 0 320 84" role="img" aria-label="${et} da ${num(l[0])} a ${num(l.at(-1))}"><polygon points="8,82 ${P} 312,82"/><polyline pathLength="1" points="${P}"/>${evo.map(([t,v])=>`<circle cx="${X(t).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="5"/>`).join('')}</svg><figcaption><span>${giorno(t0)}: ${num(l[0])}</span><span>${giorno(t1)}: ${num(l.at(-1))}</span></figcaption></figure>`;
}
const tondo=([k,v])=>`<button class="ricordo" data-ric="${k}"><img src="${v.url}" alt="" loading="lazy"><b>${v.sp?esc(NOMI[v.sp-1]):'Uovo'}</b><small>${giorno(v.t)}</small></button>`;
function vediRicordo(k){
  const v=ricordi.get(k),d=$('#scheda');if(!v||v.via)return;
  d.innerHTML=`<button class="chiudi" data-a="chiudi" aria-label="Chiudi">×</button><div class="oblo"><img src="${v.url}" alt="Istantanea dello schermo del TamaPoke"></div><h2 class="centro">${v.sp?esc(NOMI[v.sp-1]):'Uovo'}${v.lv?', Lv. '+v.lv:''}</h2><p class="quieto centro">${new Date(v.t).toLocaleString('it-IT',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p><div class="gruppo centro">${v.sp?`<button class="primario" data-a="usa" data-k="${k}">Usa nella figurina</button>`:''}<button class="secondario" data-a="condividi" data-k="${k}">Condividi</button><button class="secondario" data-a="butta" data-k="${k}">Elimina</button></div>`;
  if(!d.open)d.showModal();d.scrollTop=0;
}
function diagnosi(){
  const p=db.foto.p,vecchio=!('ble'in p)||!/^1\.67\.([7-9]|\d\d)/.test(p.fw),kb='';
  return riga('App',VERSIONE)+riga('Browser',esc(/SamsungBrowser\/\d+/.exec(navigator.userAgent)?.[0]||/(Edg|OPR|Firefox|Chrome)\w*\/\d+/.exec(navigator.userAgent)?.[0]||'?')+(navigator.brave?' (Brave)':''))+riga('Android',esc(/Android (\d+)/.exec(navigator.userAgent)?.[1]||'?'))+riga('Bluetooth nel browser',navigator.bluetooth?'Disponibile':'Non disponibile')+'<div class="riga"><span>Bluetooth del telefono</span><span id="radio">…</span></div>'
    +riga('Firmware',esc(p.fw)||'?')+(/^1\.67\.(1[6-9]|[2-9]\d)/.test(p.fw)&&db.foto.viaggi?.sd?riga('Letture della scheda SD',db.foto.viaggi.sd.volte?`${db.foto.viaggi.sd.volte}${db.foto.viaggi.sd.volte>14?'+':''} fallite (codice ${db.foto.viaggi.sd.motivo}-${db.foto.viaggi.sd.mem})`:'Tutte riuscite'):'')+riga('Bluetooth del TamaPoke',vecchio?'Serve la 1.67.7 per saperlo':['Non ancora provato','Acceso','Spento: poca memoria','Errore di avvio','Errore del servizio','Errore di annuncio'][p.ble]+kb)
    +`<p class="quieto">Ultimi tentativi</p><pre id="passi">${esc(passi.join('\n'))||'Nessuno: premi Leggi via Bluetooth.'}</pre>`;
}
function guardaRadio(){const f=t=>{const e=$('#radio');if(e)e.textContent=t};if(!navigator.bluetooth?.getAvailability)return f('Non verificabile');navigator.bluetooth.getAvailability().then(x=>f(x?'Visibile a Chrome':'Non visibile a Chrome'),()=>f('Non verificabile'))}
function diario(){
  const l=[...db.allevati].sort((a,b)=>b.titolare-a.titolare||b.inSquadra-a.inSquadra||b.visto-a.visto);
  const gg=Object.entries(db.giorni).sort((a,b)=>a[0]<b[0]?-1:1).map(([k,v])=>[new Date(k+'T12:00').getTime(),v[0]]);
  const ev=([t,k,sp,lv])=>`<li class="${k}"><time>${giorno(t)}</time><span>${k==='inizio'?`Entra nell’album: ${esc(NOMI[sp-1])}, livello ${lv}`:k==='evo'?`Si evolve in <b>${esc(NOMI[sp-1])}</b> al livello ${lv}`:k==='shiny'?'<b>Diventa shiny</b>':`Raggiunge il livello ${lv}`}</span></li>`;
  const foto=vivi();
  const rullino=`<h2 class="primo">Istantanee</h2>${foto.length?`<div class="rullino">${foto.slice(0,60).map(tondo).join('')}</div>`:'<p class="quieto">Il TamaPoke scatta da solo quando registra una specie nuova. Puoi anche scattare tu.</p>'}<div class="gruppo"><button class="secondario" data-a="scatta">Scatta adesso</button></div>`;
  return `${rullino}${gg.length>1?`<h2>L’album cresce</h2><div class="foglio">${curva(gg,[],'Figurine')}</div>`:''}<h2>I tuoi Pokémon</h2>${l.map((a,i)=>`<details class="all" style="--t:${tinta(a.sp)};--i:${Math.min(i,12)}"><summary>${figurina(a.sp,{tag:'span',shiny:a.shiny,form:a.form})}<span class="chi"><b>${esc(a.nick||nome(a.sp,a.form))}${segni(a)}</b><small>${a.titolare?'Con te adesso':a.inSquadra?'In squadra':'Fuori squadra, visto il '+giorno(a.visto)}</small></span><span class="lvl">Lv. ${a.lv.at(-1)[1]}</span></summary>${curva(a.lv,a.ev.filter(e=>e[1]==='evo').map(e=>[e[0],e[3]]),'Livello')}<ol>${a.ev.map(ev).join('')}</ol></details>`).join('')||'<p>Il primo Pokémon comparirà quando l’uovo si schiude.</p>'}
  <h2>Collegamento</h2><p class="quieto">${rete?'Internet attivo: vedi i progressi anche lontano dal TamaPoke.':'Solo Bluetooth. Per vedere i progressi anche fuori casa, <a href="internet/">configura internet dal computer</a>.'}</p><div class="gruppo"><button class="secondario" data-a="collega">Leggi via Bluetooth</button>${rete?'<button class="secondario" data-a="link">Copia link per un altro browser</button><button class="secondario" data-a="scollega">Togli internet</button>':''}</div>
  <details class="foglio diagnosi"><summary>Diagnosi Bluetooth</summary>${diagnosi()}</details>
  <h2>Copia di sicurezza</h2><p class="quieto">La storia e le foto sono solo su questo telefono. Esportale prima di cambiarlo o di cancellare i dati di Chrome.</p><div class="gruppo"><button class="secondario" data-a="esporta">Esporta</button><button class="secondario" data-a="importa">Importa</button></div>${rete?'<p class="quieto" style="margin-top:16px">Hai cancellato la partita per sbaglio? Il server conserva anche i progressi di prima.</p><div class="gruppo"><button class="primario" data-a="recupera">Recupera partita precedente</button></div>':''}<p class="quieto" style="margin-top:20px">Firmware ${esc(db.foto.p.fw)||'sconosciuto'}</p>`;
}

const calmo=matchMedia('(prefers-reduced-motion:reduce)');
function disegna(entra=false){
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===(vista==='viaggio'||vista==='comandi'?'oggi':vista)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const p=db.foto?.p;document.documentElement.style.setProperty('--tinta',p&&!p.uovo?tinta(p.sp):TINTA[10]);
  const diag=!entra&&$('.diagnosi')?.open;
  const aperti=[...document.querySelectorAll('.all')].map(d=>d.open),px=$('.pagine')?.scrollLeft;
  if(!filtro.r&&db.foto)filtro.r=String((db.foto.p.regione||0)+1);
  document.body.dataset.cornice=db.app?.cornice||0;
  const v=$('#vista');v.classList.toggle('entra',entra);
  v.innerHTML=(esempio?'<div class="gruppo prova"><button class="secondario" data-a="bustina">Apri una bustina</button><button class="secondario" data-a="fine">Esci dall’esempio</button></div>':'')+(db.foto?{oggi,dex,zaino,premi,diario,viaggio:pViaggio,comandi:pComandi}[vista]():vuotoHtml());
  if(vista==='diario'&&db.foto){guardaRadio();if(diag)$('.diagnosi').open=true}
  if(!entra)document.querySelectorAll('.all').forEach((d,i)=>{if(aperti[i])d.open=true});
  const pg=$('.pagine');if(pg){if(px!=null&&!entra)pg.scrollLeft=px;else{const c=pg.querySelector('[aria-pressed=true]');if(c)pg.scrollLeft=c.offsetLeft-60}}
  if(entra&&!calmo.matches)document.querySelectorAll('#vista [data-n]').forEach(contaSu);
}
function contaSu(e){const n=+e.dataset.n,t0=performance.now();if(n<2)return;const f=t=>{const k=Math.min(1,(t-t0)/700);e.textContent=num(Math.round(n*(1-(1-k)**3)));if(k<1&&e.isConnected)requestAnimationFrame(f)};f(t0)}

// ---------- scheda della figurina
let aperta=0;
function scheda(sp){
  aperta=sp;const f=db.foto,p=bit(f.reg,sp),s=bit(f.shiny,sp),c=catena(sp),d=$('#scheda'),mio=db.allevati.filter(a=>a.sp===sp).sort((a,b)=>b.visto-a.visto)[0];
  d.innerHTML=`<button class="chiudi" data-a="chiudi" aria-label="Chiudi">×</button>${p?`<div class="scena"><div class="carta${s?' shiny':''}" style="--t:${tinta(sp)}">${arte(sp)}<div class="piede"><h2>${esc(NOMI[sp-1])}</h2><p>N. ${sp}${s?' ★ Shiny':''}</p><div class="tipi">${etichette(sp)}</div></div></div></div>`:`<div class="grande-vuota"><b>${sp}</b><h2>${esc(NOMI[sp-1])}</h2><p>${bit(f.visti,sp)?'L’hai visto, ma non è ancora tuo':'Figurina mancante'}</p><div class="tipi">${etichette(sp)}</div></div>`}
  <div class="info">${p?riga('Nell’album',db.dexData[sp]?'dal '+giorno(db.dexData[sp]):'da prima dell’app'):''}${mio?riga('L’hai cresciuto fino al','livello '+mio.lv.at(-1)[1]):''}</div>
  ${c.length>1?`<h3>Evoluzioni</h3><div class="linea">${c.map(x=>bit(f.reg,x)?figurina(x,{shiny:bit(f.shiny,x)}):casella(x)).join('')}</div>`:''}
  ${p?`<div class="gruppo centro"><button class="primario" data-a="foto">${foto.has(sp)?'Cambia foto':'Aggiungi una foto'}</button><button class="secondario" data-a="scattaqui">Scatta adesso</button>${foto.has(sp)?'<button class="secondario" data-a="togli">Togli foto</button>':''}</div><p class="quieto centro" style="margin-top:12px">Per scattare, apri la schermata che vuoi sul TamaPoke e poi premi il pulsante.</p>`:''}`;
  if(!d.open)d.showModal();d.scrollTop=0;
}

// ---------- bustina con le novita'
let novita={sp:[],med:[],evo:[],tro:[],obi:[],timbro:false};
function aggiungi(f,ora){
  iniziaGiorno(db.foto||f);
  const prima=!db.foto,dx={...db.dexData},md={...db.medData},n=db.allevati.map(a=>a.ev.length);
  chiudiViaggio(db.foto,db.quando,f,ora);
  registra(db,f,ora);if(f.p.batt!=null)unisciBatteria([[ora,f.p.batt,f.p.cavo?1:0]]);if(prima){festeggia();return}
  for(const k in db.dexData)if(!(k in dx))novita.sp.push(+k);
  for(const k in db.medData)if(!(k in md))novita.med.push(+k);
  db.allevati.forEach((a,i)=>a.ev.slice(n[i]??a.ev.length).forEach(e=>{if(e[1]==='evo')novita.evo.push([a.nick,e[2]])}));
  festeggia();
}
// Timbro del giorno, obiettivi e trofei
function festeggia(){
  if(!db.foto)return;iniziaGiorno();
  if(timbra())novita.timbro=!esempio;
  const n=valuta();novita.tro=(novita.tro||[]).concat(n.tro);novita.obi=(novita.obi||[]).concat(n.obi);
}
function apriNovita(){
  const {sp,med,evo,tro,obi,timbro}=novita,d=$('#novita');if(d.open||$('#scheda').open||document.hidden)return;
  if(timbro){novita.timbro=false;apriTimbro(d);return}
  if(!sp.length&&!med.length&&!evo.length&&!tro.length&&!obi.length)return;
  novita={sp:[],med:[],evo:[],tro:[],obi:[],timbro:false};
  const nomeT=([id,g])=>`<div>${coppa(g+1)}<b>${TROFEI.find(t=>t[0]===id)[1]}</b><small>${LIVELLI[g]}</small></div>`,alti=tro.filter(([id,g])=>!tro.some(([x,y])=>x===id&&y>g));
  const righe=evo.map(([n,s])=>`<p>${esc(n||'Il tuo Pokémon')} ora è <b>${esc(NOMI[s-1])}</b></p>`).join('')+med.map(i=>`<p>Nuova medaglia: <b>${MEDAGLIE[i][0]}</b></p>`).join('')+obi.map(t=>`<p>Obiettivo raggiunto: <b>${t}</b></p>`).join('')
    +(alti.length?`<div class="vinti">${alti.slice(0,6).map(nomeT).join('')}</div>${tro.length>6?`<p>${tro.length} trofei in tutto</p>`:''}`:'');
  d.className=sp.length?'chiusa':'aperta';
  d.innerHTML=(sp.length?`<button class="bustina" data-a="strappa"><span class="lembo"></span><span class="corpo"><b>${sp.length===1?'1 figurina nuova':sp.length+' figurine nuove'}</b><small>Tocca per aprire</small></span></button>`:'')+`<div class="dentro"><h2>${sp.length?(sp.length===1?'Nuova figurina!':'Nuove figurine!'):alti.length?(alti.length===1?'Nuovo trofeo!':'Nuovi trofei!'):'Novità!'}</h2><div class="griglia">${sp.slice(0,9).map((x,i)=>figurina(x,{shiny:bit(db.foto.shiny,x),i,tag:'span'})).join('')}</div>${sp.length>9?`<p>e altre ${sp.length-9}</p>`:''}${righe}<button class="primario" data-a="incolla">${sp.length?'Incolla nell’album':'Evviva!'}</button></div>`;
  d.dataset.prima=sp[0]||'';d.showModal();if(!sp.length)coriandoli(d);
}
function apriTimbro(d){
  const a=app(),n=a.accessi.length,t=Date.now();
  d.className='aperta';d.dataset.prima='';
  d.innerHTML=`<div class="dentro"><h2>Timbro del giorno</h2><div class="settimana">${Array.from({length:7},(_,i)=>{const x=t-(6-i)*86400000,s=a.accessi.includes(oggiK(x));return `<span class="${s?'si':''}${i===6?' oggi':''}"><small>${new Date(x).toLocaleDateString('it-IT',{weekday:'short'})}</small>${s?dis(TIMBRO):'<i></i>'}</span>`}).join('')}</div><p>${n===1?'È il tuo primo timbro':'Hai raccolto '+n+' timbri'}. Una stella in più per te.</p><button class="primario" data-a="incolla">Avanti</button></div>`;
  d.showModal();
}

function coriandoli(d){
  if(calmo.matches)return;
  const c=document.createElement('div');c.className='coriandoli';c.innerHTML=Array.from({length:36},(_,i)=>`<i style="--c:${TINTA[1+i%18]};--x:${(i*37%100)-50}vw;--y:${-20-(i*53%60)}vh;--g:${i*97%720}deg;--w:${(i*29%30)/100}s"></i>`).join('');d.append(c);setTimeout(()=>c.remove(),2600);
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
  on(reg,7,129,54);on(sh,129);t=mk(5,24,A,{nick:'Brace',titolare:true});registra(db,{p:{...base,...t,medaglie:1|16|1<<16,serie:9,vittorie:38,catture:15},borsa:STRUMENTI.map((_,i)=>({2:4,3:7,9:1,28:12,29:3,58:6,59:1,227:2}[i]||(TASCA[i]===3&&i%9===0?1:0))),squadra:[{...t,tiene:12},mk(133,19,B,{femmina:true,tiene:1}),mk(129,12,B,{shiny:true})],reg:[...reg],shiny:[...sh],visti:vis},ora);
  novita={sp:[],med:[],evo:[],tro:[],obi:[],timbro:false};for(const i of[0,1,2,4,5,8,9])app().accessi.unshift(oggiK(ora-i*G));app().accessi=[...new Set(app().accessi)];{const b=fotoBase(db.foto);app().giorno={k:oggiK(),b:{...b,v:b.v-2,lv:b.lv-1},fatti:[]}}Object.assign(db.foto.p,{batt:63,cavo:false});db.foto.ora=Math.floor(ora/1000);db.foto.viaggi={desde:db.foto.ora-10060,cose:[0,58,0,2,0,29,12,0,0,30,0,2],chi:[{sp:5},{sp:133},{sp:129,shiny:true},{sp:25},{sp:54}],sped:{desde:db.foto.ora-17000,item:TASCA.lastIndexOf(0),chi:[{sp:16},{sp:7},{sp:19,shiny:true}]}};db.viaggi=[{da:ora-2*G,min:200,cose:[28,2],chi:[5]}];db.batt=Array.from({length:60},(_,i)=>{const h=59-i;return[ora-h*1800000,Math.round(h>40?88-(59-h)*1.4:h>30?62+(40-h)*3.8:100-(30-h)*1.23),h<=40&&h>30?1:0]});valuta();aggiornaStato();disegna(true);
}

$('#collega').onclick=async()=>{
  if(!rete||chrs)return collega();
  avvisa('');const b=$('#collega'),q=db.quando;b.disabled=true;await scarica();b.disabled=false;
  if(!erroreRete&&db.quando===q)avvisa('Sei già aggiornato. Il TamaPoke invia i dati ogni 15 minuti sotto carica e ogni 30 a batteria.');
};
$('nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;vista=b.dataset.v;quanti=60;disegna(true);scrollTo(0,0)};
$('#vista').addEventListener('input',e=>{if(['q','s'].includes(e.target.id)){filtro[e.target.id]=e.target.value;quanti=60;$('#lista').innerHTML=listaDex()}});
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await salvaFoto(aperta,f);scheda(aperta);disegna()}catch{$('#scheda').close();avvisa('Non riesco a usare questa immagine. Prova con una foto JPG o PNG.')}};
$('#scheda').addEventListener('close',()=>setTimeout(apriNovita,300));
$('#novita').addEventListener('close',()=>setTimeout(apriNovita,350));
$('#scheda').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
document.addEventListener('click',async e=>{
  const ri=e.target.closest('[data-ric]');if(ri){vediRicordo(ri.dataset.ric);return}
  const g=e.target.closest('[data-fig]');if(g){scheda(+g.dataset.fig);return}
  const pp=e.target.closest('[data-p]');if(pp){foglioPremi=pp.dataset.p;disegna(true);return}
  const co=e.target.closest('[data-c]');if(co){app().cornice=+co.dataset.c;salva();disegna();return}
  const lo=e.target.closest('[data-lot]');if(lo){mossaLotta(+lo.dataset.lot,+lo.dataset.v||0);return}
  const pn=e.target.closest('[data-pan]');if(pn){lotPan=pn.dataset.pan;lotOgg=0;disegna();return}
  const su=e.target.closest('[data-su]');if(su){lotOgg=+su.dataset.su;lotPan='su';disegna();return}
  const te=e.target.closest('[data-tel]');if(te){comanda(+te.dataset.tel,+te.dataset.arg);return}
  const ta=e.target.closest('[data-t]');if(ta){tasca=+ta.dataset.t;disegna();$('.borsa')?.classList.add('nuova');return}
  const pg=e.target.closest('[data-r]');
  if(pg){filtro.r=pg.dataset.r;filtro.q='';$('#q').value='';quanti=60;document.querySelectorAll('.pagine button').forEach(b=>b.setAttribute('aria-pressed',b===pg));$('#vista').classList.add('entra');$('#lista').innerHTML=listaDex();return}
  const a=e.target.closest('[data-a]')?.dataset.a;
  if(a==='zitto')avvisa('');
  if(a==='collega'){if(chrs)avvisa('Sei già collegato via Bluetooth: aggiorno i dati.');collega()}
  if(a==='scarica')scarica();
  if(a==='chiudi')$('#scheda').close();
  if(a==='comandi'){vista='comandi';disegna(true);scrollTo(0,0);giraTel()}
  if(a==='abbina')abbina();
  if(a==='viatel')scollegaTel();
  if(a==='svuotatel'){try{await chiama('DELETE')}catch(e){avvisa('Non sono riuscito ad annullarli.')}disegna()}
  if(a==='viaggio'){vista='viaggio';disegna(true);scrollTo(0,0)}
  if(a==='torna'){vista='oggi';disegna(true);scrollTo(0,0)}
  if(a==='premi'){vista='premi';foglioPremi='obiettivi';disegna(true);scrollTo(0,0)}
  if(a==='link'&&rete){const l=location.origin+location.pathname+'#'+new URLSearchParams({u:rete.u,r:rete.r});try{await navigator.clipboard.writeText(l);avvisa('Link copiato: incollalo nella barra degli indirizzi dell’altro browser. Non condividerlo, chi lo ha vede i tuoi progressi.')}catch{prompt('Copia questo link:',l)}}
  if(a==='scatta')scatta();
  if(a==='scattaqui')scatta(aperta);
  const kk=e.target.closest('[data-k]')?.dataset.k,ric=kk&&ricordi.get(kk);
  if(a==='usa'&&ric){try{await salvaFoto(ric.sp,ric.blob);scheda(ric.sp);disegna()}catch{}}
  if(a==='condividi'&&ric){const f=new File([ric.blob],'tamapoke-'+kk+'.jpg',{type:'image/jpeg'});if(navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const l=document.createElement('a');l.href=ric.url;l.download=f.name;l.click()}}
  if(a==='butta'&&ric&&confirm('Eliminare questa istantanea dal telefono?')){await aggiungiRicordo(kk,{via:true,t:ric.t}).catch(()=>{});$('#scheda').close();disegna()}
  if(a==='foto')$('#file').click();
  if(a==='togli'){await togliFoto(aperta).catch(()=>{});scheda(aperta);disegna()}
  if(a==='strappa'){const d=$('#novita');d.className='aperta';coriandoli(d);d.querySelector('.primario').focus({preventScroll:true})}
  if(a==='incolla'){const d=$('#novita'),sp=+d.dataset.prima;d.close();if(sp){filtro={q:'',s:'tutti',r:String(FINE_REGIONE.findIndex(x=>sp<=x)+1)};vista='dex';quanti=160;disegna(true);const x=document.querySelector(`#lista [data-fig="${sp}"]`);x?.scrollIntoView({block:'center'});x?.classList.add('appena')}}
  if(a==='bustina'){novita={sp:[7,129,54],med:[16],evo:[],tro:[['shiny',0]],obi:[],timbro:false};apriNovita()}
  if(a==='scollega'&&confirm('Togliere il collegamento internet da questo telefono? Il diario resta.')){rete=null;erroreRete='';localStorage.removeItem(CHIAVE+'-rete');aggiornaStato();disegna()}
  if(a==='esempio')mostraEsempio();
  if(a==='fine'){esempio=false;db=carica();aggiornaStato();disegna(true)}
  if(a==='altri'){quanti+=120;$('#vista').classList.remove('entra');$('#lista').innerHTML=listaDex()}
  if(a==='esporta'){const url64=b=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(b)}),ff={},rr=[];for(const[k,v]of foto)ff[k]=await url64(v.blob);for(const[k,v]of vivi())rr.push({k,sp:v.sp,lv:v.lv,t:v.t,img:await url64(v.blob)});const u=URL.createObjectURL(new Blob([JSON.stringify({...db,immagini:ff,ricordi:rr})],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='diario-tamapoke.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
  if(a==='recupera'){try{
    const x=await fetch(rete.u.replace(/foto$/,'recupero'),{headers:{Authorization:'Bearer '+rete.r},cache:'no-store'});
    if(!x.ok||!/json/.test(x.headers.get('Content-Type')||''))throw Error('Il server non ha risposto come previsto ('+x.status+').');
    const v=await x.json(),pr=v.filter(o=>!o.attuale);
    const vv=v.filter(o=>o.vivo);
    if(!pr.length&&!vv.length){avvisa('Sul server ci sono solo i dati di adesso, e nessuna copia del telecomando.');return}
    const u=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'})),l=document.createElement('a');l.href=u;l.download='recupero-tamapoke.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),5000);
    avvisa((pr.length?'Trovata una partita precedente':'Trovata una copia del telecomando')+', dati del '+new Date(Math.max(...(pr.length?pr.map(o=>o.t):vv.map(o=>o.vt)))).toLocaleString('it-IT',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+'. File salvato.');
  }catch(e){avvisa(e instanceof TypeError?'Nessuna connessione al server.':e.message)}}
  if(a==='importa'){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{
    try{const d=JSON.parse(await i.files[0].text());if(d.v!==1||!d.foto?.p||!Array.isArray(d.allevati))throw 0;
      if(!esempio&&db.foto&&!confirm('Sostituire il diario di questo telefono con quello importato?'))return;
      const ff=d.immagini||{};delete d.immagini;for(const k in ff)if(+k>=1&&+k<=1025&&/^data:image\/jpeg;base64,/.test(ff[k])){const b=await(await fetch(ff[k])).blob();await conFoto('readwrite',o=>o.put(b,+k)).catch(()=>{});mostraFoto(+k,b)}
      const rr=Array.isArray(d.ricordi)?d.ricordi:[];delete d.ricordi;for(const x of rr)if(/^\d+-\d+$/.test(x.k)&&/^data:image\/jpeg;base64,/.test(x.img)&&!ricordi.get(x.k)?.url)await aggiungiRicordo(x.k,{blob:await(await fetch(x.img)).blob(),sp:Math.min(1025,Math.max(0,+x.sp||0)),lv:+x.lv||0,t:+x.t||0}).catch(()=>{});
      esempio=false;db=d;festeggia();novita.timbro=false;novita.tro=[];salva();avvisa('');aggiornaStato();disegna()}catch{avvisa('Questo file non è una copia del diario.')}};i.click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(db.foto&&!esempio&&!app().accessi.includes(oggiK())){festeggia();salva();disegna();apriNovita()}if(chrs)leggi().catch(()=>{});else if(!esempio)scarica()});
setInterval(()=>{if(!document.hidden&&!chrs&&!esempio)scarica()},300000);
addEventListener('hashchange',()=>{daLink();aggiornaStato();disegna();scarica()});
navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
// la carta segue il dito
document.addEventListener('pointermove',e=>{const c=e.target.closest?.('.scena')?.querySelector('.carta');if(!c||calmo.matches)return;const r=c.parentElement.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.classList.add('mossa');c.style.setProperty('--rx',(-y*22).toFixed(1)+'deg');c.style.setProperty('--ry',(x*28).toFixed(1)+'deg');c.style.setProperty('--lx',(50+x*90).toFixed(0)+'%');clearTimeout(c._t);c._t=setTimeout(()=>{c.classList.remove('mossa');['--rx','--ry','--lx'].forEach(k=>c.style.removeProperty(k))},700)},{passive:true});
daLink();aggiornaStato();disegna(true);Promise.all([caricaFoto(),caricaRicordi()]).then(()=>{festeggia();salva();disegna();setTimeout(apriNovita,900);scarica()});
