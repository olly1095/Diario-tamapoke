// Obiettivi del giorno, trofei, timbri e cornici. Tutto si calcola dai dati del
// diario; in db.app resta solo cio' che non si puo' ricavare di nuovo.
const oggiK=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const app=()=>db.app??={accessi:[],trofei:{},giorno:null,fatti:0,cornice:0};
const minimo=p=>p.uovo?0:Math.min(p.cibo,p.gioia,p.energia,p.igiene);
const LIVELLI=['Bronzo','Argento','Oro','Platino'],PUNTI=[1,2,3,5];
const pagina=()=>Math.max(...FINE_REGIONE.map((a,i)=>{const da=i?FINE_REGIONE[i-1]+1:1;let n=0;for(let k=da;k<=a;k++)if(bit(db.foto.reg,k))n++;return Math.floor(n/(a-da+1)*100)}));
const TROFEI=[
  ['specie','Collezionista','figurine nell’album',[10,50,150,500],()=>conta(db.foto.reg)],
  ['shiny','Occhio brillante','shiny trovati',[1,5,20,50],()=>conta(db.foto.shiny)],
  ['pagina','Pagina completa','della regione migliore',[25,50,75,100],pagina],
  ['allevati','Allevatore','Pokémon nel diario',[3,10,30,100],()=>db.allevati.length],
  ['evo','Metamorfosi','evoluzioni viste',[1,5,20,50],()=>db.allevati.reduce((n,a)=>n+a.ev.filter(e=>e[1]==='evo').length,0)],
  ['livello','In vetta','livello più alto',[20,40,70,100],()=>Math.max(0,...db.allevati.map(a=>a.lv.at(-1)[1]))],
  ['vittorie','Lottatore','lotte vinte',[10,50,200,1000],()=>db.foto.p.vittorie],
  ['catture','Mano ferma','catture',[10,50,150,500],()=>db.foto.p.catture],
  ['sfide','Giramondo','sfide vinte nelle regioni',[3,8,26,70],()=>db.foto.p.palestre.reduce((a,b)=>a+b,0)],
  ['serie','Sempre presente','giorni di cura di fila',[3,7,30,100],()=>db.foto.p.serieMax],
  ['zaino','Zaino pieno','strumenti diversi',[10,30,60,120],()=>db.foto.borsa?db.foto.borsa.filter(Boolean).length:0],
  ['viaggi','Esploratore','avventure concluse',[1,10,30,100],()=>(db.viaggi||[]).length],
  ['foto','Fotografo','istantanee',[1,10,30,100],()=>esempio?3:vivi().length],
  ['accessi','Fedelissimo','timbri raccolti',[3,7,30,100],()=>app().accessi.length],
];
// base = com'era prima della prima lettura del giorno
const stesso=(f,b)=>b.g&&!f.p.uovo&&f.p.geni.join('-')===b.g;
const OBIETTIVI=[
  ['vinci1','Vinci una lotta',(f,b)=>[f.p.vittorie-b.v,1]],
  ['vinci3','Vinci 3 lotte',(f,b)=>[f.p.vittorie-b.v,3]],
  ['cattura','Cattura un Pokémon',(f,b)=>[f.p.catture-b.c,1]],
  ['nuova','Trova una figurina nuova',(f,b)=>[conta(f.reg)-b.r,1]],
  ['cura','Porta tutti i bisogni sopra 60',f=>[minimo(f.p),60]],
  ['cresci','Fai salire di livello il tuo Pokémon',(f,b)=>[stesso(f,b)?f.p.lv-b.lv:0,1]],
  ['legame','Rafforza il legame di 3 punti',(f,b)=>[stesso(f,b)?f.p.legame-b.le:0,3]],
];
const CORNICI=[['Classica',0],['Legno',15],['Cielo',30],['Argento',60],['Oro',100],['Arcobaleno',160],['Galassia',240]];
const COPPA='M7 3h10v2h4v3a5 5 0 0 1-4.600 5A5.500 5.500 0 0 1 13 15.900V18h3a1 1 0 0 1 1 1v2H7v-2a1 1 0 0 1 1-1h3v-2.100A5.500 5.500 0 0 1 7.600 13 5 5 0 0 1 3 8V5h4Zm0 4H5v1a3 3 0 0 0 2 2.800Zm10 0v3.800A3 3 0 0 0 19 8V7Z';
const STELLA='M12 2.500 15 9l7 .800-5.200 4.700L18.200 21.500 12 18l-6.200 3.500 1.400-7L2 9.800 9 9Z';
const TIMBRO='M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-1.500 13.500L6.500 12.500 8 11l2.500 2.500L16 8l1.500 1.500Z';
const dis=(d,c='')=>`<svg class="sim ${c}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;

const misura=(id,v,p,d)=>id==='pagina'?`${v}% su ${p}% ${d}`:`${num(v)} su ${num(p)} ${d}`;
const gradi=id=>(app().trofei[id]||[]).length;
const stelle=()=>app().accessi.length+app().fatti+TROFEI.reduce((n,[id])=>n+PUNTI.slice(0,gradi(id)).reduce((a,b)=>a+b,0),0);
const scelti=k=>{let s=seme(+k.replace(/-/g,'')%1000003);const v=OBIETTIVI.map((_,i)=>i),o=[];while(o.length<3){const i=v.splice(s%v.length,1)[0];s=seme(s%1000003+7);if(o.some(x=>OBIETTIVI[x][0].startsWith('vinci'))&&OBIETTIVI[i][0].startsWith('vinci'))continue;o.push(i)}return o};
const fotoBase=f=>({v:f.p.vittorie,c:f.p.catture,r:conta(f.reg),lv:f.p.lv,le:f.p.legame,g:f.p.uovo?'':f.p.geni.join('-')});
function iniziaGiorno(prima){const a=app(),k=oggiK();if(a.giorno?.k===k||!(prima||db.foto))return;a.giorno={k,b:fotoBase(prima||db.foto),fatti:[]}}

// Restituisce le novita' da festeggiare.
function valuta(){
  const n={tro:[],obi:[]};if(!db.foto)return n;
  const a=app(),g=a.giorno;
  if(g&&g.k===oggiK()&&oggiK(db.quando)===g.k)for(const i of scelti(g.k)){
    const [id,t,f]=OBIETTIVI[i],[x,m]=f(db.foto,g.b);
    if(x>=m&&!g.fatti.includes(id)){g.fatti.push(id);a.fatti++;n.obi.push(t)}
  }
  for(const [id,,,soglie,val] of TROFEI){const v=val(),l=a.trofei[id]??=[];while(l.length<4&&v>=soglie[l.length]){l.push(Date.now());n.tro.push([id,l.length-1])}}
  return n;
}
function timbra(){const a=app(),k=oggiK();if(!db.foto||a.accessi.includes(k))return false;a.accessi.push(k);return true}

// ---------- schermate
const coppa=(g,x='')=>`<span class="coppa g${g} ${x}">${dis(COPPA)}</span>`;
function calendario(){
  const a=app(),d=new Date(),y=d.getFullYear(),m=d.getMonth(),n=new Date(y,m+1,0).getDate(),v=(new Date(y,m,1).getDay()+6)%7,mese=oggiK().slice(0,8);
  return `<div class="foglio cal"><b>${d.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}</b><div class="mese">${'lmmgvsd'.split('').map(x=>`<small>${x}</small>`).join('')}${'<i></i>'.repeat(v)}${Array.from({length:n},(_,i)=>{const k=mese+String(i+1).padStart(2,'0'),s=a.accessi.includes(k);return `<span class="${s?'si':''}${k===oggiK()?' oggi':''}" style="--r:${seme(i+m*40)%50-25}deg">${s?dis(TIMBRO):i+1}</span>`}).join('')}</div></div>`;
}
let foglioPremi='obiettivi';
function premi(){
  const s=stelle(),pr=CORNICI.find(c=>c[1]>s),a=app(),g=a.giorno,valido=g&&g.k===oggiK(),dentro={obiettivi:pObiettivi,trofei:pTrofei,medaglie}[foglioPremi];
  return `<div class="stelle">${dis(STELLA)}<span class="gigante" data-n="${s}">${num(s)}</span><span>${pr?`${s===1?'stella':'stelle'}<br><span class="quieto">Ancora ${pr[1]-s} per la cornice ${pr[0]}</span>`:'stelle<br><span class="quieto">Hai tutte le cornici</span>'}</span></div>
  <div class="fogli" role="group" aria-label="Sezione">${[['obiettivi','Obiettivi'],['trofei','Trofei'],['medaglie','Medaglie']].map(([k,t])=>`<button data-p="${k}" aria-pressed="${k===foglioPremi}">${t}</button>`).join('')}</div>${dentro(valido?g:null)}`;
}
function pObiettivi(g){
  const f=db.foto,fresco=oggiK(db.quando)===oggiK(),s=stelle(),a=app();
  return `<h2 class="primo">Oggi</h2>${g?`<div class="foglio obi">${scelti(g.k).map(i=>{const [id,t,fn]=OBIETTIVI[i],ok=g.fatti.includes(id),[x,m]=fn(f,g.b),v=ok?m:fresco?Math.max(0,Math.min(x,m)):0;return `<div class="${ok?'si':''}"><span class="spunta">${ok?'✓':''}</span><span><b>${t}</b>${barra(v/m*100)}</span><small>${v} / ${m}</small></div>`}).join('')}</div><p class="quieto" style="margin-top:8px">${fresco?'Ogni obiettivo vale una stella. Domani ne arrivano altri tre.':'I progressi di oggi arrivano con il prossimo invio del TamaPoke.'}</p>`:'<p class="quieto">Gli obiettivi arrivano con la prossima lettura.</p>'}
  <h2>I tuoi timbri</h2><p class="quieto" style="margin-bottom:10px">Un timbro e una stella ogni giorno che apri il diario. Se ne salti uno non perdi niente. Finora: ${a.accessi.length}.</p>${calendario()}
  <h2>Cornici</h2><div class="cornici">${CORNICI.map(([n,q],i)=>`<button data-c="${i}" aria-pressed="${a.cornice===i}" ${s<q?'disabled':''}><span data-cornice="${i}">${figurina(db.foto.p.uovo?133:db.foto.p.sp,{tag:'span'})}</span><b>${n}</b><small>${s<q?q+' stelle':a.cornice===i?'In uso':'Usa'}</small></button>`).join('')}</div>`;
}
function pTrofei(){
  const tot=TROFEI.reduce((n,[id])=>n+gradi(id),0);
  return `<h2 class="primo">${tot} trofei su ${TROFEI.length*4}</h2><div class="foglio tro">${TROFEI.map(([id,t,d,so,val],i)=>{const g=gradi(id),v=val(),p=g<4?so[g]:so[3];return `<div style="--i:${i}">${coppa(g,g?'':'vuota')}<span><b>${t}</b><small>${misura(id,Math.min(v,p),p,d)}</small>${barra(v/p*100)}</span><em>${g?LIVELLI[g-1]:''}</em></div>`}).join('')}</div>`;
}
function prossimi(){
  const l=TROFEI.map(([id,t,d,so,val])=>{const g=gradi(id);return g>3?null:{id,t,d,v:val(),p:so[g],g}}).filter(x=>x&&x.v<x.p).sort((a,b)=>b.v/b.p-a.v/a.p).slice(0,3);
  const g=app().giorno,ok=g?.k===oggiK()?g.fatti.length:0;
  return `<h2>Traguardi vicini</h2><button class="foglio tro vicini" data-a="premi"><span class="riga"><span>Obiettivi di oggi</span><span>${ok} su 3</span></span>${l.map(x=>`<div>${coppa(x.g+1)}<span><b>${x.t}</b><small>${misura(x.id,x.v,x.p,x.d)}</small>${barra(x.v/x.p*100)}</span></div>`).join('')}</button>`;
}

// ---------- batteria del TamaPoke: punti [ora, %, col cavo]
function unisciBatteria(l){
  const m=new Map((db.batt||[]).map(x=>[Math.round(x[0]/120000),x]));   // lo stesso invio visto due volte
  for(const x of l)m.set(Math.round(x[0]/120000),x);
  db.batt=[...m.values()].sort((a,b)=>a[0]-b[0]).slice(-400);
}
// Ore rimaste, dalla discesa dell'ultimo tratto senza cavo. null = troppo presto per dirlo.
function autonomia(l=db.batt||[]){
  let i=l.length-1;if(i<1||l[i][2])return null;
  while(i>0&&!l[i-1][2]&&l[i-1][1]>=l[i][1]-1)i--;
  const [a,b]=[l[i],l.at(-1)],ore=(b[0]-a[0])/3600000,calo=a[1]-b[1];
  return ore>=1&&calo>=3?b[1]/(calo/ore):null;
}
const ore=h=>h<1.500?'Circa un’ora':h<36?`Circa ${Math.round(h)} ore`:`Circa ${Math.round(h/24)} giorni`;
function batteria(){
  const p=db.foto.p;
  if(p.batt==null)return /^1\.67\.(9|\d\d)/.test(p.fw)?'<h2>Batteria del TamaPoke</h2><div class="foglio"><p style="padding:10px 0">Nessuna batteria rilevata.</p></div>':'<h2>Batteria del TamaPoke</h2><div class="foglio"><p style="padding:10px 0">Per vederla serve il firmware 1.67.9: sul TamaPoke apri Impostazioni, Wi-Fi e cerca gli aggiornamenti.</p></div>';
  const t1=db.quando,t0=t1-48*3600000,l=(db.batt||[]).filter(x=>x[0]>=t0&&x[0]<=t1+60000),a=autonomia(),X=t=>(8+304*(t-t0)/(t1-t0)).toFixed(1),Y=v=>(76-.66*v).toFixed(1);
  // tratti separati: col cavo e senza; i buchi oltre tre ore non si uniscono
  const tr=[];for(let i=1;i<l.length;i++){const [p0,p1]=[l[i-1],l[i]];if(p1[0]-p0[0]>10800000)continue;const c=p1[2],u=tr.at(-1);if(u&&u.c===c&&u.f===p0)u.p.push(p1),u.f=p1;else tr.push({c,p:[p0,p1],f:p1})}
  const stato=p.cavo?(p.carica?'In carica':p.batt>=95?'Carica completa':'Collegato al cavo'):'A batteria',st=p.cavo?'':a?ore(a)+' di autonomia':'La stima arriva dopo almeno un’ora a batteria';
  return `<h2>Batteria del TamaPoke</h2><div class="foglio batt${p.batt<=20&&!p.cavo?' poca':''}"><div class="pila"><span class="tubo"><i style="--v:${p.batt}%"></i></span><b data-n="${p.batt}">${p.batt}</b><em>%</em><span><strong>${stato}</strong>${st?`<small>${st}</small>`:''}</span></div>${tr.length?`<svg viewBox="0 0 320 84" role="img" aria-label="Carica nelle ultime 48 ore, da ${l[0][1]} a ${l.at(-1)[1]} per cento">${[0,50,100].map(v=>`<line x1="8" x2="312" y1="${Y(v)}" y2="${Y(v)}"/>`).join('')}${tr.map(x=>`<polyline class="${x.c?'cavo':''}" points="${x.p.map(q=>X(q[0])+','+Y(q[1])).join(' ')}"/>`).join('')}</svg><p class="assi"><span>48 ore fa</span>${tr.some(x=>x.c)?'<span class="leg">In carica</span>':''}<span>Ultimo invio</span></p>`:'<p class="quieto" style="padding-bottom:8px">Il grafico si riempie a ogni invio.</p>'}</div>`;
}
