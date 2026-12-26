// Lotte a distanza. Il TamaPoke manda lo stato della lotta e l'app rimanda la scelta:
// il combattimento si svolge li'. Ogni scelta porta il numero del turno, cosi' una
// arrivata tardi non vale per il turno dopo.
const TIPO_GIOCO=[0,1,7,10,8,9,13,12,14,2,3,4,5,11,6,15,16,17,18];   // ordine del gioco -> ordine dell'app
const L_NO=0,L_CORRE=1,L_SCEGLI=2,L_CAMBIO=3,L_BALL=4,L_VINTO=5,L_MEDAGLIA=6,L_ALTRO=7;
const PER_POKEMON=i=>i>=28&&i<=44,PER_ATTIVO=i=>i>=45&&i<=49;
const STATI=['','Scottato','Avvelenato','Iperavvelenato','Paralizzato','Addormentato','Congelato'];
const CIELO=['','Sole forte','Pioggia','Tempesta di sabbia','Grandine'],CAMPO=['','Campo elettrico','Campo erboso','Campo nebbioso','Campo psichico'];
let lotPan='',lotOgg=0,lotAttesa=0,lotPrima=null,lotConto=0,lotTemp=0;

function leggiLotta(b){
  if(b.byteLength!==1479)return null;
  const d=new DataView(b,943,536),u=o=>d.getUint8(o),w=o=>d.getUint16(o,true),t=(o,n)=>{const x=new Uint8Array(b,943+o,n),z=x.indexOf(0);return new TextDecoder().decode(x.subarray(0,z<0?n:z))};
  if(u(0)!==1)return null;
  const lato=o=>({sp:Math.min(1025,w(o)),lv:w(o+2),ps:w(o+4),max:w(o+6)||1,stato:u(o+8),shiny:!!u(o+9)}),n=u(164);
  return{fase:u(1),fuga:!!(u(2)&1),mega:!!(u(2)&2),allen:!!(u(2)&4),cambia:!!(u(2)&8),preso:!!(u(2)&16),inBall:!!(u(2)&32),restano:u(3),prob:u(4),posto:u(6),cielo:u(7),campo:u(8),palestra:u(9),
    io:lato(10),lui:lato(20),
    mosse:[0,1,2,3].map(i=>({i,id:w(30+i*6),pp:u(32+i*6),ppMax:u(33+i*6),tipo:TIPO_GIOCO[u(34+i*6)]||0,ferma:!!(u(35+i*6)&1),danno:!!(u(35+i*6)&2),nome:t(54+i*20,20)})).filter(m=>m.id),
    squadra:[0,1,2,3,4,5].map(i=>({i,sp:Math.min(1025,w(134+i*5)),lv:u(136+i*5),pc:u(137+i*5),va:!!(u(138+i*5)&1),in:!!(u(138+i*5)&2)})).filter(m=>m.sp),
    n,frasi:[3,2,1,0].filter(k=>k<n).map(k=>t(166+((n-1-k)&3)*88,88)),
    exp:d.getUint32(518,true),liv:u(522),bottino:[u(523),u(524)].filter(x=>x&&x<STRUMENTI.length),vinto:!!u(525),
    puo:!!(u(526)&1),caccia:!!(u(526)&2),aspetta:!!(u(526)&4),infermiera:!!(u(526)&8),allenatore:!!(u(526)&16),capo:!!(u(526)&32),tra:w(527),quale:u(529),tipoPal:TIPO_GIOCO[u(530)]||0,medaglie:u(531),turno:u(532)};
}
const lotta=()=>tel?.lotta||null;
const inLotta=()=>{const l=lotta();return !!l&&l.fase!==L_NO&&inAscolto()};
async function mossaLotta(tipo,a=0){
  const l=lotta();if(!l||lotAttesa===l.turno+1)return;
  lotAttesa=l.turno+1;clearTimeout(lotTemp);lotTemp=setTimeout(()=>{lotAttesa=0;if(vista==='comandi')disegna()},12000);
  lotPan='';lotOgg=0;navigator.vibrate?.(15);disegna();
  try{await chiama('POST',{tipo,arg:l.turno<<8|a})}catch(e){lotAttesa=0;avvisa(e instanceof TypeError?'Scelta non inviata: manca la connessione.':e.message);disegna()}
}
function barraPs(x,prima){
  const pc=Math.max(0,Math.min(100,x.ps/x.max*100)),da=prima&&prima.sp===x.sp?Math.max(0,Math.min(100,prima.ps/prima.max*100)):pc;
  return `<div class="ps ${pc<=20?'poco':pc<=50?'meta':''}"><i style="--da:${da}%;--a:${pc}%"></i></div>`;
}
function chapa(x,prima,mio){
  return `<div class="chapa ${mio?'mia':'sua'}"><b>${esc(NOMI[x.sp-1]||'?')}${x.shiny?' ★':''}</b><small>Lv. ${x.lv}</small>${barraPs(x,prima)}<span>${mio?`${x.ps} / ${x.max}`:Math.round(x.ps/x.max*100)+'%'}${x.stato?`<em>${STATI[x.stato]||''}</em>`:''}</span></div>`;
}
function campoLotta(l){
  const p=lotPrima,g=(x,y)=>y&&y.sp===x.sp&&x.ps/x.max<y.ps/y.max-.001?' colpo':'',lg=l.palestra?5:seme(l.lui.sp+l.lui.lv)%5,[cielo,st,terra]=SCENE[lg];
  const h=`<div class="viva lotta l${lg} ferma" style="--cielo:linear-gradient(${cielo});--terra:${terra}" role="img" aria-label="${esc(NOMI[l.io.sp-1])} contro ${esc(NOMI[l.lui.sp-1])}"><i class="str s1" style="background-image:${esc(st[0])}"></i><i class="str s2" style="background-image:${esc(st[1])}"></i><i class="suolo"></i>${l.cielo?`<span class="targa">${CIELO[l.cielo]||''}</span>`:l.campo?`<span class="targa">${CAMPO[l.campo]||''}</span>`:''}
    ${l.fase===L_BALL&&l.inBall||l.preso?'<span class="lott lui palla"><i></i></span>':`<span class="lott lui${g(l.lui,p?.lui)}${l.lui.ps?'':' giu'}">${arte(l.lui.sp)}</span>`}<span class="lott io${g(l.io,p?.io)}${l.io.ps?'':' giu'}">${arte(l.io.sp)}</span>${chapa(l.lui,p?.lui)}${chapa(l.io,p?.io,true)}</div>`;
  lotPrima={io:{...l.io},lui:{...l.lui}};return h;
}
function pLotta(l){
  if(l.fase===L_ALTRO)return '<h2>Lotta in coppia</h2><p>Questa lotta va giocata sul TamaPoke: da qui si comandano solo quelle uno contro uno.</p>';
  if(l.n!==lotConto)lotConto=l.n;
  const att=lotAttesa===l.turno+1&&l.fase!==L_CORRE&&l.fase!==L_BALL,no=att?'disabled':'',b=db.foto.borsa||[];
  let h=`<div class="${l.fase===L_CORRE||l.fase===L_BALL?'':'fermi'}">${campoLotta(l)}</div>`;
  if(l.fase===L_VINTO||l.fase===L_MEDAGLIA)
    return h+`<div class="foglio vittoria"><h2>${l.fase===L_MEDAGLIA?'Hai vinto la medaglia!':'Vittoria!'}</h2>${riga('Esperienza','+'+num(l.exp))}${l.liv?riga('Livelli guadagnati','+'+l.liv):''}${l.bottino.map(i=>riga('Trovato',esc(STRUMENTI[i]))).join('')}</div><button class="primario largo" data-lot="26" ${no}>${att?'Un momento…':'Continua'}</button>`;
  const fr=l.frasi.slice(-3);
  h+=`<div class="frasi" aria-live="polite">${l.fase===L_BALL&&l.inBall?`<b>La Ball si muove… ${l.prob}%</b>`:l.fase===L_CAMBIO?'<b>Chi mandi in campo?</b>':att?'<b>Scelta inviata…</b>':l.fase===L_SCEGLI?`${fr.length?`<small>${fr.map(esc).join('<br>')}</small>`:''}<b>Cosa deve fare ${esc(NOMI[l.io.sp-1])}?</b>`:fr.map((t,i)=>i===fr.length-1?`<b>${esc(t)}</b>`:`<small>${esc(t)}</small>`).join('')||'<b>La lotta sta per iniziare…</b>'}</div>`;
  if(l.fase!==L_SCEGLI&&l.fase!==L_CAMBIO)return h;
  const posti=(quale,ok,extra='')=>`<div class="posti">${l.squadra.map(m=>`<button data-lot="${quale(m)}" data-v="${lotOgg||m.i}" ${no||(ok(m)?'':'disabled')}><span class="medaglione">${arte(m.sp)}</span><span><b>${esc(NOMI[m.sp-1])}</b><small>Lv. ${m.lv}, PS ${m.pc}%${m.in?', in campo':''}</small></span></button>`).join('')}</div>${extra}`;
  const indietro='<button class="secondario largo" data-pan="">Indietro</button>';
  if(l.fase===L_CAMBIO)return h+posti(()=>22,m=>m.va);
  if(lotPan==='squadra')return h+'<h2>Chi mandi in campo?</h2>'+(l.cambia?'':'<p class="quieto">Adesso non può essere richiamato.</p>')+posti(()=>22,m=>m.va&&l.cambia,indietro);
  if(lotPan==='su')return h+`<h2>${esc(STRUMENTI[lotOgg])}: a chi?</h2>`+posti(m=>30+m.i,()=>true,indietro);
  if(lotPan==='borsa'){
    const v=b.map((q,i)=>[i,q]).filter(([i,q])=>q&&(PER_POKEMON(i)||PER_ATTIVO(i)||TASCA[i]===2&&!l.allen));
    return h+'<h2>Zaino</h2>'+(v.length?`<ul class="borsa">${v.map(([i,q])=>`<li><i class="cosa k${TASCA[i]}">${icona(TASCA[i])}</i><b>${esc(STRUMENTI[i])} ×${q}</b><button class="secondario usa-tel" ${TASCA[i]===2?`data-lot="25" data-v="${i}"`:PER_ATTIVO(i)?`data-lot="${30+l.posto}" data-v="${i}"`:`data-su="${i}"`} ${no}>${TASCA[i]===2?'Lancia':'Usa'}</button></li>`).join('')}</ul>`:'<p class="quieto">Niente che serva in lotta.</p>')+(l.allen?'<p class="quieto">I Pokémon degli allenatori non si possono catturare.</p>':'')+indietro;
  }
  const finite=l.mosse.every(m=>!m.pp||m.ferma);
  h+=`<div class="mosse">${l.mosse.map(m=>`<button data-lot="21" data-v="${m.i}" style="--t:${TINTA[m.tipo]}" ${no||(!finite&&(!m.pp||m.ferma)?'disabled':'')}>${simbolo(m.tipo)}<span><b>${esc(m.nome)}</b><small>${m.ferma?'Bloccata':`PP ${m.pp}/${m.ppMax}`}</small></span></button>`).join('')}</div>
  <div class="altre">${l.mega?`<button class="primario" data-lot="24" ${no}>Megaevolvi</button>`:''}<button class="secondario" data-pan="squadra" ${no}>Squadra</button><button class="secondario" data-pan="borsa" ${no}>Zaino</button>${l.fuga?`<button class="secondario" data-lot="23" ${no}>Fuggi</button>`:''}</div>`;
  return h;
}
// I pulsanti per cominciare, nella schermata del telecomando.
function iniziaLotta(att,fermo){
  const l=lotta();if(esempio||!tel)return'';
  if(!l)return '<h2>Lotte</h2><p class="quieto">Le lotte a distanza sono sospese: davano problemi alla grafica del gioco. Torneranno quando saranno sicure.</p>';
  const v=[[20,l.aspetta?'Affronta chi ti aspetta':'Cerca nell’erba',l.aspetta||l.caccia],[28,`Allenatore ${l.quale+1} di 3`,l.allenatore],[29,'Sfida il capopalestra',l.capo]].filter(x=>x[0]===20||x[2]);
  return `<h2>Lotte</h2>${l.puo?'':'<p class="quieto">Adesso è troppo stanco o ferito per lottare: curalo o fallo riposare.</p>'}<div class="tasti">${v.map(([t,n,ok])=>`<button class="tasto t${t}" data-tel="${t}" data-arg="0" ${fermo||!l.puo||!ok||!inAscolto()?'disabled':''}>${t===20?simbolo(4):simbolo(l.tipoPal||7)}<b>${n}</b>${att.has(t+'-0')?'<em>In attesa</em>':''}</button>`).join('')}${l.infermiera?`<button class="tasto t6" data-tel="11" data-arg="0" ${fermo?'disabled':''}>${faccia([6])}<b>Cura tutta la squadra</b></button>`:''}</div>${!l.caccia&&!l.aspetta&&l.tra?`<p class="quieto">Potrai cercare di nuovo tra circa ${Math.max(1,Math.ceil(l.tra/60))} min.</p>`:''}${inAscolto()?'':'<p class="quieto">Le lotte partono solo quando il TamaPoke è in ascolto.</p>'}`;
}
