// Lettura del formato inviato dal firmware (progressi_dati.cpp) e diario.
const TIPO=['','Normale','Fuoco','Acqua','Erba','Elettro','Ghiaccio','Lotta','Veleno','Terra','Volante','Psico','Coleottero','Roccia','Spettro','Drago','Buio','Acciaio','Folletto'];
const TINTA=['#7fa39b','#9aa08c','#ea7a45','#4a9be0','#58ab5c','#d9a916','#58b9c4','#cf5a4e','#a866bd','#b98a4e','#7c97d8','#e0648f','#8ea327','#a8946a','#7a6fb8','#5b73d9','#74706c','#7d98a6','#dc7fb8'];
const REGIONI=['Kanto','Johto','Hoenn','Sinnoh','Unima','Kalos','Alola','Galar','Paldea'];
const FINE_REGIONE=[151,251,386,493,649,721,809,905,1025];
const MEDAGLIE=[['Livello 10','Porta un Pokémon al livello 10'],['Livello 25','Porta un Pokémon al livello 25'],['Livello 50','Porta un Pokémon al livello 50'],['Bacca preferita','Scopri la bacca che ama'],['7 giorni di fila','Prenditene cura per una settimana'],['Legame massimo','Porta il legame al massimo'],['Forma finale','Fallo evolvere fino in fondo'],['In forma','Fagli smaltire i chili di troppo'],['Livello 100','Arriva al livello massimo'],['30 giorni di fila','Un mese di cure senza saltare'],['Pokédex 50','Registra 50 specie'],['Pokédex 150','Registra 150 specie'],['Pokédex 500','Registra 500 specie'],['100 catture','Cattura 100 Pokémon'],['100 vittorie','Vinci 100 lotte'],['500 vittorie','Vinci 500 lotte'],['Shiny','Registra uno shiny'],['Prima Mega','Megaevolvi un Pokémon'],['10 Mega','Registra 10 Megaevoluzioni'],['Rivincita','Vinci una rivincita'],['Squadra completa','Riempi i sei posti'],...REGIONI.map(r=>[r,'Completa la regione '+r])];

const nome=(sp,form)=>FORME[sp+':'+form]||NOMI[sp-1]||'?';
const bit=(a,n)=>!!(a[(n-1)>>3]&(1<<((n-1)&7)));

function testo(dv,o,n){
  const b=new Uint8Array(dv.buffer,dv.byteOffset+o,n);let f=b.indexOf(0);
  // i caratteri di controllo del font del gioco non si mostrano
  return new TextDecoder().decode(b.slice(0,f<0?n:f)).replace(/[\u0000-\u001f\ufffd]/g,'').trim();
}
function bandiere(f){return{uovo:!!(f&1),shiny:!!(f&2),femmina:!!(f&4),sesso:!!(f&8),dorme:!!(f&16),evolve:!!(f&32)}}

function leggiFoto(ds,dq,dd,dz,dv){
  if(ds.byteLength!==92||dq.byteLength!==170||dd.byteLength!==387)throw Error('Dati incompleti: riprova.');
  if(ds.getUint8(0)!==1||dq.getUint8(0)!==1)throw Error('Il firmware è più nuovo dell\u2019app: aggiorna l\u2019app.');
  const u8=o=>ds.getUint8(o),u16=o=>ds.getUint16(o,true),u32=o=>ds.getUint32(o,true),six=(d,o)=>Array.from({length:6},(_,i)=>d.getUint8(o+i));
  const p={...bandiere(u8(1)),sp:ds.getInt16(2,true),form:u8(4),cibo:u8(5),gioia:u8(6),energia:u8(7),igiene:u8(8),
    peso:u8(10),legame:u8(11),sviste:u8(12),evoluzioni:u8(13),lv:u16(14),exp:u32(16),eta:u32(20),geni:six(ds,24),allen:six(ds,30),
    nick:testo(ds,36,12),ps:u16(48),psMax:u16(50),medaglie:u32(52),medTot:u16(56),serie:u16(58),serieMax:u16(60),
    vittorie:u32(62),catture:u16(66),regione:u8(68),palestre:Array.from({length:9},(_,i)=>u8(70+i)),fw:testo(ds,84,7),ble:u8(79),batt:/^1\.67\.(9|\d\d)/.test(testo(ds,84,7))&&u8(91)<=100?u8(91):null,cavo:!!(u8(1)&128),carica:!!(u8(1)&64)};
  const squadra=[];
  for(let i=0;i<6;i++){const o=2+i*28,sp=dq.getInt16(o,true);if(sp<1)continue;
    squadra.push({posto:i,...bandiere(dq.getUint8(o+14)),sp,lv:dq.getUint16(o+2,true),exp:dq.getUint32(o+4,true),geni:six(dq,o+8),form:dq.getUint8(o+15),nick:testo(dq,o+16,12),titolare:i===dq.getUint8(1)})}
  const arr=o=>Array.from(new Uint8Array(dd.buffer,dd.byteOffset+o,129));
  // gli strumenti ci sono solo con i firmware recenti
  let borsa=null;
  if(dz&&dz.byteLength===238&&dz.getUint8(0)===1&&dz.getUint8(1)===STRUMENTI.length){
    borsa=Array.from({length:STRUMENTI.length},(_,i)=>dz.getUint8(8+i));
    for(const m of squadra)m.tiene=dz.getUint8(2+m.posto);
    p.tiene=dz.getUint8(2+dq.getUint8(1));
  }
  let viaggi=null;
  if(dv&&dv.byteLength===56&&dv.getUint8(0)===1){
    const c=o=>{const x=dv.getUint16(o,true);return{sp:x&0x7fff,shiny:!!(x&0x8000)}},ok=x=>x.sp>=1&&x.sp<=1025,e=dv.getUint32(42,true);
    viaggi={desde:dv.getUint32(2,true),cose:Array.from({length:12},(_,i)=>dv.getUint8(6+i)).map(x=>x<STRUMENTI.length?x:0),chi:Array.from({length:Math.min(12,dv.getUint8(1))},(_,i)=>c(18+i*2)).filter(ok),
      sped:e?{desde:e,item:dv.getUint8(46),chi:[0,1,2].map(i=>({sp:dv.getInt16(48+i*2,true),shiny:!!(dv.getUint8(47)>>i&1)})).filter(ok)}:null};
    if(!viaggi.chi.length)viaggi.desde=0;
    viaggi.sd={motivo:dv.getUint8(54)&15,volte:dv.getUint8(54)>>4,mem:dv.getUint8(55)};
  }
  return{p,squadra,borsa,viaggi,ora:ds.getUint32(80,true),reg:arr(0),shiny:arr(129),visti:arr(258)};
}
const conta=a=>{let n=0;for(let i=1;i<=1025;i++)if(bit(a,i))n++;return n};
const vuoto=()=>({v:1,foto:null,quando:0,dexData:{},shinyData:{},medData:{},allevati:[],giorni:{}});

// Catena evolutiva: serve a non confondere due Pokémon con geni uguali.
function radice(sp){let s=sp;for(let k=0;k<4;k++){const i=EVO.findIndex(e=>e[0]===s);if(i<0)break;s=i+1}return s}

// Aggiunge una foto al registro. I geni non cambiano mai: identificano l'individuo.
function registra(db,f,ora=Date.now()){
  const prima=!db.foto;
  for(let i=1;i<=1025;i++){
    if(bit(f.reg,i)&&!(i in db.dexData))db.dexData[i]=prima?0:ora;
    if(bit(f.shiny,i)&&!(i in db.shinyData))db.shinyData[i]=prima?0:ora;
  }
  for(let i=0;i<30;i++)if((f.p.medaglie>>>i)&1&&!(i in db.medData))db.medData[i]=prima?0:ora;
  for(const a of db.allevati){a.inSquadra=false;a.titolare=false}
  const presi=new Set();
  for(const m of f.squadra){
    const g=m.geni.join('-')+(m.sesso&&m.femmina?'f':'');
    let a=db.allevati.find(x=>x.g===g&&!presi.has(x)&&(x.sp===m.sp||radice(x.sp)===radice(m.sp)||EVO[x.sp-1][0]===m.sp));
    if(!a){a={g,sp:m.sp,form:m.form,dal:ora,ev:[[ora,'inizio',m.sp,m.lv]],lv:[[ora,m.lv]]};db.allevati.push(a)}
    presi.add(a);
    if(a.sp!==m.sp)a.ev.push([ora,'evo',m.sp,m.lv]);
    if(!a.shiny&&m.shiny&&a.visto)a.ev.push([ora,'shiny',m.sp,m.lv]);
    const u=a.lv[a.lv.length-1];
    if(u[1]!==m.lv){a.lv.push([ora,m.lv]);if(Math.floor(m.lv/10)>Math.floor(u[1]/10))a.ev.push([ora,'lv',m.sp,m.lv])}
    if(a.lv.length>200)a.lv=a.lv.filter((_,i)=>i%2===0||i===a.lv.length-1);
    Object.assign(a,{sp:m.sp,form:m.form,nick:m.nick,shiny:m.shiny,femmina:m.sesso&&m.femmina,sesso:m.sesso,visto:ora,inSquadra:true,titolare:m.titolare});
  }
  const d=new Date(ora),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  db.giorni[k]=[conta(f.reg),f.p.vittorie,f.p.catture];
  db.foto=f;db.quando=ora;
  return db;
}
if(typeof module!=='undefined')module.exports={leggiFoto,registra,vuoto,conta,bit,radice};
