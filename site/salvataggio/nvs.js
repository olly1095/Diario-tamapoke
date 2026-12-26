// Legge le voci della memoria NVS, anche quelle segnate come eliminate ma non ancora
// sovrascritte. Escono SOLO quelle del gioco ("tamapoke"): la password del Wi-Fi e le
// chiavi del server stanno in altri spazi e non finiscono mai nel file da inviare.
const TAB=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n>>>0});
export function crc(b){let c=0;for(const x of b)c=TAB[(c^x)&255]^(c>>>8);return~c>>>0}   // quello di esp: parte da 0 e nega alla fine
const b64=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)};
export function voci(m,spazio='tamapoke'){
  const dv=new DataView(m.buffer,m.byteOffset,m.length),tutte=[],pagine=[],idx=new Set();
  for(let p=0;p<m.length/4096;p++){
    const o=p*4096;pagine.push({p,stato:dv.getUint32(o,true),seq:dv.getUint32(o+4,true),ver:m[o+8]});
    for(let e=0;e<126;e++){
      const a=o+64+e*32,v=m.subarray(a,a+32);
      if(crc(new Uint8Array([...v.subarray(0,4),...v.subarray(8,32)]))!==dv.getUint32(a+4,true))continue;
      const k=new TextDecoder().decode(v.subarray(8,24)).replace(/\0.*$/s,''),span=v[2];
      if(!span||e+span>126)continue;
      const st=m[o+32+(e>>2)]>>((e&3)*2)&3;
      if(v[0]===0){if(k===spazio&&v[1]===1)idx.add(v[24]);continue}
      const r={p,e,st,ns:v[0],ty:v[1],ck:v[3],k,d:b64(v.subarray(24,32))};
      if(span>1){const n=v[1]===0x21||v[1]===0x42||v[1]===0x41?v[24]|v[25]<<8:0,x=m.subarray(a+32,a+32*span).subarray(0,n);r.n=n;r.ok=crc(x)===dv.getUint32(a+28,true);r.dati=b64(x)}
      tutte.push(r);
    }
  }
  return{pagine,trovato:idx.size>0,voci:tutte.filter(r=>idx.has(r.ns)).map(({ns,...r})=>r)};
}
