import type { Material } from 'three';
import { type Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points, profile, smooth } from './vehicles-kit';
import { type Measures, type Finishes, carbon, half, piano, SIDES, silver } from './vehicles-body';

function mirrors(c:Coachwork,m:Measures,f:Finishes,road:boolean) {
  const {golf}=m;
  for(const d of SIDES){
    const y=golf?1.168:1.209;
    const x=golf?.692:.675;
    const z=golf?1.092:1.111;
    const origin=m.cell(golf?.908:.877,.145,d);
    const stalk:XYZ[]=[
      [origin[0],origin[1]-.017,origin[2]-d*.062],
      [x+.034,y-.073,d*.967],
      [x+.025,y-.061,d*1.024],
      [x+.006,y-.023,d*1.068],
    ];
    c.line(f.trim,stalk,.042,road?4:8,false,piano);
    c.patch(f.trim,5,4,(u,v)=>m.cell(.774+.242*(1-v)*u,.027+v*.49,d,.009),d<0,carbon);
    // Swept shell, dark skirt and the strip repeater are three slices of the
    // same ellipsoid. Its open back is filled by a recessed silver mirror.
    const cap=(u:number,v:number,raise=0):XYZ=>{
      const a=PI*(u-.5);
      const b=PI*(v-.5);
      const width=(golf?.181:.153)*cosine(b);
      const across=sine(a);
      const distance=cosine(a)*cosine(b);
      return [
        x-.085+(golf?.239:.199)*distance+.022*across+raise*cosine(a),
        y+(golf?.096:.087)*sine(b)+.01*across,
        d*(z+width*across+raise*sine(a)),
      ];
    };
    const n=road?7:15;
    c.patch(f.gloss,n,road?2:4,(u,v)=>cap(u,.423*v),d>0);
    c.patch(f.shell,n,road?3:6,(u,v)=>cap(u,.423+.577*v),d>0);
    if(!road){
      c.patch(f.bright,n,1,(u,v)=>cap(.15+.841*u,.381+v*.041,.001),d>0,'#444a4d');
      c.patch(golf&&d===1?f.signal:f.bright,n,1,(u,v)=>cap(.191+.793*u,.427+v*.033,.002),d>0,silver);
      const back=(u:number,v:number,inset=0):XYZ=>{
        const a=PI*(v-.5),t=(2*u-1)*cosine(a);
        return [x-.085+.022*t-inset,y+(golf?.096:.087)*sine(a)+.01*t,d*(z+(golf?.181:.153)*t)];
      };
      c.patch(f.trim,8,7,(u,v)=>back(u,v),d<0,carbon);
      c.patch(f.bright,7,5,(u,v)=>back(.043+.915*u,.139+.703*v,.007),d<0,'#a5bfcd');
      c.line(f.trim,points(22,t=>back(.5+.5*Math.sign(cosine(t*TAU)),.5+Math.asin(sine(t*TAU))/PI,.002)).slice(0,-1),.005,22,true,carbon);
    }
  }
}

function handles(c:Coachwork,m:Measures,f:Finishes,road:boolean) {
  const {side,golf}=m;
  for(const d of SIDES)for(const x of (golf?[-1.212,-.25]:[-1.23,-.27])){
    const y=(golf?.977:.991)-.032*x;
    // The shallow finger recess is dark at the lip and grades to the
    // body colour beneath the painted handle.
    const cup=(u:number,v:number,offset:number)=>side(x+.088*cosine(TAU*u)*v,y+.046*sine(TAU*u)*v,d,offset);
    c.patch(f.trim,road?9:22,2,(u,v)=>cup(u,v,.006),d>0,golf?'#76797f':carbon);
    if(!road)c.patch(f.trim,22,2,(u,v)=>cup(u,.903*v,.01),d>0,golf?'#adb0b7':'#292e36');
    const cap=(u:number,v:number,offset=0)=>{
      const a=PI*(v-.5);
      const dx=(u-.5)*.212*(.816+.184*cosine(a));
      const out=.01+.023*cosine(a)+.014*sine(PI*u);
      return side(x+dx,y+.022*sine(a)-.038*dx,d,out+offset);
    };
    c.patch(f.shell,road?4:9,road?3:7,(u,v)=>cap(u,v),d<0);
    if(road)continue;
    for(const edge of [0,1]){
      c.patch(f.trim,1,7,(u,v)=>cap(edge,v,-.033*(1-u)),d<0,golf?'#cecfcf':carbon);
      c.line(f.trim,points(10,u=>cap(u,edge)),.0026,10,false,golf?'#797c7e':piano);
    }
    c.patch(f.trim,1,7,(u,v)=>cap(.196+.014*u,v,.002),d<0,golf?'#515254':'#747881');
    c.patch(f.bright,10,1,(u,v)=>cap(.065+u*.881,.301+v*.12,.002),d<0,golf?'#adbac4':'#585d61');
  }
}

function panels(c:Coachwork,m:Measures,f:Finishes,road:boolean) {
  const {golf,side,cell,belt,floor,top,face}=m;
  const seam=golf?'#595d62':'#06080b';
  const edge=golf?'#c2c7d0':'#707983';
  const gap=(path:XYZ[],width=.004,hex=seam,material:Material=f.trim)=>c.line(material,path,width,Math.max(3,path.length),false,hex);
  for(const d of SIDES) {
    // All three shut lines follow the same stamped coordinates as the doors.
    for(const channel of [0,1,2]) {
      const door=channel===0
        ?profile([[0,-.967],[.299,-1.036],[.48,-1.146],[.694,-1.338],[1,-1.533]])
        :channel===1
        ?profile([[0,-.371],[.321,-.387],[.774,-.432],[1,-.442]])
        :profile([[0,.841],[.366,.89],[.814,.868],[1,.826]]);
      const path=points(road?11:27,v=>{
        const x=door(v);
        return side(x,mix(floor+.079,belt(x),v),d,.008);
      });
      gap(path,road?.005:.0039);
      if(!road){
        const offset=path.map(([x,y,z]):XYZ=>[x+.006,y,z-d*.001]);
        gap(offset,.002,edge);
        const vx=channel===0?-1.549:channel===1?-.441:.959;
        if(channel!==0)gap(points(11,v=>cell(vx,v*(channel===1?.905:.166),d,.011)),.005);
      }
    }
    // Skirt break across the bottom and sill trimming between the axles.
    gap(points(road?11:24,t=>side(mix(-.961,.844,t),floor+.078,d,.012)),.0045);
    c.patch(f.bright,road?8:24,1,(u,v)=>side(mix(-m.axle+m.arch,m.axle-m.arch,u),floor+.019+.021*v,d,.012),d<0,golf?'#dadee1':'#5f6366');
    if(road)continue;
    gap(points(24,t=>cell(mix(golf?-1.936:-1.829,golf?.331:.303,t),.97,d,.003)),.004,edge);
    const line=points(30,t=>{
      const x=mix(golf?1.272:1.194,golf?2.367:2.438,t);
      return top(x,d*(golf?.979-.011*smooth(t):.967-.073*smooth(t)),.003);
    });
    gap(line,golf?.003:.0035);
    gap(points(11,u=>side(mix(golf?1.797:1.814,golf?2.283:2.258,u),golf?.721+.035*u:.807+.026*u,d,.005)),.0025);
    if(golf) {
      // The bumper turns sharply below the lamp. The lower fillet carries a narrow reflection.
      c.patch(f.shell,12,4,(u,v)=>side(mix(1.956,2.44,u),.509+.03*v+.014*u,d,.002+.003*sine(PI*v)*sine(PI*u)),d<0);
    }
    gap(points(24,t=>m.face(-1,d*(.595+.098*t),.591+.483*t,.005)),.004);
    gap(points(14,t=>cell(mix(-half,golf?-1.951:-1.833,t),.832,d,.007)),.004);
    if(!golf){
      // Low-profile black roof rails with silver feet.
      const rail=(t:number)=>{
        const x=mix(-1.841,.268,t);
        const height=.048*(smooth(t/.16)*smooth((1-t)/.16));
        return top(x,d*.893,.012+height);
      };
      c.line(f.trim,points(26,rail),.024,28,false,'#26282c');
      for(const t of [.042,.94])c.line(f.bright,points(5,u=>rail(t-.03+.06*u)),.027,6,false,'#555b62');
    }
    // The fuel flap sits on the passenger side only.
    if(d===1){
      const offset=.006;
      const x=golf?-1.732:-1.572,y=golf?.94:.989;
      const loop=points(28,t=>side(x+.087*cosine(TAU*t),y+.086*sine(TAU*t),d,offset));
      c.line(f.trim,loop.slice(0,-1),.003,28,true,seam);
    }
  }
  if(road)return;
  gap(points(34,t=>top(golf?2.439:2.418,(2*t-1)*(golf?.61:.871),.003)),.0033);
  gap(points(30,t=>face(-1,(t-.5)*1.194,.588+.018*(t*2-1)**2,.007)),.004);
}

function glassware(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  const {golf,top}=m;
  const crest=golf?-1.958:-1.824;
  // Raised trailing edge casts a shadow over the rear glass.
  const spoiler=(u:number,v:number,h=0):XYZ=>{
    const inner=top(crest+.12,(u-.5)*1.98,.004);
    return [inner[0]-v*.24,inner[1]+h+.039*sine(PI*v)-.032*v,inner[2]*(1+.02*v)];
  };
  c.patch(f.shell,16,6,(u,v)=>spoiler(u,v),true);
  c.patch(f.gloss,16,3,(u,v)=>spoiler(u,v,-.034),false);
  c.patch(f.shell,16,1,(u,v)=>spoiler(u,1,-v*.034),true);
  for(const edge of [0,1])c.patch(f.shell,6,1,(u,v)=>spoiler(edge,u,-v*.034),edge>0);
  c.patch(f.stop,8,1,(u,v)=>spoiler(.326+.348*u,1.01,-.007-v*.021),true);
  if(road)return;
  for(const d of SIDES){
    const end=golf?1.261:1.19;
    const x1=end-.024;
    const arm=points(11,t=>top(x1-.083*t,.436*d+mix(-.203,.258,t),.019));
    const blade=points(13,t=>top(x1-.036-.065*t,.413*d+mix(-.289,.401,t),.013));
    c.line(f.trim,arm,.009,11,false,carbon);
    c.line(f.trim,blade,.011,14,false,piano);
  }
  const rearEnd=golf?-2.242:-2.238;
  c.line(f.trim,points(15,u=>top(rearEnd+.024+.038*u,.653*u,.016)),.012,16,false,piano);
  c.line(f.trim,points(8,u=>top(rearEnd+.053+.023*u,.31+.394*u,.027)),.009,8,false,carbon);
  // Fine copper demister wires are on the inside of the hatch.
  for(let i=0;i<7;i++){
    const x=mix(rearEnd+.061,crest-.065,i/6);
    c.patch(f.dark,14,1,(u,v)=>top(x+v*.0013,(u-.5)*1.763,-.003),false,'#674c35');
  }
}

export function fittings(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  mirrors(c,m,f,road);
  handles(c,m,f,road);
  panels(c,m,f,road);
  glassware(c,m,f,road);
}
