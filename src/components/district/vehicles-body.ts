import { DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Material } from 'three';
import { showroomReflections } from './vehicles-reflections';
import { type Coachwork, type Shop, type XYZ, blend, clamp, cosine, mix, PI, points, profile, sine, smooth } from './vehicles-kit';

export function finishes(c:Coachwork,shop:Shop,road:boolean) {
  const golf=shop==='agora';
  const lamp=(name:string,color:string,emissive:string,power:number)=>{
    return c.studio.material('vehicle/'+name,()=>new MeshStandardMaterial({
      color,emissive,emissiveIntensity:power,side:DoubleSide,
    })) as MeshStandardMaterial;
  };
  const driving=lamp('drl','#e4f9ff','#d1eefe',1.55);
  const led=golf||road?driving:lamp('show-beam','#ceebf5','#c1efff',.311);
  const running=lamp('running','#bd1021','#ff1111',.71);
  const metallic=(name:Parameters<typeof showroomReflections>[2],color:string,metalness:number,roughness:number,coat:number,opacity=1)=>{
    return c.studio.material('vehicle/'+name,()=>{
      const mat=new MeshPhysicalMaterial({
        color, metalness, roughness, clearcoat:coat, clearcoatRoughness:name==='pearl'?.273:.157,
        vertexColors:true,side:DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1,
      });
      showroomReflections(c.studio,mat,name);
      return mat;
    });
  };
  return {
    shell: metallic(golf?'pearl':'obsidian',golf?'#d8dcdf':'#13171a',golf?.071:.424,golf?.448:.286,golf?.534:.915),
    glass: metallic(road?'smoke':'glass',road?'#0c1822':'#2b4240',.172,.108,.39,road?1:.361),
    trim: c.paint('trim','#ffffff',.12,.47),
    bright: c.paint('bright','#ffffff',.67,.24),
    dark: c.paint('liner','#ffffff',0,.86),
    gloss: metallic('piano','#10151d',.25,.25,.71),
    lamp:driving,led,
    signal:c.studio.material('vehicle/indicator/'+shop,()=>new MeshBasicMaterial({color:'#4e3d2c',side:DoubleSide,toneMapped:false})) as MeshBasicMaterial,
    reverse:c.studio.material('vehicle/reverse/'+shop,()=>new MeshBasicMaterial({color:'#767b81',side:DoubleSide,toneMapped:false})) as MeshBasicMaterial,
    red:running,
    stop:golf&&!road?lamp('school-stop','#920c0e','#ff160e',.177):running,
  };
}
export type Finishes=ReturnType<typeof finishes>;
export const SIDES=[-1,1] as const;
export const ends=[-1,1] as const;
export const carbon='#151b21',piano='#0e1014',nickel='#aeb8bf',silver='#d4dae0';
export const half=2.44;

export function dimensions(shop:Shop){
  const golf=shop==='agora';
  const axle=golf?1.493:1.451;
  const radius=golf?.385:.394;
  const arch=radius+(golf?.049:.058);
  const floor=golf?.201:.184;
  const width=profile(golf?[
    [-2.44,.858],[-2.00,.978],[-1.48,.991],[-.82,.975],[0,.969],[.88,.983],[1.51,.997],[2.12,.966],[2.293,.931],[2.44,.851],
  ]:[
    [-2.44,.848],[-2.07,.971],[-1.49,1.002],[-.61,.985],[.12,.974],[.73,.986],[1.52,1.003],[2.1,.967],[2.44,.859],
  ]);
  const belt=profile(golf?
    [[-2.44,1.057],[-2,1.115],[-1.51,1.132],[-.23,1.093],[.94,1.053],[1.54,1.031],[2.04,.978],[2.44,.872]]
    :[[-2.44,1.055],[-1.93,1.146],[-1.48,1.165],[-.68,1.123],[.65,1.066],[1.47,1.084],[2.12,1.064],[2.285,1.008],[2.44,.906]]);
  const height=profile(golf?[
    [-2.44,1.13],[-2.326,1.173],[-2.216,1.307],[-2.024,1.561],[-1.948,1.63],[-1.79,1.66],[-1.36,1.688],[-.52,1.716],[-.02,1.708],[.269,1.685],[.424,1.632],[1.251,1.161],[1.352,1.146],[1.79,1.096],[2.148,1.017],[2.44,.886],
  ]:[
    [-2.44,1.117],[-2.318,1.204],[-1.814,1.643],[-1.572,1.704],[-.956,1.749],[-.615,1.765],[-.175,1.741],[.212,1.669],[.35,1.606],[1.21,1.198],[1.368,1.179],[1.785,1.147],[2.144,1.051],[2.288,.986],[2.44,.918],
  ]);
  const topWidth=profile(golf?
    [[-2.44,.793],[-2.28,.8],[-1.93,.714],[-1.21,.693],[-.4,.69],[.341,.683],[1.26,.846],[1.82,.814],[2.44,.716]]
    :[[-2.44,.762],[-2.15,.815],[-1.62,.692],[-1,.677],[-.18,.666],[.32,.642],[1.22,.789],[1.87,.76],[2.44,.621]]);
  const edgeShift=profile(golf?
    [[-2.44,0],[-2.25,.047],[-1.86,.057],[-1.48,.021],[-.9,.005],[.273,-.071],[.792,-.147],[1.25,-.162],[1.65,-.028],[2.44,0]]
    :[[-2.44,0],[-2.25,.109],[-1.73,.093],[-1.26,.016],[-.7,0],[.26,-.09],[.673,-.116],[1.218,-.148],[1.59,-.068],[2.44,0]]);
  const rocker=profile(golf?[[.18,-.087],[.23,-.028],[.265,-.022],[.298,-.03],[.39,-.023],[.61,-.009],[.762,.001],[.858,.004],[.885,.002],[.942,-.004],[1.024,-.016],[1.14,-.059]] :
    [[.2,-.089],[.288,-.024],[.336,-.009],[.36,-.022],[.424,-.032],[.62,-.017],[.76,-.003],[.882,.006],[.929,-.001],[.952,-.014],[1.036,-.018],[1.16,-.058]]);
  const curve=profile(golf?[[.18,-.107],[.228,-.013],[.254,-.009],[.298,-.027],[.353,-.031],[.529,-.005],[.62,.006],[.707,.001],[.774,-.021],[.896,-.041],[1.116,-.094]]:
    [[.18,-.054],[.246,-.011],[.329,-.034],[.466,-.004],[.549,.017],[.644,.006],[.777,-.023],[.906,-.129],[1.106,-.259]]);
  // The wheel arches, upper beltline and bonnet share one parametrisation.
  const taper=(x:number,z:number,y:number)=>{
    const front=x>0;
    const k=Math.pow(Math.abs(z),front?(golf?4.084:3.72):3.22);
    const u=clamp((Math.abs(x)-2.09)/.35);
    const round=(golf?.349:.283)*u*u*(1-u);
    return x+Math.sign(x)*round+Math.sign(x)*smooth((Math.abs(x)-1.79)/.65)*(
      (front?curve(y):-.04*(1-smooth((y-.18)/.21))-.044*smooth((y-.65)/.57))-
      (front?(golf?.217:.222):.216)*k
    );
  };
  const lower=(x:number)=>{
    const d=Math.abs(Math.abs(x)-axle);
    return d>=arch?floor:radius+Math.sqrt(arch*arch-d*d);
  };
  const side=(x:number,y:number,d:number,offset=0):XYZ=>{
    const distance=Math.hypot(Math.abs(x)-axle,Math.max(0,y-radius))-arch;
    const lip=smooth(1-Math.max(0,distance-.026)/(golf?.161:.189));
    const crown=lip*(golf?.032:.03)+.004*Math.exp(-Math.max(0,distance)*9);
    const crease=rocker(y+(golf?.042:.036)*x*smooth((y-.4)/.39));
    const creaseWeight=smooth((belt(x)-y)/.084);
    const bump=golf&&x>1.82?(.023*smooth((x-1.82)/.32)*(smooth((y-.203)/.047)-.8*smooth((y-.482)/.092))):0;
    const z=width(x)+crease*creaseWeight+crown-.041*(1-creaseWeight)+bump;
    return [taper(x,z,y),y,d*(z+offset)];
  };
  const face=(end:number,z:number,y:number,offset=0):XYZ=>[taper(end*half,z,y)+offset*end,y,z];
  const top=(x:number,v:number,raise=0):XYZ=>{
    const z=topWidth(x)*v;
    const cabin=smooth((x+2.42)/.51)*(1-smooth((x-1.17)/.46));
    const crease=Math.exp(-Math.pow((Math.abs(v)-(golf?.71:.531))*(golf?8.16:8.71),2))*(golf?.021:.016)*smooth((x-1.26)/.42)*smooth((2.44-x)/.269);
    const y=height(x)-v*v*mix(.018,.064,cabin)+crease+raise;
    return [taper(x,z,y)+edgeShift(x)*v*v,y,z];
  };
  const bottomOfCell=(x:number,d:number)=>{
    const shifted=x+edgeShift(x);
    return side(shifted,belt(shifted),d);
  };
  const cell=(x:number,v:number,d:number,out=0):XYZ=>{
    const a=bottomOfCell(x,d),b=top(x,d);
    const p=blend(a,b,v);
    p[2]+=d*(out+sine(PI*v)*.027*smooth((b[1]-a[1])/.25));
    p[1]+=sine(PI*v)*.012*(1-smooth((b[1]-a[1])/.18));
    return p;
  };
  return {golf,axle,radius,arch,floor,width,belt,height,topWidth,side,top,face,lower,cell};
}
export type Measures=ReturnType<typeof dimensions>;

export function body(c:Coachwork, m:Measures, f:Finishes, road:boolean) {
  const {golf,axle,radius,arch,floor,belt,cell,top,side,face,lower}=m;
  const detail=road?1:2;
  for(const d of SIDES) {
    // Split the panel at the arch feet, preserving real negative space.
    const ranges=[-half,-axle-arch,-axle+arch,axle-arch,axle+arch,half];
    // Sample a shared normal field directly in panel coordinates. Taking
    // derivatives in each mesh's UV space leaves hairline vertical highlights
    // where a circular arch and a rectangular door meet.
    const panel=(cols:number,rows:number,uv:(u:number,v:number)=>[number,number])=>{
      const normal=(u:number,v:number):XYZ=>{
        const [x,y]=uv(u,v);
        const [ax,,az]=side(x-.002,y,d);
        const [bx,,bz]=side(x+.002,y,d);
        const [cx,,cz]=side(x,y-.002,d);
        const [dx,,dz]=side(x,y+.002,d);
        const nx=-.004*(bz-az),ny=(bz-az)*(dx-cx)-(bx-ax)*(dz-cz),nz=.004*(bx-ax);
        const scale=d/Math.max(1e-10,Math.hypot(nx,ny,nz));
        return [nx*scale,ny*scale,nz*scale];
      };
      c.patch(f.shell,cols,rows,(u,v)=>side(...uv(u,v),d),d<0,'#ffffff',road?undefined:normal);
    };
    for(let i=0;i<5;i++){
      const left=ranges[i],right=ranges[i+1];
      const overWheel=i===1||i===3;
      const cols=(i===2?12:overWheel?14:8)*detail;
      if(!overWheel)panel(cols,3*detail,(u,v)=>[mix(left,right,u),mix(floor,radius,v)]);
      const shoulder=radius+arch+.024;
      const station=(u:number)=>mix(left,right,overWheel?.5-.5*cosine(PI*u):u);
      panel(cols,4*detail,(u,v)=>{
        const x=station(u);
        return [x,mix(overWheel?Math.max(radius,lower(x)):radius,shoulder,v)];
      });
      // Keep highlight bands on an even grid. Extending wheel-shaped rows
      // into the upper door would make reflections ripple across the steel.
      panel(cols,7*detail,(u,v)=>{
        const x=station(u);
        return [x,mix(shoulder,belt(x),v)];
      });
    }
    for(const end of ends) {
      const curve=(u:number,extra:number):[number,number]=>{
        const angle=PI*clamp((u-.105)/.79);
        const r=arch+extra;
        return [end*axle-r*cosine(angle),radius+r*sine(angle)+(floor-radius)*Math.max(0,(Math.abs(u-.5)-.395)/.105)];
      };
      c.patch(f.dark,18*detail,1,(u,v)=>{
        const [x,y]=curve(u,0);
        const p=side(x,y,d);
        p[2]=mix(p[2],d*.476,v);
        return p;
      },d<0,piano);
      c.patch(f.dark,18*detail,1,(u,v)=>{
        const [x,y]=curve(u,0);
        return [x,mix(floor,y,v),d*.476];
      },d<0,piano);
      c.patch(f.trim,24*detail,3,(u,v)=>{
        const [x,y]=curve(u,v*(golf?.054:.061));
        return side(x,y,d,.002+.011*sine(PI*Math.pow(v,.65)));
      },d<0,golf?'#c5c6c6':'#242930');
    }
    c.patch(f.trim,21,3,(u,v)=>side(mix(-axle+arch,axle-arch,u),floor+.013+v*(golf?.046:.107),d,.008),d<0,golf?'#eeeeef':'#21282c');
    // Quarter glass is bounded by the shaped A and C pillars.
    const x0=golf?-1.668:-1.797,x1=golf?1.104:1.082;
    const round=(n:number)=>1-Math.pow(1-clamp(n),3.7);
    const glassLow=(x:number)=>.05+.096*(1-round((x-x0)/.165))+.074*smooth((x-x1+.117)/.117);
    const glassHigh=(x:number)=>.905-.69*(1-round((x-x0)/.63))-.659*(1-round((x1-x)/.412));
    const glassPanel=(mat:Material,start:number,end:number,from:(x:number)=>number,to:(x:number)=>number,offset=0)=>{
      c.patch(mat,Math.max(3,Math.ceil((end-start)*11*detail)),to===glassLow||from===glassHigh?1:3*detail,(u,v)=>{
        const x=mix(start,end,u);
        return cell(x,mix(from(x),to(x),v),d,offset);
      },d<0);
    };
    const zero=()=>0,one=()=>1;
    glassPanel(f.shell,-half,x0,zero,one);
    glassPanel(f.shell,x1,half,zero,one);
    glassPanel(f.shell,x0,x1,zero,glassLow);
    glassPanel(f.shell,x0,x1,glassHigh,one);
    glassPanel(f.glass,x0,x1,glassLow,glassHigh);
    // Bridge the independently tessellated roof and side. Behind the
    // perimeter the stamped panel returns inward, as on a folded seam.
    for(const edge of [0,1]) {
      c.patch(f.shell,54*detail,1,(u,v)=>{
        const x=mix(-half,half,u);
        const p=cell(x,edge,d,-.009*v);
        p[1]+=(edge?.005:-.006)*v;
        return p;
      },d<0);
    }
    for(const [a,b] of [[-1.337,-1.306],[-.521,-.393],[.765,.801]]) {
      glassPanel(f.gloss,a,b,glassLow,glassHigh,.006);
    }
    const edge=(x:number,v:number)=>cell(x,mix(glassLow(x),glassHigh(x),v),d,.008);
    const outline=[...points(42,u=>edge(mix(x0,x1,u),0)),...points(42,u=>edge(mix(x1,x0,u),1))];
    c.line(f.trim,outline,.013,116,true,piano);
    c.line(f.bright,outline.slice(0,43),.007,44,false,nickel);
  }
  const screenStart=golf?1.268:1.201,screenEnd=golf?.342:.345;
  const tailStart=golf?-2.269:-2.257,tailEnd=golf?-1.981:-1.837;
  const stops=[-half,tailStart,tailEnd,screenEnd,screenStart,half];
  for(let i=0;i<5;i++){
    const a=stops[i],b=stops[i+1],isWindow=i===1||i===3;
    c.patch(isWindow?f.glass:f.shell,Math.ceil((b-a)*10)*detail,11*detail,(u,v)=>top(mix(a,b,u),v*2-1),true);
    if(isWindow){
      for(const d of SIDES){
        c.patch(f.shell,8*detail,2,(u,v)=>top(mix(a,b,u),d*(.932+v*.068),.003),d>0);
        c.line(f.trim,points(18,u=>top(mix(a,b,u),d*.933,.004)),.01,18,false,piano);
      }
      for(const x of [a,b])c.line(f.trim,points(20,u=>top(x,(u-.5)*1.87,.003)),.014,20,false,piano);
    }
  }
  for(const end of ends){
    const x=end*half;
    c.patch(f.shell,17*detail,14*detail,(u,v)=>{
      const offset=2*u-1;
      const shoulder=radius+arch+.024;
      const y=v<3/14?mix(floor,radius,v*14/3)
        :v<.5?mix(radius,shoulder,(v*14-3)/4)
          :mix(shoulder,belt(x),v*2-1);
      const z=side(x,y,1)[2]*offset;
      return face(end,z,y);
    },end>0);
    c.patch(f.shell,17*detail,3*detail,(u,v)=>{
      const offset=2*u-1;
      const z=side(x,belt(x),1)[2]*offset;
      const cap=blend(face(end,z,belt(x)),top(x,offset),v);
      const rim=cell(x,v,1);
      const linear=blend(side(x,belt(x),1),top(x,1),v);
      cap[1]+=rim[1]-linear[1];
      cap[2]+=(rim[2]-linear[2])*offset;
      return cap;
    },end>0);
  }
  c.patch(f.dark,8,2,(u,v)=>[mix(-2.15,2.148,u),floor+.01,mix(-.453,.453,v)],false,piano);
  c.patch(f.dark,10,2,(u,v)=>[mix(-2.08,2.086,u),.61,mix(-.46,.46,v)],true,carbon);
  // Dashboard and rear shelf close off the wheel wells from the windscreen.
  for(const end of ends){
    c.patch(f.dark,8,4,(u,v)=>[end*mix(end>0?.56:1.38,2.036,u),.913,mix(-.823,.823,v)],end>0,carbon);
  }
}
