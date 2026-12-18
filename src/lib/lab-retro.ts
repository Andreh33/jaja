export const programs = {
  proyectos: { name: 'Proyectos', title:'Visor de proyectos', cue: 392 },
  tele: { name:'Televisor', title:'Televisor de pruebas', cue: 330 },
  consola: { name:'Terminal', title:'Terminal de Latech', cue: 248 },
  pistas: { name:'Circuitos', title:'Circuitos · juego de lógica', cue: 587 },
  ritmo: { name:'Rebobina', title:'Rebobina · juego de ritmo', cue: 494 },
  tomas: { name:'Papelera', title:'Tomas falsas', cue: 294 },
  ayuda: { name:'Léeme', title:'Léeme.txt', cue: 440 },
} as const;

export type Program = keyof typeof programs;
export const apps = Object.keys(programs) as Program[];

export function readProgram(id:string) {
  return Object.hasOwn(programs,id) ? id as Program : null;
}

type Command = { output:string; app?:Program; theme?:'mar'|'noche'; clear?:true; link?:string };
export function retroCommand(raw:string): Command {
  const key = raw.toLowerCase().trim().replace(/\s+/g,' ').replace(/^abrir /,'');
  const app = readProgram(key) ?? apps.find(id => programs[id].name.toLowerCase() === key);
  if (app && key!=='ayuda') return {output:'Abriendo ' + programs[app].name + '…', app};
  switch (key) {
    case 'help': case 'ayuda': case '?':
      return {output:'DIR · VER · FECHA · MAR · NOCHE · LIMPIAR · SALIR\nEscribe el nombre de una aplicación para abrirla.\nPrueba también los números del teletexto.'};
    case 'fecha': return {output:'18 DIC 1998   /   Reloj ficticio del sistema.'};
    case 'dir': case 'ls': return {output:'PROYECTOS   TELE   PISTAS   RITMO   TOMAS\nLEEME.TXT   ARCADE   CANAL 404\nGATOS       DRON   ECO'};
    case 'ver': case 'version': return {output:'LATECH 98  ·  Sistema experimental 0.98\nMemoria libre: 640 KB de imaginación.'};
    case 'noche': case 'mar': return {output:'Fondo actualizado.',theme:key};
    case 'léeme.txt': case 'leeme.txt': case 'leeme': return {output:'Abriendo ayuda…',app:'ayuda'};
    case 'cls': case 'limpiar': return {clear:true,output:''};
    case 'canal 404': case '404': return {link:'/lab/senal',output:'Abriendo la frecuencia perdida…'};
    case '99': case 'arcade': return {link:'/#arcade',output:'Insertando cartucho…'};
    case 'gato': case 'gatos': return {link:'/distrito#gatos',output:'Hay huellas en los tejados…'};
    case 'dron': return {link:'/distrito#dron',output:'Buscando una baliza en el Distrito…'};
    case 'eco': return {link:'/lab/eco',output:'Sigue las luces en el agua…'};
    case 'salir': return {link:'/lab',output:'Cerrando el escritorio…'};
    default: return {output:'Orden desconocida. Prueba AYUDA.'};
  }
}

// The four bits in a tile are north, east, south, west, clockwise.
export const wireLevels = [
  { width:3, path:[0,1,4,3,6,7,8] },
  { width:4, path:[0,4,8,12,13,9,5,1,2,3,7,6,10,14,15] },
  { width:5, path:[0,1,2,7,6,5,10,15,20,21,16,11,12,17,22,23,18,13,8,3,4,9,14,19,24] },
] as const;

export function rotateWire(tile:number) {
  return ((tile << 1) & 15) | (tile >> 3);
}
export function solution(level:number) {
  const { width, path }=wireLevels[level];
  const tiles=Array<number>(width*width).fill(0);
  for(const [i,index] of path.entries()) {
    if (i===0) continue;
    const prev:number=path[i-1];
    const delta=index-prev;
    const dir=delta===1?1:delta===-1?3:delta===width?2:0;
    tiles[prev] |= 1<<dir;
    tiles[index] |= 1<<((dir+2)%4);
  }
  return tiles;
}

export function scrambled(level:number) {
  return solution(level).map((tile,i)=>{
    const turns=(i*17+Math.floor(i/3)*11+level*13+1)%4;
    for(let n=0;n<turns;n++)tile=rotateWire(tile);
    return tile;
  });
}
export function conducting(tiles:number[],width:number) {
  const live=new Set<number>([0]);
  const queue=[0];
  for(let i=0;i<queue.length;i++) {
    const current=queue[i];
    for(const [dir,delta] of [-width,1,width,-1].entries()){
      if (!(tiles[current] & 1<<dir)) continue;
      if ((dir===1 && current%width===width-1)||(dir===3 && current%width===0))continue;
      const next=current+delta;
      if(next<0||next>=tiles.length||live.has(next)||!(tiles[next] & 1<<((dir+2)%4)))continue;
      live.add(next);queue.push(next);
    }
  }
  return live;
}

export function tapePosition(ms:number,round:number) {
  const turn = 1220 - round * 80;
  return 50-46*Math.cos(ms/turn*Math.PI);
}
export const tapeTargets = [32,72,48,81,24,56] as const;
export function tapeRating(position:number,round:number) {
  const difference=Math.abs(position-tapeTargets[round]);
  return difference<=3 ? 2 : difference<=Math.max(7,13-round) ? 1 : 0;
}
