import { edge, type Lane, type Shell } from './data';
import type { Bay } from './fracture';
import type { Batch } from './geometry';
import { crossingPanel } from './bulevar';

// These signs concern vehicles approaching one mouth of a shared street.
// Neither a no-entry sign nor a cul-de-sac bars a pedestrian from crossing.
// Locate each bracket on its actual wall so damage to that bay removes it.
type Mark = 'entry' | 'deadEnd' | 'stop' | 'garage' | 'parking' | 'bothSides' | 'noRight' | 'crossingTurn' | 'straight' | 'yield';
type Site = [face:number, vertexX:number, along:number, direction:1|-1, mark:Mark];
const sites: Record<number,Site> = {
  17080: [2,283156,-5.95,-1,'entry'], // Luis Braille from José Manuel Carrasco
  15474: [3,265127,2.25,1,'entry'],   // Pintor Rosales from Nueva
  9198: [2,349694,4.65,1,'deadEnd'],  // parking side of Bravo Murillo
  8665: [7,349881,0,1,'entry'],       // Ibáñez Marín, looking west
  9854: [1,355984,-11.63,1,'stop'],   // Huerta de los Frailes at Ramón y Cajal
  17404: [4,290900,9.20,1,'entry'],   // Iglesia, from Gabriel y Galán
  17498: [4,291612,-3.40,-1,'straight'], // Emigrante, over the parking disc
  18327: [1,308617,1.98,1,'bothSides'], // both sides of Cruz
  17540: [3,288406,-8.07,1,'stop'],    // P55, exit from Miguel de Unamuno
  11084: [2,361286,-4.08,1,'yield'],   // M37, Alcazaba at López de Ayala
};

// Estimate the post centres at the measured kerb, leaving the ramps and
// the length of the garden paths clear. Each post has a single lane owner
// for the visual batch and the physical pole, even across a sector seam.
type Post = [x:number, z:number, nx:number, nz:number, mark:Mark];
const posts = new Map<number, {z:number, list:Post[]}>();
function add(x:number,z:number,u:number,...list:Post[]) {
  posts.set(x*2_000_000+u,{z,list});
}
// M06, entrance to the tiled alley from Antonio Rodas.
add(364746,-42793,361262,[3642.63,-425.71,.83,-.56,'entry']);
// M16 and M75. These red rings expressly allow access to garages.
add(372805,-23012,371175,[3722.14,-232.00,.26,.966,'garage'],[3723.59,-225.72,-.24,-.97,'garage']);
add(369540,-34252,373760,[3692.96,-338.52,.35,-.94,'garage']);
add(367205,-33705,368050,[3678.33,-341.98,.974,-.23,'crossingTurn']);
// P72. These two freestanding discs face different approaches.
add(289694,80262,292146,[2911.16,800.31,1,.07,'noRight']);
add(292146,80431,292064,[2923.85,795.52,-.26,.97,'parking']);
// P80, Silos facing Nueva. STOP on the west, no entry from the south.
add(268300,100644,268245,[2679.12,1014.35,.04,-1,'stop'],[2686.03,1012.70,-.05,1,'entry']);
// P86. Both arms of El Romero have no-entry discs at Sauce.
add(310932,94690,313671,[3131.36,943.94,1,.026,'entry'],[3131.61,950.65,1,.026,'entry']);
add(313671,94763,317698,[3141.13,944.13,-1,0,'entry'],[3141.52,951.02,-1,0,'entry']);

export function signPosts(row:Lane) {
  if(row[5]===3)return;
  const found=posts.get(row[0]*2_000_000+row[2]);
  return found?.z===row[1] ? found.list : undefined;
}

export const postHeight=(mark:Mark)=>mark==='crossingTurn'?2.64:mark==='garage'?2.08:2.41;

export function streetSigns(b:Batch,row:Lane) {
  const list=signPosts(row);
  if (!list) return;
  for (const [x,z,u,v,mark] of list) {
    const d=Math.hypot(u,v), nx=u/d, nz=v/d;
    const h=mark==='crossingTurn'?1.77:postHeight(mark)-.17;
    if(mark==='crossingTurn')crossingPanel(b,x,z,-nx,-nz);
    else {
      b.column(x,z,.075,.09,.079,.062,0x686967,23,8);
      b.column(x,z,.154,h+.088,.039,.037,0x929594,23,8);
    }
    for (const base of [h-.13,h+.106])
      b.column(x,z,base,.024,.044,.044,0x626666,23,8);
    face(b,mark,x+.074*nx,h,z+.074*nz,nx,nz);
  }
}

const metal=0x797e80, white=0xf5f3e7, red=0xc72929, blue=0x175fa1;

export function accessSign(b:Batch,row:Shell,lost?:readonly Bay[]) {
  const site = sites[row[4]];
  if (!site) return;
  const [i,vertexX,at,dir,mark] = site;
  if (row[6][i*2]!==vertexX || row[0]<290) return;
  const f=edge(row,i,(i+1)%row[5][0]), c=Math.cos(f.yaw), s=Math.sin(f.yaw);
  const ox=f.x+c*at, oz=f.z-s*at;
  function mounted(y:number,symbol:Mark) {
    if(lost?.some(cell=>cell.face===i && Math.abs(cell.along-at)<cell.w*.5+.09 && Math.abs(cell.y-y)<cell.h*.5+.19))return;
    // Two short zinc straps keep the footway clear of additional poles.
    for (const h of [y-.11,y+.11]) {
      const x=ox-.04*dir*c, z=oz+.04*dir*s;
      b.wall(x,z,x+s*.59,z+c*.59,h-.022,h+.022,metal,16);
    }
    face(b,symbol,ox+.54*s,y,oz+.54*c,c*dir,-s*dir,row[4]===17080);
  }
  if(mark==='straight'){
    mounted(2.44,'parking');
    mounted(3.12,'straight');
  }else mounted(2.44,mark);
}

// Cap-height six, a single outline per stroke. The small plates stay in
// the host mesh and use the same material on WebGL and mobile.
const letters: Record<string,string> = {
  A:'000516364540 0242', B:'00063645443303 033342413000', C:'461605011040',
  D:'00063645413000', E:'46060040 0333', G:'4616050110404323',
  J:'4641301001', L:'060040', M:'0006234640', O:'010516364541301001',
  P:'00063645443303', R:'00063645443303 2340', S:'46160504133342413000',
  T:'0646 2620', X:'0640 0046',
};
function face(b:Batch,mark:Mark,x:number,y:number,z:number,nx:number,nz:number,plate=false) {
  function point(u:number,v:number,depth:number,colour:number) {
    b.point(x+nz*u+nx*depth,y+v,z-nx*u+nz*depth,colour,u,v,16);
  }
  function bar(u:number,v:number,w:number,h:number,colour:number,depth=.009) {
    const j=b.pts.length/3;
    point(u-w/2,v-h/2,depth,colour);
    point(u+w/2,v-h/2,depth,colour);
    point(u+w/2,v+h/2,depth,colour);
    point(u-w/2,v+h/2,depth,colour);
    b.ids.push(j,j+1,j+2,j,j+2,j+3);
  }
  function stroke(u:number,v:number,a:number,c:number,r:number,colour:number,depth:number) {
    const j=b.pts.length/3, d=Math.hypot(a-u,c-v);
    if (!d) return;
    const t=(a-u)*r/d,q=(c-v)*r/d;
    point(u-t+q,v-q-t,depth,colour);
    point(a+t+q,c+q-t,depth,colour);
    point(a+t-q,c+q+t,depth,colour);
    point(u-t-q,v-q+t,depth,colour);
    b.ids.push(j,j+1,j+2,j,j+2,j+3);
  }
  function label(text:string,centre:number,size:number,colour:number) {
    for (let k=0;k<text.length;k++) {
      if (text[k]===' ') continue;
      const ox=(6.15*(k-(text.length-1)/2)-2)*size, oy=centre-3*size;
      for (const path of letters[text[k]].split(' '))
        for (let i=2;i<path.length;i+=2)
          stroke(ox+Number(path[i-2])*size,oy+Number(path[i-1])*size,
            ox+Number(path[i])*size,oy+Number(path[i+1])*size,size*.52,colour,.014);
    }
  }
  // Front, narrow rolled edge and plain reverse. Build on the existing
  // street batch without textures, another material or an extra draw.
  const n=mark==='deadEnd'?4:mark==='stop'?8:mark==='yield'?3:24;
  const radius=n===24?.305:n===8?.351:.413;
  const parking=mark==='parking'||mark==='bothSides', turn=mark==='noRight'||mark==='crossingTurn';
  const ring=mark==='garage'||mark==='yield'||parking||turn;
  const inner=mark==='yield'?.672:ring?.756:.913;
  const colour=mark==='garage'||mark==='yield'||turn?white:mark==='deadEnd'||parking||mark==='straight'?blue:red;
  const first=b.pts.length/3;
  for (let k=0;k<n;k++) {
    const a=2*Math.PI*(k+.5)/n+(n===3?Math.PI/2:0),u=radius*Math.cos(a),v=radius*Math.sin(a);
    point(u,v,-.033,metal);
    point(u,v,0,ring?red:white);
    point(u*inner,v*inner,0,ring?red:white);
    point(u*inner,v*inner,0,colour);
    const j=first+4*k, m=first+4*((k+1)%n);
    b.ids.push(j,m,m+1,j,m+1,j+1,j+1,m+1,m+2,j+1,m+2,j+2);
    if (k>0 && k+1<n) b.ids.push(first,m,j,first+3,j+3,m+3);
  }
  if (mark==='garage') {
    bar(0,-.444,.698,.222,0x28313c,.001);
    bar(0,-.444,.678,.202,white,.007);
    label('EXCEPTO ACCESO',-.404,.0073,0x161b22);
    label('A GARAJES',-.482,.0082,0x161b22);
  } else if (mark==='straight') {
    bar(0,-.015,.068,.328,white);
    stroke(-.104,.061,0,.172,.024,white,.009);
    stroke(.104,.061,0,.172,.024,white,.009);
  } else if (parking) {
    stroke(-.171,.171,.171,-.171,.026,red,.006);
    if(mark==='bothSides')label('AMBOS LADOS',0,.0063,white);
  } else if (turn) {
    const black=0x171b1b;
    bar(-.08,-.035,.051,.244,black,.004);
    bar(.025,.062,.197,.047,black,.004);
    stroke(.086,.001,.155,.062,.016,black,.004);
    stroke(.086,.123,.155,.062,.016,black,.004);
    stroke(-.169,-.169,.169,.169,.026,red,.012);
  } else if (mark==='entry') {
    bar(0,0,.395,.092,white);
    // The small plate over Luis Braille is visible but the exception
    // cannot be read with confidence. Do not invent its wording.
    if (plate) {
      bar(0,.304,.041,.09,metal,-.025);
      bar(0,.387,.435,.145,white,0);
    }
  } else if (mark==='deadEnd') {
    bar(0,-.045,.078,.289,white);
    bar(0,.119,.282,.112,white);
    bar(0,.119,.25,.085,red,.015);
  } else if (mark==='stop') {
    // Stencil the four block letters in face coordinates.
    for (const [u,v,w,h] of [
      [-15,6,8,2],[-15,0,8,2],[-15,-6,8,2],[-18,3,2,4],[-12,-3,2,4],
      [-5,6,8,2],[-5,-1,2,12],
      [5,6,8,2],[5,-6,8,2],[2,0,2,10],[8,0,2,10],
      [15,6,8,2],[15,0,8,2],[12,3,2,4],[12,-4,2,6],[18,3,2,4],
    ]) bar(u*.011,v*.011,w*.011,h*.011,white);
  }
}
