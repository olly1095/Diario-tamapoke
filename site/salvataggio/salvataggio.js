import{ESPLoader,Transport}from'./esptool.js';import{voci}from'./nvs.js';
const $=s=>document.querySelector(s),scarica=(b,n,t)=>{const u=URL.createObjectURL(new Blob([b],{type:t})),l=document.createElement('a');l.href=u;l.download=n;l.click();setTimeout(()=>URL.revokeObjectURL(u),9000)};
const di=(t,c='')=>{const e=$('#esito');e.hidden=false;e.className='esito '+c;e.textContent=t};
$('#vai').onclick=async()=>{
  if(!navigator.serial){di('Questo browser non può usare la porta USB. Apri la pagina con Chrome o Edge sul computer.','male');return}
  let tr;$('#vai').disabled=true;
  try{
    const porta=await navigator.serial.requestPort();tr=new Transport(porta,false);
    di('Mi collego…');
    // sola lettura: nessuna funzione di scrittura o cancellazione viene chiamata
    const l=new ESPLoader({transport:tr,baudrate:115200,terminal:{clean(){},writeLine(){},write(){}}});
    const chip=await l.main('no_reset');
    if(!/S3/.test(chip))throw Error('Questa scheda non sembra il TamaPoke ('+chip+').');
    di('Leggo la memoria, non staccare il cavo…');
    const m=await l.readFlash(0x9000,0x5000),r=voci(m);
    if(!r.trovato)throw Error('Memoria letta, ma non ci trovo dati del gioco.');
    scarica(m,'memoria-completa-PRIVATA.bin','application/octet-stream');
    await new Promise(k=>setTimeout(k,1200));
    scarica(JSON.stringify({v:1,letto:Date.now(),...r}),'memoria-tamapoke.json','application/json');
    di(`Fatto: ${r.voci.length} voci lette, ${r.voci.filter(x=>x.st!==2).length} appartengono a dati eliminati. Invia solo memoria-tamapoke.json. Ora spegni il TamaPoke.`,'bene');
  }catch(e){di(e?.name==='NotFoundError'?'Nessuna porta scelta.':'Lettura non riuscita: '+(e?.message||e)+' Ripeti dal punto 1: serve la modalità di lettura con BOOT.','male')}
  finally{try{await tr?.disconnect()}catch{}$('#vai').disabled=false}
};
