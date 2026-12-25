// L'avventura dal vivo. Partenza, compagni e ritrovamenti arrivano dal TamaPoke; il
// tempo scorre qui, perche' nel gioco il viaggio va a orologio anche a schermo spento.
// La scena e' illustrata dall'app: ore, tappe e oggetti sono quelli veri.
const TAPPA=40,TETTO=480,TAPPE=12;
const LUOGHI=['Prato','Bosco','Spiaggia','Montagna','Neve','Grotta'];
const inizioMs=d=>db.quando-(db.foto.ora-d)*1000;
const viaggio=()=>db.foto?.viaggi?.desde?db.foto.viaggi:null;
const minuti=(v,t=Date.now())=>Math.max(0,Math.min(TETTO,(t-inizioMs(v.desde))/60000));
const trovati=(cose,min)=>cose.slice(0,Math.floor(min/TAPPA)).map((id,i)=>[id,i]).filter(x=>x[0]).slice(0,8);
const luogo=(v,n)=>seme((v.desde%100000)+n*31)%LUOGHI.length;
const durata=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} h ${String(m).padStart(2,'0')} min`:m?`${m} min ${String(s%60).padStart(2,'0')} s`:`${s} s`};

// Un viaggio finisce quando la lettura nuova non lo contiene piu'.
function chiudiViaggio(prima,quando,dopo,ora){
  const v=prima?.viaggi;if(!v?.desde||dopo.viaggi&&dopo.viaggi.desde===v.desde||!dopo.viaggi)return;
  const da=quando-(prima.ora-v.desde)*1000,min=Math.max(0,Math.min(TETTO,(ora-da)/60000));if(min<1)return;
  db.viaggi=[...(db.viaggi||[]).filter(x=>x.da!==da),{da,min:Math.round(min),cose:trovati(v.cose,min).map(x=>x[0]),chi:v.chi.slice(0,3).map(x=>x.sp)}].slice(-60);
}

// ---------- paesaggi: strisce larghe 400 che si ripetono senza giunture
const striscia=(d,c,extra='')=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" preserveAspectRatio="none"><path fill="${c}" d="${d}"/>${extra}</svg>`)}")`;
const colli=(y,a)=>`M0 ${y}C50 ${y-a} 100 ${y-a} 150 ${y}S250 ${y+a} 300 ${y}S370 ${y-a*.6} 400 ${y}V200H0Z`;
const picchi=(y,l)=>'M0 200V'+y+l.map(([x,h])=>`L${x} ${h}`).join('')+`L400 ${y}V200Z`;
const pini=(y,n,h,s)=>{let d=`M0 ${y}H400V200H0Z`;for(let i=0;i<n;i++){const x=(i+.5)*400/n,k=h*(.75+(seme(i+s)%50)/100),w=k*.3;d+=`M${x} ${y-k}L${x+w} ${y-k*.45}H${x+w*.5}L${x+w*1.2} ${y+2}H${x-w*1.2}L${x-w*.5} ${y-k*.45}H${x-w}Z`}return d};
const onde=(y,a)=>`M0 ${y}`+Array.from({length:8},(_,i)=>`q12.500 ${-a} 25 0t25 0`).join('')+'V200H0Z';
const denti=(y,n,s)=>{let d='M0 0H400V'+y;for(let i=n;i>0;i--){const x=i*400/n;d+=`L${x-200/n} ${y+18+seme(i+s)%46}L${x-400/n} ${y}`}return d+'Z'};
const SCENE=[
  ['#8fd0f5,#e3f5ff',[striscia(colli(120,34),'#a9d79a'),striscia(colli(146,22),'#74b968')],'#4c9650'],
  ['#9fd6d2,#e6f6e9',[striscia(pini(130,11,74,3),'#7fb59b'),striscia(pini(158,8,104,9),'#3d7d5d')],'#2f6247'],
  ['#7ec8f2,#fff3d6',[striscia(onde(112,7),'#4fa9d8'),striscia(onde(134,9),'#2f86bd')],'#edd595'],
  ['#a9c4ea,#f3e6ea',[striscia(picchi(130,[[60,50],[110,104],[170,34],[235,112],[300,60],[350,110]]),'#94a3c4'),striscia(picchi(160,[[50,98],[120,146],[200,84],[270,150],[340,104]]),'#66769c')],'#6d7f5c'],
  ['#b9d3ee,#f6fbff',[striscia(picchi(136,[[70,60],[130,120],[210,48],[280,122],[340,74]]),'#d3e0f1'),striscia(pini(164,7,84,5),'#8fb0c8')],'#f3f8fd'],
  ['#1b1836,#3b2f63',[striscia(denti(24,9,4),'#120f28'),striscia(colli(150,18),'#2a2350',Array.from({length:5},(_,i)=>`<path fill="${['#5ec8ff','#b98bff','#5effb1'][i%3]}" d="M${40+i*78} ${150}l7 -${24+i%3*9}l7 ${24+i%3*9}Z"/>`).join(''))],'#171331'],
];
function scenaViva(v,min,mini=false){
  const n=Math.floor(min/TAPPA),l=luogo(v,n),[cielo,st,terra]=SCENE[l],o=new Date().getHours(),notte=(o>=20||o<6)&&l!==5,chi=v.chi,dorme=min>=TETTO;
  const tondo=(c,k)=>c?`<span class="passante p${k}">${arte(c.sp)}${c.shiny?'<em>★</em>':''}</span>`:'';
  return `<div class="viva l${l}${notte?' notte':''}${mini?' mini':''}${dorme?' ferma':''}" style="--cielo:linear-gradient(${cielo});--terra:${terra}" role="img" aria-label="${LUOGHI[l]}: la squadra è in viaggio">${l!==5?'<b class="astro"></b>':''}<i class="str s1" style="background-image:${esc(st[0])}"></i><i class="str s2" style="background-image:${esc(st[1])}"></i><i class="suolo"></i>${l===4?`<span class="neve">${Array.from({length:14},(_,i)=>`<i style="left:${i*7.300}%;animation-delay:-${i*.77}s"></i>`).join('')}</span>`:''}${tondo(chi[2],2)}${tondo(chi[1],1)}${tondo(chi[0],0)}<span class="fumetto"></span><span class="targa">${LUOGHI[l]}</span></div>`;
}
const crescita=min=>(min<=120?min:120+(min-120)/2)/240;

function strisciaViaggio(){
  const v=viaggio();if(!v)return'';
  const min=minuti(v),t=trovati(v.cose,min).length;
  return `<button class="invito" data-a="viaggio">${scenaViva(v,min,true)}<span class="sotto"><span><b>In avventura</b><small>${t===1?'1 oggetto trovato':t+' oggetti trovati'}</small></span><span class="crono" data-crono></span></span></button>`;
}
function mappa(v,min){
  const fatte=Math.floor(min/TAPPA),t=new Map(trovati(v.cose,min).map(([id,i])=>[i,id]));
  return `<div class="mappa" style="--k:${min/TETTO}"><i class="filo"></i><i class="fatto"></i>${Array.from({length:TAPPE},(_,i)=>{const id=t.get(i);return `<span class="${i<fatte?id?'cosa k'+TASCA[id]:'vista':'prossima'}" style="left:${(i+1)/TAPPE*100}%">${id?icona(TASCA[id]):''}</span>`}).join('')}<b class="segnalino" style="left:${min/TETTO*100}%"></b></div><div class="scala"><span>Partenza</span><span>4 ore</span><span>8 ore</span></div>`;
}
function spedizione(){
  const e=db.foto.viaggi?.sped;if(!e)return'';
  const s=(inizioMs(e.desde)+TETTO*60000-Date.now())/1000;
  return `<h2>Mega Spedizione</h2><div class="foglio"><div class="riga"><span>Cercano</span><span>${esc(STRUMENTI[e.item]||'?')}</span></div><div class="riga"><span>${s>0?'Tornano tra':'Sono tornati'}</span><span ${s>0?'data-sped':''}>${s>0?durata(s):'Ritirali sul TamaPoke'}</span></div>${barra((1-Math.max(0,s)/(TETTO*60))*100,'alta')}<div class="linea" style="padding:4px 0 10px">${e.chi.map(c=>figurina(c.sp,{tag:'span',shiny:c.shiny})).join('')}</div></div>`;
}
function pViaggio(){
  const f=db.foto,v=viaggio(),st=[...(db.viaggi||[])].reverse();
  let h='<button class="secondario torna" data-a="torna">Torna a Oggi</button>';
  if(!f.viaggi)h+='<h2>Avventura dal vivo</h2><p>Per seguirla serve il firmware 1.67.10: sul TamaPoke apri Impostazioni, Wi-Fi e cerca gli aggiornamenti.</p>';
  else if(!v)h+='<h2>Nessuno è in viaggio</h2><p>Sul TamaPoke premi il pulsante della mappa e scegli Avventura. Se è collegato al Wi-Fi, qui la vedrai partire dopo circa un minuto.</p>';
  else{
    const min=minuti(v),t=trovati(v.cose,min),max=min>=TETTO,g=crescita(min),nomeT=esc(f.p.nick||nome(f.p.sp,f.p.form));
    h+=`${scenaViva(v,min)}<div class="tempo"><span><small>${max?'Viaggio completo':'In viaggio da'}</small><b class="crono" data-crono></b></span><span><small>${max||t.length>=8?'Oggetti':'Prossima tappa tra'}</small><b class="crono" ${max||t.length>=8?'':'data-tappa'}>${max||t.length>=8?t.length:''}</b></span></div>${max?'<p class="stato-pet">Di più non possono fare: richiamali dal TamaPoke!</p>':''}
    <h2>La strada fatta</h2><div class="foglio" style="padding-block:22px 12px">${mappa(v,min)}</div>
    <h2>Trovati finora</h2>${t.length?`<ul class="borsa">${[...t].reverse().map(([id,i],k)=>`<li style="--i:${k}"><i class="cosa k${TASCA[id]}">${icona(TASCA[id])}</i><b>${esc(STRUMENTI[id])}</b><small class="quieto">${new Date(inizioMs(v.desde)+(i+1)*TAPPA*60000).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}</small></li>`).join('')}</ul>`:`<p class="quieto">${min<TAPPA?'Il primo ritrovamento può arrivare dopo 40 minuti.':'Ancora niente, ma la strada è lunga.'}</p>`}
    <h2>Esperienza</h2><div class="foglio"><div class="riga su"><span>${nomeT}</span><span>circa ${g.toFixed(1).replace('.',',')} livelli</span></div>${barra(g/1.25*100,'alta')}<p class="quieto" style="padding-bottom:8px">La squadra guadagna la metà, chi viene dalle cassette un quarto. Oltre il limite di livello della regione non si sale. L’esperienza arriva al ritorno.</p></div>
    <h2>Chi partecipa</h2><div class="griglia">${v.chi.map((c,i)=>figurina(c.sp,{shiny:c.shiny,i,tag:'span',sotto:i?i<f.squadra.length?'Squadra':'Cassetta':'Guida'})).join('')}</div>`;
  }
  h+=f.viaggi?spedizione():'';
  if(st.length)h+=`<h2>Viaggi passati</h2><div class="foglio">${st.slice(0,12).map(x=>`<div class="passato"><span class="riga"><span>${giorno(x.da)}</span><span>${durata(x.min*60).replace(/ 00 s$/,'')}</span></span><small>${x.cose.length?x.cose.map(i=>esc(STRUMENTI[i]||'?')).join(', '):'Nessun oggetto'}</small></div>`).join('')}</div>`;
  return h;
}

// Orologi e piccole scenette, solo finche' una scena e' a schermo.
let tappaVista=-1,scenetta=0;
setInterval(()=>{
  const v=viaggio(),el=document.querySelectorAll('[data-crono]');
  const sp=$('[data-sped]');if(sp){const s=(inizioMs(db.foto.viaggi.sped.desde)+TETTO*60000-Date.now())/1000;if(s<=0)disegna();else sp.textContent=durata(s)}
  if(!v||!el.length||document.hidden){tappaVista=-1;return}
  const min=minuti(v),n=Math.floor(min/TAPPA);
  if(tappaVista>=0&&n!==tappaVista){tappaVista=n;if(!document.querySelector('dialog[open]')){disegna();if(trovati(v.cose,min).some(x=>x[1]===n-1))avvisa('La squadra ha trovato: '+STRUMENTI[v.cose[n-1]]+'!')}return}
  tappaVista=n;
  el.forEach(e=>e.textContent=durata(min*60));
  const t=$('[data-tappa]');if(t)t.textContent=durata(((n+1)*TAPPA-min)*60);
  if(++scenetta%7===0)document.querySelectorAll('.viva').forEach(s=>{const e=min>=TETTO?'zzz':['','♪','','!','zzz','','♥','?'][seme(scenetta)%8],f=s.querySelector('.fumetto');f.textContent=e;s.classList.toggle('sosta',e==='zzz');s.dataset.ev=e?'si':''});
},1000);
