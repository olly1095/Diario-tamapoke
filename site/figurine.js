// Simboli originali dei 18 tipi (24x24) e disegno delle figurine.
const SIMBOLO=['',
'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z',
'M13 2c1 4 6 6 6 12a7 7 0 0 1-14 0c0-3 2-4 3-7 1 1 2 2 2 4 2-2 3-5 3-9Zm-1 11c-2 2-3 3-3 4.500a3 3 0 0 0 6 0c0-1.500-1.500-2.500-3-4.500Z',
'M12 2c4 5 7 8.500 7 12.500a7 7 0 0 1-14 0C5 10.500 8 7 12 2Zm-4 12c0 3 1.500 4.500 4 5-1.500-1.500-2.300-3-2.300-5Z',
'M4 20C3 10 9 3 21 3c0 12-6 18-14 16l5-8-7 9Z',
'M14 2 4 14h6l-1 8 11-13h-7Z',
'M11 2h2v4l3-2 1 2-4 3v2l2-1V5h2v3l3-1 1 2-3 1 3 2-1 2-4-3-2 1 2 1 4-3 1 2-3 2 3 1-1 2-3-1v3h-2v-4l-2-1v2l4 3-1 2-3-2v4h-2v-4l-3 2-1-2 4-3v-2l-2 1v4H7v-3l-3 1-1-2 3-1-3-2 1-2 4 3 2-1-2-1-4 3-1-2 3-2-3-1 1-2 3 1V5h2v5l2 1V9L7 6l1-2 3 2Z',
'M6 9V5h3v4h1V3h3v6h1V4h3v6h1V7h2v8c0 4-3 6-7 6s-8-2-8-6V9Zm3 4v2h6v-2Z',
'M9 9a6 6 0 1 1 0 12A6 6 0 0 1 9 9Zm9-1a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7ZM13 2a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5ZM7 12a3 3 0 0 0-2 3h2a1 1 0 0 1 1-1Z',
'M2 20 9 6l4 7 3-5 6 12Zm7-9-2 4 2-1 2 1Z',
'M3 5c8 0 13 1 18 5-3 0-4 0-5 1 2 0 3 .500 4 1-2 .500-4 .500-5 1.500 1 0 2 .300 3 1-5 3-11 1-15-9.500Zm3 12c3 1 6 1 9 0l-3 4Z',
'M12 3a9 9 0 1 0 9 9h-3a6 6 0 1 1-6-6 4.500 4.500 0 1 0 4.500 4.500h-3A1.500 1.500 0 1 1 12 9a3 3 0 0 1 3 3h3a6 6 0 0 0-6-9Z',
'M8 3l2 2h4l2-2 1.500 1.500L16 6.500 17 9H7l1-2.500-1.500-2ZM6 10h5v11c-3-.500-5-3-5-6Zm7 0h5v5c0 3-2 5.500-5 6ZM2 11h3v2H2Zm17 0h3v2h-3ZM2 17h3v2H2Zm17 0h3v2h-3Z',
'M8 3h8l6 7-3 10H6L2 11Zm1 3-4 5 4 1 4-3Zm7 1-2 4 4 6 1-6Z',
'M12 2c5 0 8 4 8 9v11l-3-2-2.500 2L12 20l-2.500 2L7 20l-3 2V11c0-5 3-9 8-9ZM9 9a1.700 2 0 1 0 0 4 1.700 2 0 0 0 0-4Zm6 0a1.700 2 0 1 0 0 4 1.700 2 0 0 0 0-4Z',
'M5 2c1 7 1 12-2 19 4-3 6-8 6-14Zm7 0c1 8 1 13-1 20 4-4 6-10 5-16Zm7 1c1 6 1 11 0 17 3-4 4-9 2-14Z',
'M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2Zm3 5 1 2 2 1-2 1-1 2-1-2-2-1 2-1Z',
'M8 2h8l6 10-6 10H8L2 12Zm4 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3Zm7 0 .800 2.200L22 5l-2.200.800L19 8l-.800-2.200L16 5l2.200-.800Z'];
document.body.insertAdjacentHTML('afterbegin','<svg width="0" height="0" style="position:absolute" aria-hidden="true">'+SIMBOLO.map((d,i)=>d?`<symbol id="t${i}" viewBox="0 0 24 24"><path fill-rule="evenodd" d="${d}"/></symbol>`:'').join('')+'</svg>');
const simbolo=t=>`<svg class="sim" aria-hidden="true"><use href="#t${t}"/></svg>`;

// Foto scelte dalla persona, una per specie, solo su questo telefono.
const foto=new Map();
const dbFoto=new Promise((ok,no)=>{try{const r=indexedDB.open('diario-foto',2);r.onupgradeneeded=()=>{for(const n of['f','r'])if(!r.result.objectStoreNames.contains(n))r.result.createObjectStore(n)};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}catch(e){no(e)}});
dbFoto.catch(()=>{});
const conFoto=async(modo,f,dove='f')=>{const d=await dbFoto;return new Promise((ok,no)=>{const t=d.transaction(dove,modo),r=f(t.objectStore(dove));t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error)})};
function mostraFoto(sp,blob){if(foto.has(sp))URL.revokeObjectURL(foto.get(sp).url);if(blob)foto.set(sp,{blob,url:URL.createObjectURL(blob)});else foto.delete(sp)}
async function caricaFoto(){try{const d=await dbFoto;await new Promise(ok=>{const c=d.transaction('f').objectStore('f').openCursor();c.onsuccess=()=>{const x=c.result;if(!x)return ok();mostraFoto(x.key,x.value);x.continue()};c.onerror=ok})}catch{}}
async function salvaFoto(sp,file){
  const b=await createImageBitmap(file),l=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=Math.min(560,l);
  c.getContext('2d').drawImage(b,(b.width-l)/2,(b.height-l)/2,l,l,0,0,c.width,c.height);b.close();
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
  await conFoto('readwrite',s=>s.put(blob,sp));mostraFoto(sp,blob);
}
// Istantanee del TamaPoke: chiave id-ora, uguale via Bluetooth e internet.
// Una cancellata resta come segnaposto, cosi' non torna alla lettura dopo.
const ricordi=new Map();
function tieni(k,v){const x=ricordi.get(k);if(x?.url)URL.revokeObjectURL(x.url);ricordi.set(k,v.via?v:{...v,url:URL.createObjectURL(v.blob)})}
async function aggiungiRicordo(k,v){await conFoto('readwrite',s=>s.put(v,k),'r');tieni(k,v)}
async function caricaRicordi(){try{const d=await dbFoto;await new Promise(ok=>{const c=d.transaction('r').objectStore('r').openCursor();c.onsuccess=()=>{const x=c.result;if(!x)return ok();if(!ricordi.has(x.key))tieni(x.key,x.value);x.continue()};c.onerror=ok})}catch{}}
const vivi=()=>[...ricordi].filter(([,v])=>!v.via).sort((a,b)=>b[1].t-a[1].t);

async function togliFoto(sp){await conFoto('readwrite',s=>s.delete(sp));mostraFoto(sp)}

// Il fondo cambia con il numero: ogni figurina ha un disegno suo, sempre uguale.
const seme=n=>{let x=Math.imul(n+77,2654435761);x=Math.imul(x^x>>>16,2246822507);x=Math.imul(x^x>>>13,3266489909);return(x^x>>>16)>>>0};
const catena=sp=>{const c=[radice(sp)];while(c.length<4&&EVO[c.at(-1)-1][0]&&!c.includes(EVO[c.at(-1)-1][0]))c.push(EVO[c.at(-1)-1][0]);return c.includes(sp)?c:[radice(sp),sp]};
function arte(sp){
  const s=seme(sp),[a,b]=TIPI[sp-1],f=foto.get(sp);
  return `<span class="arte d${s%6}" style="--t:${TINTA[a]};--b:${TINTA[b||a]};--g:${s%360}deg;--x:${20+s%61}%;--y:${15+(s>>8)%55}%">${f?`<img src="${f.url}" alt="">`:simbolo(a)}${!f&&b?`<i>${simbolo(b)}</i>`:''}</span>`;
}
function figurina(sp,{shiny=false,sotto='',i=0,tag='button',form=0}={}){
  const g=(seme(sp)%5-2)*.55;
  return `<${tag} class="fig${shiny?' shiny':''}" ${tag==='button'?`data-fig="${sp}"`:''} style="--r:${g}deg;--i:${Math.min(i,24)}">${arte(sp)}<span class="et"><small>${sp}</small><b>${esc(nome(sp,form))}</b>${sotto?`<small>${sotto}</small>`:''}</span></${tag}>`;
}
const casella=(sp,visto)=>`<button class="casella${visto?' visto':''}" data-fig="${sp}"><b>${sp}</b><small>${esc(NOMI[sp-1])}</small></button>`;
