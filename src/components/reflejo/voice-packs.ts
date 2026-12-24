// Shared by the static asset builder and the browser. The full list of names
// is also stored in the header, so an outdated cache can never swap lines.
export function voicePacks(clips: readonly {file: string}[]) {
  const packs: {name: string; files: string[]}[] = [];
  for (let i=0; i<clips.length; i+=24) {
    const files=clips.slice(i,i+24).map(c=>c.file);
    let version=2166136261;
    for(const c of files.join('|'))version=Math.imul(version^c.charCodeAt(0),16777619);
    packs.push({name:'batch-'+i+'-'+(version>>>0).toString(16)+'.bin',files});
  }
  return packs;
}

export function unpackVoices(data:ArrayBuffer,files:string[]) {
  if(data.byteLength<4||data.byteLength>8_000_000)throw Error('Paquete de voces no válido');
  const end=4+new DataView(data).getUint32(0,true);
  if(end>16_384||end>data.byteLength)throw Error('Índice incompleto');
  const header:unknown=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,end-4)));
  if(!Array.isArray(header)||header.length!==files.length)throw Error('Faltan tomas');
  let offset=end;
  const parts=files.map((expected,i)=>{
    const row=header[i];
    if(!Array.isArray(row)||row[0]!==expected||!Number.isSafeInteger(row[1])||
       row[1]<1||row[1]>200_000||offset+row[1]>data.byteLength)throw Error('Toma no válida');
    const start=offset;
    offset+=row[1];
    return data.slice(start,offset);
  });
  if(offset!==data.byteLength)throw Error('Tamaño inesperado');
  return parts;
}
