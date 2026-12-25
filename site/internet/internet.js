const $=s=>document.querySelector(s),attesa=ms=>new Promise(r=>setTimeout(r,ms));
let link='';
function dici(t,c=''){const e=$('#esito');e.hidden=false;e.className='esito '+c;e.textContent=t}
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');

async function conSeriale(lavoro){
  const p=await navigator.serial.requestPort();
  await p.open({baudRate:115200});
  const r=p.readable.getReader(),w=p.writable.getWriter(),dec=new TextDecoder();
  let testo='',chiuso=false;
  const ciclo=(async()=>{try{for(;;){const{value,done}=await r.read();if(done)break;testo=(testo+dec.decode(value,{stream:true})).slice(-20000)}}catch{}chiuso=true})();
  const aspetta=async(re,ms)=>{const fine=Date.now()+ms;while(Date.now()<fine&&!chiuso){const m=re.exec(testo);if(m)return m;await attesa(100)}return null};
  const manda=async t=>{testo='';await w.write(new TextEncoder().encode(t+'\n'))};
  try{return await lavoro(manda,aspetta)}
  finally{await r.cancel().catch(()=>{});await ciclo;r.releaseLock();w.releaseLock();await p.close().catch(()=>{})}
}
const STATO=/diario url=(\S+) lettura=(\S+) wifi=(\d) esito=(-?\d+)\r?\n/;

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
      let s=null;for(let i=0;i<4&&!s;i++){await manda('DIARIO');s=await aspetta(STATO,3000)}
      if(!s)throw Error('Il TamaPoke non risponde. Controlla che sia acceso e che abbia l\u2019ultimo firmware del Diario.');
      let lettura=s[2];
      if(s[1]!==url){
        const chiave=hex(crypto.getRandomValues(new Uint8Array(32)));
        await manda('DIARIO SET '+url+' '+chiave);
        const n=await aspetta(STATO,5000);
        if(!n||n[1]!==url)throw Error('Il TamaPoke non ha salvato la configurazione. Riprova.');
        lettura=n[2];s=n;
      }
      link=new URL('../',location.href).href+'#'+new URLSearchParams({u:url,r:lettura});
      const q=qrcode(0,'M');q.addData(link);q.make();$('#qr').innerHTML=q.createSvgTag({cellSize:4,margin:2,scalable:true});$('#tel').hidden=false;
      if(s[3]!=='1'){dici('Configurazione salvata, ma manca il Wi-Fi: nelle impostazioni del gioco apri Wi-Fi e collegalo alla rete di casa.','male');return}
      dici('Configurazione salvata. Aspetto il primo invio, può volerci un minuto…');
      await manda('DIARIO ORA');
      const e=await aspetta(/\[diario\] ([^\r\n(]+) \((-?\d+)\)/,75000);
      if(!e)dici('Configurazione salvata. Il primo invio non è ancora partito: succede durante una lotta o se il Wi-Fi è occupato. Il TamaPoke riproverà da solo.');
      else if(e[2]==='200')dici('Funziona: il TamaPoke ha inviato i progressi.','bene');
      else dici('Configurazione salvata, ma il primo invio non è riuscito (codice '+e[2]+'). '+(+e[2]<=-10&&+e[2]>-20?'Controlla il Wi-Fi nelle impostazioni del gioco.':'Riproverà tra 10 minuti.'),'male');
    });
  }catch(e){
    if(e.name==='NotFoundError')dici('Nessuna porta scelta.');
    else if(e.name==='NetworkError'||e.name==='InvalidStateError')dici('La porta è occupata. Chiudi le altre pagine o programmi che la usano e riprova.','male');
    else dici(e.message,'male');
  }finally{b.disabled=false}
};
$('#copia').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('#copia').textContent='Link copiato'}catch{prompt('Copia questo link:',link)}};
