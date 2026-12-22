import type { Front, Part } from './facades';

// Puente and Carolina Coronado share a corner, but only the longer return
// contains the playable opening. Retain the normal per-shell damage slices.
export function esquinaPuente(f: Front, mobile: boolean): Part[] {
  const parts: Part[] = [];
  const front = f.edgeId === 8, half = f.w / 2, h = f.h;
  const lime = 0xf6f1e9, grille = 0x292925, clay = 0x975238, door = 0.56;
  const face = front ? 0.13 : 0.044;
  function put(x: number, y: number, z: number, w: number, height: number, d: number,
    colour: number, code = 0, rz = 0, seed = .43) {
    const part: Part = { x, y, z, w, h: height, d, colour, code, rz, rx: 0, seed, bottom: .77, top: 1.03 };
    parts.push(part);
    return part;
  }
  function cable(x: number, y: number, u: number, v: number, z: number, dia: number, col = grille) {
    put((x+u)/2, (y+v)/2, z, Math.hypot(u-x,v-y)+.005, dia, .014, col, 9, Math.atan2(v-y,u-x));
  }
  function wall(a: number, b: number, bottom = 0) {
    if (b-a < .002) return;
    const c = (a+b)/2, w = b-a;
    put(c,(h+bottom)/2,face,w,h-bottom,face,lime,1);
    if (!front || bottom > 1) return;
    put(c,.53,.152,w,1.06,.026,0xcdab80,41);
    put(c,1.067,.168,w,.035,.041,clay,15);
  }
  const spans = front ? 7 : 16;
  for (let i=0;i<spans;i++) {
    const a = i*f.w/spans-half, b = a+f.w/spans;
    if (front) {
      wall(a,Math.min(b,door-.615));
      wall(Math.max(a,door-.615),Math.min(b,door+.615),2.484);
      wall(Math.max(a,door+.615),b);
    } else wall(a,b);
  }
  function windowAt(x: number, w: number, drop: number, seed: number) {
    const base=front?.364:.406, top=front?2.667:2.564, height=top-base, mid=(base+top)/2;
    put(x,mid,face+.033,w+.132,height+.106,.045,0x785a48,5);
    put(x,mid,face+.042,w,height,0,0x4a3730,6,0,seed);
    put(x,top-drop/2,face+.055,w-.02,drop,0,0x624434,4);
    put(x,base-.034,face+.184,w+.198,.073,.19,clay,15);
    const count=Math.ceil(w/.135);
    for(let i=0;i<=count;i++) {
      const px=x+(i/count-.5)*(w+.128);
      put(px,mid+.045,face+.157,.019,height+.133,mobile?0:.022,grille,9);
      if(!mobile) for(const y of [mid-.304,mid+.477])put(px,y,face+.182,.038,.058,.031,0x3e3930,9);
    }
    for (const y of [base-.01,mid-.304,mid+.477,top+.105])
      put(x,y,face+.174,w+.191,.027,.039,grille,9);
    for(const s of [-1,1]) for(const y of [base,mid+.477,top+.105])
      put(x+s*(w/2+.065),y,face+.153,.033,.036,.161,grille,9);
  }
  if(front) {
    windowAt(-2.52,1.214,.908,.64);
    windowAt(3.64,1.083,.179,.825);
    // Recessed walnut leaf, brushed trim and the original transparent crest.
    put(door,1.261,.019,1.23,2.447,.018,0x322720,0);
    put(door,1.282,.032,1.137,2.306,.021,0x70412a,5);
    put(door,.109,.183,1.226,.074,.178,0xb8a38b,15);
    put(door-.467,1.079,.089,.059,.239,.066,0xcfb78c,13);
    put(door-.402,1.123,.125,.166,.027,.048,0xe4cf9f,13);
    put(door+.707,1.41,.174,.081,.16,.055,grille,9);
    put(door+.708,1.427,.185,.054,.041,0,0xb9c4c6,13);
    put(door,1.839,.064,1.026,.573,.036,0xb1a793,13);
    put(door,1.839,.074,1.004,.55,.013,0x12202a,9);
    put(door,1.839,.081,.99,.99*264/512,0,0xffffff).label = {
      text:'Latech', style:'brass', logo:{project:'latech',aspect:512/264,back:0x12202a},
    };
    for(const [x,y] of [[-4.023,2.61],[-.924,2.21],[1.84,2.553],[4.592,2.142]]) {
      put(x,y,.143,.242,.051,.016,clay,15);
      put(x+.081,y-.055,.143,.162,.051,.016,0xb36a4c,15);
    }
    put(4.79,1.729,.166,.43,.478,.049,0xb7af9c,13);
    for(let n=0;n<6;n++) put(4.79,1.848-n*.047,.176,.336,.014,0,0x615954,9);
    put(-half+.057,h+.48,.249,.042,1.98,.049,0x726f61,13);
    for(const u of [1.341,5.155]) {
      put(u,h-.363,.245,.242,.17,.126,0x807467,13);
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5, b=a+Math.PI/5;
        cable(u+.114*Math.cos(a),h-.476+.125*Math.sin(a),u+.114*Math.cos(b),h-.476+.125*Math.sin(b),.277,.018);
      }
    }
  } else {
    windowAt(half-5.85,1.181,.277,.674);
    windowAt(half-8.86,1.13,.37,.325);
    put(half+.059,h/2,.048,.131,h,.053,lime,1);
    // Confine the low annex treatment to the portion beyond the gable.
    put(-half/2,h-.175,.089,half,.312,.061,0xb45d42,14);
    put(-half/2,.217,.073,half,.418,.041,0x88816e,2);
    for(const s of [-1,1])put(s*.905,1.142,.092,.331,2.284,.056,0x63734a,7);
    put(half-9.78,h+.883,.088,.024,1.924,.044,0x585956,13).roof=true;
    for(let i=-3;i<=3;i++)put(half-9.78+i*.097,h+1.768,.089,.016,.205,.03,grille,9,.31).roof=true;
    put(half-9.78,h+1.768,.103,.872,.018,.034,grille,9).roof=true;
  }
  const n=front?8:16;
  for(let k=0;k<(mobile?2:3);k++) {
    const y=(s:number)=>h-.239-k*.037-(.081+.024*k)*Math.abs(Math.sin(s*Math.PI*2));
    for(let j=0;j<n;j++)
      cable(f.w*j/n-half,y(j/n),f.w*(j+1)/n-half,y((j+1)/n),face+.067+k*.013,.023);
  }
  return parts;
}
