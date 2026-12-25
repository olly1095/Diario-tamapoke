const $=s=>document.querySelector(s),attesa=ms=>new Promise(r=>setTimeout(r,ms));
let link='';
function dici(t,c=''){const e=$('#esito');e.hidden=false;e.className='esito '+c;e.textContent=t}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');

async function conSeriale(lavoro){
  const p=await navigator.serial.requestPort();
  const i=p.getInfo?.()||{};
  // 303a:1001 e' la modalita' installazione: il gioco non sta girando
  if(i.usbVendorId===0x303a&&i.usbProductId===0x1001)throw Error('Il TamaPoke è ancora in modalità installazione. Stacca il cavo, riaccendilo senza premere BOOT e, quando vedi il gioco, ricollegalo.');
  await p.open({baudRate:115200});
  await p.setSignals?.({dataTerminalReady:true}).catch(()=>{});
  const r=p.readable.getReader(),w=p.writable.getWriter(),dec=new TextDecoder();
  let testo='',chiuso=false;
  const ciclo=(async()=>{try{for(;;){const{value,done}=await r.read();if(done)break;testo=(testo+dec.decode(value,{stream:true})).slice(-20000)}}catch{}chiuso=true})();
  const aspetta=async(re,ms)=>{const fine=Date.now()+ms;while(Date.now()<fine&&!chiuso){const m=re.exec(testo);if(m)return m;await attesa(100)}return null};
  const manda=async t=>{testo='';await w.write(new TextEncoder().encode(t+'\n'))};
  try{return await lavoro(manda,aspetta)}
  finally{await r.cancel().catch(()=>{});await ciclo;r.releaseLock();w.releaseLock();await p.close().catch(()=>{})}
}
// Il TamaPoke taglia le righe oltre i 64 caratteri circa: con un indirizzo dentro
// la risposta arriva a meta'. Percio' qui si leggono solo righe corte, la chiave di
// lettura si calcola nel browser e la conferma vera la da' il server.
const RISPOSTA=/diario url=(\S+)/,CORTA=/diario url=- lettura=- wifi=(\d)/;

$('#vai').onclick=async()=>{
  const b=$('#vai');
  if(!navigator.serial){dici('Questo browser non può usare la porta USB. Usa Chrome o Edge su un computer.','male');return}
  let base;try{base=new URL($('#u').value.trim());if(base.protocol!=='https:')throw 0}catch{dici('Scrivi l\u2019indirizzo del server, che inizia con https://','male');$('#u').focus();return}
  const url=base.origin+'/foto';
  b.disabled=true;
  try{
    // prima la porta (serve il clic), poi i controlli
    await conSeriale(async(manda,aspetta)=>{
      dici('Controllo il server…');
      const ok=await fetch(base.origin+'/').then(r=>r.text()).then(t=>t==='Diario TamaPoke').catch(()=>false);
      if(!ok)throw Error('A questo indirizzo non risponde il server del Diario. Controlla di averlo copiato bene; se lo hai appena creato, aspetta un minuto e riprova.');
      dici('Parlo con il TamaPoke…');
      let vivo=false;
      const chiedi=async(cmd,re,volte)=>{for(let i=0;i<volte;i++){await manda(cmd);const m=await aspetta(re,2500);if(m)return m}return null};
      if(!await chiedi('DIARIO',RISPOSTA,6)){
        await manda('WIFI');vivo=!!await aspetta(/\S/,3000);
        throw Error(vivo?'Il TamaPoke risponde, ma non ha il firmware del Diario con internet. Reinstallalo dalla pagina del firmware e riprova.':'Il TamaPoke non risponde. Controlla che il gioco sia acceso sullo schermo, stacca e riattacca il cavo, poi scegli di nuovo la porta.');
      }
      // OFF toglie la vecchia configurazione e risponde con una riga corta e completa
      const w=await chiedi('DIARIO OFF',CORTA,4);
      const chiave=hex(crypto.getRandomValues(new Uint8Array(32)));
      const lettura=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(chiave)));
      let salvato=false;
      for(let i=0;i<4&&!salvato;i++){await manda('DIARIO SET '+url+' '+chiave);const m=await aspetta(/diario url=(https:\S{12,})/,3000);salvato=!!m&&url.startsWith(m[1].slice(0,url.length))}
      if(!salvato)throw Error('Il TamaPoke non ha salvato la configurazione. Riprova.');
      link=new URL('../',location.href).href+'#'+new URLSearchParams({u:url,r:lettura});
      const q=qrcode(0,'M');q.addData(link);q.make();$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});$('#tel').hidden=false;$('#copia').textContent='Copia il link';
      if(w&&w[1]!=='1'){dici('Configurazione salvata, ma manca il Wi-Fi: nelle impostazioni del gioco apri Wi-Fi e collegalo alla rete di casa.','male');return}
      dici('Configurazione salvata. Aspetto il primo invio, può volerci un minuto…');
      await manda('DIARIO ORA');
      let codice=null;
      for(const fine=Date.now()+90000;Date.now()<fine;){
        const e=await aspetta(/\[diario\] [^\r\n(]+\((-?\d+)\)/,4000);
        if(e)codice=e[1];
        const r=await fetch(url,{headers:{Authorization:'Bearer '+lettura},cache:'no-store'}).catch(()=>null);
        if(codice==='200'||r?.ok){dici('Funziona: il TamaPoke ha inviato i progressi. Ora collega il telefono qui sotto.','bene');return}
        if(codice)break;
      }
      if(!codice)dici('Configurazione salvata. Il primo invio non è ancora partito: succede durante una lotta o se il Wi-Fi è occupato. Il TamaPoke riproverà da solo.');
      else dici('Configurazione salvata, ma il primo invio non è riuscito (codice '+codice+'). '+(+codice<=-10&&+codice>-20?'Controlla il Wi-Fi nelle impostazioni del gioco.':'Riproverà tra 10 minuti.'),'male');
    });
  }catch(e){
    if(e.name==='NotFoundError')dici('Nessuna porta scelta.');
    else if(e.name==='NetworkError'||e.name==='InvalidStateError')dici('La porta è occupata o si è scollegata. Chiudi le altre pagine che la usano, stacca e riattacca il cavo e riprova.','male');
    else dici(e.message,'male');
  }finally{b.disabled=false}
};
$('#copia').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('#copia').textContent='Link copiato'}catch{prompt('Copia questo link:',link)}};
