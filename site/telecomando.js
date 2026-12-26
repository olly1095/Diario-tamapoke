// Telecomando via internet. La chiave nasce sul TamaPoke dopo la conferma col dito,
// arriva qui via Bluetooth una volta sola e resta su questo telefono.
const USABILI=[28,29,30,31,32,33,34,41,42,43,44,50,51,52,53,54,55,228];
const AZIONI=[[1,0,'Bacca rossa','cibo'],[1,1,'Bacca blu','cibo'],[1,2,'Bacca verde','cibo'],[2,0,'Caramella','cibo'],[5,0,'Bagno','cura'],[6,0,'Coccole','cura'],[4,1,'Metti a dormire','cura'],[4,0,'Sveglia','cura'],[10,0,'Scatta una foto','altro'],[8,0,'Parti all’avventura','altro'],[9,0,'Richiama la squadra','altro']];
const ESITI={0:'Fatto',1:'Non serviva',2:'TamaPoke occupato in un’altra schermata',3:'Sta dormendo',4:'È in avventura',5:'È ancora un uovo',6:'Scaduto',7:'Non possibile',8:'Troppo stanco o ferito',9:'Scelta arrivata tardi'};
const diLotta=t=>t>=21&&t<=27||t>=30&&t<=39;
const FACCE={bacca:'M12 7c5 0 8 3 8 7.500S16.500 22 12 22s-8-3-8-7.500S7 7 12 7Zm1-1c0-2 1.500-4 4-4 0 2.500-1.500 4-4 4Z',dolce:'M8 8h8v8H8ZM7 10 2 6v12l5-4Zm10 0 5-4v12l-5-4Z',bagno:'M7 13a5 5 0 1 1 0 9 5 5 0 0 1 0-9Zm10-3a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7ZM11 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',cuore:'M12 21C5 16 2 12.500 2 8.500A5 5 0 0 1 12 6a5 5 0 0 1 10 2.500c0 4-3 7.500-10 12.500Z',luna:'M15 2a10 10 0 1 0 7 14A9 9 0 0 1 15 2Z',sole:'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm-1-6h2v4h-2Zm0 18h2v4h-2ZM1 11h4v2H1Zm18 0h4v2h-4Z',foto:'M8 4h8l2 3h4v13H2V7h4Zm4 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',monti:'M1 20 9 6l4 7 3-4 7 11Z',casa:'M12 3 2 12h3v9h5v-6h4v6h5v-9h3Z'};
const faccia=([t,a])=>`<svg viewBox="0 0 24 24" class="sim" aria-hidden="true"><path fill-rule="evenodd" d="${t===1?FACCE.bacca:t===2?FACCE.dolce:t===5?FACCE.bagno:t===6?FACCE.cuore:t===4?a?FACCE.luna:FACCE.sole:t===10?FACCE.foto:t===8?FACCE.monti:FACCE.casa}"/></svg>`;
let tel=null,telErr='',telOcc=false,telNoti=null;
const nomeComando=c=>diLotta(c.tipo)?'Lotta':c.tipo===20?'Cerca nell’erba':c.tipo===28?'Sfida all’allenatore':c.tipo===29?'Sfida al capopalestra':c.tipo===11?'Cura la squadra':c.tipo===7?STRUMENTI[c.arg]||'Strumento':(AZIONI.find(a=>a[0]===c.tipo&&a[1]===c.arg)||[,,'Comando'])[2];
const inAscolto=()=>tel&&tel.ascolto&&tel.ora-tel.visto<45000;

async function chiama(metodo='GET',corpo){
  const n=rete,x=await fetch(n.u.replace(/foto$/,'telecomando'),{method:metodo,headers:{Authorization:'Bearer '+n.c,'X-Diario':n.r,...(corpo?{'Content-Type':'application/json'}:{})},body:corpo&&JSON.stringify(corpo),cache:'no-store'});
  if(rete!==n)return;
  if(x.status===409)throw Error('Aspetto il primo collegamento del TamaPoke. Lascialo in carica, vicino al Wi-Fi, senza toccarlo per un paio di minuti.');
  if(x.status===403)throw Error('Il TamaPoke non riconosce più questo telefono: abbinalo di nuovo.');
  if(x.status===429)throw Error('Ci sono già dieci comandi in attesa.');
  if(!x.ok||!/json/.test(x.headers.get('Content-Type')||''))throw Error('Il server non ha ancora il telecomando. Riprova tra poco.');
  tel=await x.json();telErr='';
  const nuovi=tel.esiti.filter(e=>telNoti&&!telNoti.has(e.id));telNoti=new Set(tel.esiti.map(e=>e.id));
  for(const e of nuovi){if(diLotta(e.tipo)){if(!e.r)continue;lotAttesa=0}else if(!e.r&&e.tipo>=20&&e.tipo<30){lotPrima=null;lotPan='';continue}avvisa(nomeComando(e)+': '+ESITI[e.r])}
  if(tel.vivo){
    const b=Uint8Array.from(atob(tel.vivo),c=>c.charCodeAt(0)).buffer;
    if(tel.ora-tel.vt<60000)tel.lotta=leggiLotta(b);
    // in piena lotta basta aggiornare il diario ogni tanto
    if(tel.vt-db.quando>(inLotta()?8000:0)&&!leggendo&&b.byteLength>=943){aggiungi(daCorpo(b.slice(0,943)),tel.vt);salva()}
  }
}
let telGiro2=0,telVisto='';
async function giraTel(){
  if(!inLotta()&&++telGiro2%3)return;
  if(vista!=='comandi'||!rete?.c||esempio||document.hidden||telOcc)return;
  telOcc=true;try{await chiama()}catch(e){telErr=e instanceof TypeError?'Nessuna connessione a internet.':e.message}finally{telOcc=false}
  // in lotta si ridisegna solo se e' cambiato qualcosa: i pulsanti non scappano dal dito
  const v=inLotta()?JSON.stringify([tel.lotta,lotAttesa,telErr]):'';
  if(vista==='comandi'&&!document.querySelector('dialog[open]')&&(!v||v!==telVisto))disegna();telVisto=v;aggiornaStato();
}
setInterval(giraTel,900);
async function comanda(tipo,arg){
  if(esempio){avvisa('Nei dati di esempio i comandi non partono.');return}
  if(tipo===9&&!confirm('Richiamare la squadra adesso? L’avventura finisce e gli oggetti trovati entrano nello zaino.'))return;
  navigator.vibrate?.(15);
  try{await chiama('POST',{tipo,arg});if(!inAscolto())avvisa('Comando in attesa: partirà quando il TamaPoke si collega.')}
  catch(e){avvisa(e instanceof TypeError?'Comando non inviato: manca la connessione.':e.message)}
  disegna();
}
async function abbina(){
  if(!rete){avvisa('Prima configura internet dal computer: il telecomando passa dal tuo server.');return}
  if(!chrs){await collega();if(!chrs)return}
  try{
    const s=await disp.gatt.getPrimaryService(SVC),k=await s.getCharacteristic(SVC.replace('0001-','000a-')).catch(()=>null);
    if(!k||!canali){avvisa('Per il telecomando serve il firmware 1.67.12: aggiornalo dalle impostazioni Wi-Fi del TamaPoke.');return}
    await canali[1].writeValue(new Uint8Array([3]));avvisa('Guarda il TamaPoke e tocca SI sullo schermo.');
    for(let i=0;i<32;i++){
      await pausa(1000);const v=await k.readValue(),st=v.getUint8(0);
      if(st===2&&v.byteLength===65){
        const c=new TextDecoder().decode(new Uint8Array(v.buffer,v.byteOffset+1,64));if(!/^[0-9a-f]{64}$/.test(c))throw 0;
        rete={...rete,c};localStorage.setItem(CHIAVE+'-rete',JSON.stringify(rete));tel=null;telErr='';telNoti=null;
        try{disp.gatt.disconnect()}catch{}
        festeggia();avvisa('Abbinato! Ora lascia il TamaPoke in carica senza toccarlo: si collegherà ogni pochi minuti e resterà in ascolto finché hai aperto il telecomando.');disegna();return;
      }
      if(st===3){avvisa('Hai scelto NO sul TamaPoke: niente telecomando.');return}
      if(st===0&&i>1)break;
    }
    avvisa('Nessuna conferma sul TamaPoke. Riprova e tocca SI entro 30 secondi.');
  }catch{avvisa('Abbinamento non riuscito. Sul TamaPoke apri Impostazioni e lasciale aperte, avvicina il telefono e riprova.')}
}
async function scollegaTel(){
  if(!confirm('Togliere il telecomando? Smetteranno di funzionare anche gli altri telefoni abbinati.'))return;
  try{await chiama('POST',{tipo:90,arg:0});avvisa('Il TamaPoke smetterà di ascoltare al prossimo collegamento.')}
  catch{avvisa('Tolto da questo telefono, ma il TamaPoke non è stato avvisato.')}
  const {c,...n}=rete;rete=n;localStorage.setItem(CHIAVE+'-rete',JSON.stringify(rete));tel=null;disegna(true);
}
function pComandi(){
  const f=db.foto,p=f.p;let h='<button class="secondario torna" data-a="torna">Torna a Oggi</button>';
  if(!rete?.c&&!esempio)return h+`<h2>Comandalo da dove vuoi</h2><p>Dai da mangiare, fai il bagno, usa gli strumenti e avvia le avventure anche fuori casa.</p><div class="foglio passi"><ol><li>Aggiorna il TamaPoke alla versione 1.67.12.</li><li>Sul gioco apri Impostazioni (la schermata dell’ora) e resta vicino.</li><li>Tocca Abbina, poi SI sul TamaPoke.</li></ol></div><div class="gruppo"><button class="primario" data-a="abbina">Abbina</button></div><p class="quieto" style="margin-top:14px">Serve una volta sola. Il telefono abbinato può giocare al posto tuo, ma non può liberare, scambiare o cancellare Pokémon.</p>`;
  const ok=esempio||inAscolto(),via=!!viaggio(),dorme=p.dorme,visto=tel?.visto?Math.max(0,Math.round((tel.ora-tel.visto)/60000)):0;
  if(inLotta())return h+pLotta(lotta());
  h+=`<div class="linea-tel ${ok?'viva-si':''}"><i></i><span><b>${ok?'In ascolto':telErr?'Non collegato':tel?'In pausa':'Mi collego…'}</b><small>${ok?'I comandi arrivano in pochi secondi':telErr?esc(telErr):tel?`Ultimo contatto ${visto<1?'poco fa':visto<120?visto+' min fa':giorno(tel.visto)}. Se è in carica e nessuno lo tocca si collega ogni 5 minuti circa, a batteria ogni 15. Tieni aperta questa pagina: quando si collega resta in ascolto.`:''}</small></span></div>`;
  if(p.uovo)return h+'<h2 class="centro">Un uovo da scoprire</h2><p class="centro">Potrai prendertene cura appena si schiude.</p>';
  h+=`<div class="chi-tel">${figurina(p.sp,{tag:'span',shiny:p.shiny,form:p.form})}<span><b>${esc(p.nick||nome(p.sp,p.form))}</b><small>Lv. ${p.lv}, PS ${p.ps} su ${p.psMax}${dorme?', sta dormendo':via?', in avventura':''}</small></span></div>`+bisogni(p);
  const att=new Set((tel?.coda||[]).map(c=>c.tipo+'-'+c.arg));
  const tasto=a=>{const [t,g,n]=a,no=t!==10&&(via?t!==9:dorme&&!(t===4&&!g));return `<button class="tasto t${t}${t===1?'b'+g:''}" data-tel="${t}" data-arg="${g}" ${no?'disabled':''}>${faccia(a)}<b>${n}</b>${att.has(t+'-'+g)?'<em>In attesa</em>':''}</button>`};
  const vedi=a=>a[0]===4?!!a[1]!==dorme:a[0]===8?!via:a[0]===9?via:true;
  const gruppi=[['cibo','Cibo'],['cura','Cure'],['altro','Altro']];if(via)gruppi.reverse();
  for(const [k,t] of gruppi)h+=`<h2>${t}</h2><div class="tasti">${AZIONI.filter(a=>a[3]===k&&vedi(a)).map(tasto).join('')}</div>`;
  h+=iniziaLotta(att,via||dorme);
  const cose=f.borsa?USABILI.filter(i=>f.borsa[i]):[];
  h+=`<h2>Strumenti</h2>${cose.length?`<ul class="borsa">${cose.map((i,k)=>`<li style="--i:${k}"><i class="cosa k${TASCA[i]}">${icona(TASCA[i])}</i><b>${esc(STRUMENTI[i])} ×${f.borsa[i]}</b><button class="secondario usa-tel" data-tel="7" data-arg="${i}" ${via||dorme?'disabled':''}>${att.has('7-'+i)?'In attesa':'Usa'}</button></li>`).join('')}</ul>`:'<p class="quieto">Nella borsa non c’è niente da usare adesso.</p>'}`;
  const es=(tel?.esiti||[]).filter(e=>!diLotta(e.tipo)).reverse().slice(0,8);
  if(es.length)h+=`<h2>Ultimi comandi</h2><div class="foglio">${es.map(e=>`<div class="riga"><span>${esc(nomeComando(e))}<small class="ora-tel">${new Date(e.q).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}</small></span><span>${ESITI[e.r]||'?'}</span></div>`).join('')}</div>`;
  if(!esempio)h+=`<div class="gruppo" style="margin-top:24px">${tel?.coda.length?'<button class="secondario" data-a="svuotatel">Annulla quelli in attesa</button>':''}${/riconosce/.test(telErr)?'<button class="primario" data-a="abbina">Abbina di nuovo</button>':''}<button class="secondario" data-a="viatel">Togli il telecomando</button></div>`;
  return h;
}
