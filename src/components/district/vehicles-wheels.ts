import { CylinderGeometry, DoubleSide, Group, MeshStandardMaterial, TorusGeometry } from 'three';
import { Coachwork, type Shop, mix, PI, TAU, cosine, sine } from './vehicles-kit';
import { carbon, ends, nickel, piano, SIDES, silver, type Measures, type Finishes } from './vehicles-body';

// The tread and lettering share one UV strip around the circumference.
// Shallow grooves come from a bump map, not thousands of moving triangles.
function rubber(c:Coachwork,golf:boolean){
  return c.studio.material('vehicle/tyre/'+golf,()=>{
    const map=c.studio.texture('veh/tread/'+golf,1024,256,ctx=>{
      ctx.scale(.5,.5);
      ctx.fillStyle='#1b1b1e';ctx.fillRect(0,0,2048,512);
      ctx.fillStyle='#070809';
      for(const row of [18,37,42,119,124,151,363,468])ctx.fillRect(0,row,2048,3);
      ctx.fillStyle='#30333a';
      for(const row of [15,34,40,115,121,147,360,464])ctx.fillRect(0,row,2048,2);
      ctx.font='600 25px Arial';ctx.textAlign='center';
      for(let i=0;i<4;i++){
        const x=i*512;
        ctx.fillStyle='#333840';
        ctx.save();ctx.translate(x+256,70);ctx.scale(1,-1);
        ctx.fillText(i%2?(golf?'225 / 45 R17':'225 / 55 R18'):'RADIAL  ·  TUBELESS',0,9);ctx.restore();
        ctx.fillStyle='#383c43';
        for(let j=0;j<7;j++){
          ctx.beginPath();ctx.moveTo(x+24+j*12,56);ctx.lineTo(x+37+j*12,86);
          ctx.lineTo(x+44+j*12,86);ctx.lineTo(x+32+j*12,56);ctx.fill();
        }
      }
      for(const y of [195,234,273,313]){
        ctx.fillStyle='#070809';ctx.fillRect(0,y,2048,10);
        ctx.fillStyle='#26272b';ctx.fillRect(0,y+11,2048,3);
      }
      for(let i=-1;i<=64;i++){
        const x=i*32;
        for(const y of [133,201,245,279,316]){
          const w=(y===133||y===316)?52:24;
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+9,y+w*.35);ctx.lineTo(x+14,y+w);
          ctx.lineWidth=4;ctx.strokeStyle='#0a0c0d';ctx.stroke();
        }
      }
    });
    return new MeshStandardMaterial({map,bumpMap:map,bumpScale:.00125,roughness:.79,side:DoubleSide});
  });
}

export function wheels(c:Coachwork,world:Group,shop:Shop,m:Measures,f:Finishes,wheelAngle?:()=>number){
  const road=!!wheelAngle;
  const {golf,axle,radius:r}=m;
  const t=golf?.124:.132;
  const steel=(golf?.757:.731)*r;
  const center=(golf?.998:.993)-t;
  const hubs:{hub:Group;brake?:Group;end:number;d:number}[]=[];
  function build(w:Coachwork,d:number) {
    const slices=road?24:40;
    const steps=road?[[.68,1],[.84,1],[1,.81],[1,-.8],[.83,-1],[.68,-1]] :
      [[.711,.923],[.751,1],[.79,1.012],[.845,1.045],[.904,1.039],[.936,.992],[.966,.951],[.99,.78],[1,.62],[1,0],[1,-.5],[.98,-.84],[.914,-.952],[.676,-1]];
    const polar=(theta:number,rad:number,z:number):[number,number,number]=>[cosine(theta)*rad,sine(theta)*rad,d*z];
    const material=road?f.dark:rubber(c,golf);
    const tyre=w.batch(material);
    const count=tyre.position.length/3;
    w.patch(material,slices,steps.length-1,(u,v)=>{
      const index=Math.round(v*(steps.length-1));
      return polar(u*TAU,r*steps[index][0],t*steps[index][1]);
    },d>0,'#262930');
    if(!road){
      const fractions=[0,.03,.067,.135,.211,.25,.29,.327,.352,.51,.671,.735,.79,1];
      for(let j=0;j<steps.length;j++){
        const left=count+j*(slices+1),right=left+slices;
        for(let k=0;k<3;k++)tyre.normal[right*3+k]=tyre.normal[left*3+k];
        for(let i=0;i<=slices;i++){
          tyre.uv[(left+i)*2]=d>0?1-i/slices:i/slices;
          tyre.uv[(left+i)*2+1]=1-fractions[j];
        }
      }
    }
    const disc=(radius:number,z:number,h:number,hex:string,discrete=false)=>{
      w.mesh(discrete?f.dark:f.bright,new CylinderGeometry(radius,radius,h,radius<.09?18:slices),[0,0,d*z],[PI/2,0,0],[1,1,1],hex);
    };
    disc(steel,-.009,.122,'#070a0d',true);
    if(!road){
      disc(.761*steel,.077,.012,'#444443');
      for(const inner of [.493,.503,.601,.683,.75]){
        w.patch(f.bright,32,1,(u,v)=>polar(u*TAU,(inner+.012*v)*steel,.0838),d>0,'#28292b');
      }
      for(let i=0;i<32;i++){
        const a=i/32*TAU;
        w.patch(f.dark,1,1,(u,v)=>polar(a+u*.026,steel*(.636+.043*v),.084),d>0,piano);
      }
      w.patch(f.bright,36,1,(u,v)=>polar(u*TAU,steel*.959,mix(.047,t,v)),d>0,'#191a1c');
    }
    w.mesh(f.bright,new TorusGeometry(steel,.008,4,slices),[0,0,d*t],[0,0,0],[1,1,1],silver);
    for(let i=0;i<5;i++){
      const phase=i*TAU/5;
      for(const mirror of SIDES) {
        const spoke=(u:number,v:number,raised=0)=>{
          const rad=steel*mix(.186,1,u);
          const base=golf?.012+.26*u:.074+.217*u;
          const thickness=golf?.472-.184*u:.559-.166*u;
          const delta=mirror*(base+thickness*v)+(golf?.021*(1-u):0);
          const bevel=.005*(.78-Math.abs(2*v-1));
          return polar(phase+d*delta,rad,t+.007+.007*sine(u*PI)+bevel+raised);
        };
        if(road) {
          w.patch(f.bright,2,2,(u,v)=>spoke(u,v),d*mirror<0,'#93979b');
        }else{
          const edge=(u:number)=>golf?.112+u*.139:.728-.091*u;
          const ridge=golf?.532:.811;
          const bands=[()=>0,edge,()=>ridge,()=>1];
          for(let index=0;index<3;index++) {
            const color=index===0?'#08090b':index===1?'#d8dcdd':'#b0b4b8';
            w.patch(index===1?f.trim:f.bright,4,1,(u,v)=>spoke(u,mix(bands[index](u),bands[index+1](u),v)),d*mirror<0,color);
          }
          for(const k of [0,1])w.patch(f.bright,4,1,(u,v)=>spoke(u,k,-.032*v),k===0,'#121315');
        }
      }
    }
    disc(.233*steel,t+.008,.026,'#515761');
    disc(.156*steel,t+.024,.008,carbon,true);
    if(!road){
      for(let i=0;i<5;i++){
        const a=i*TAU/5+PI/5;
        w.mesh(f.bright,new CylinderGeometry(.009,.009,.009,6),polar(a,.048,t+.023),[PI/2,0,0],[1,1,1],'#14171a');
        w.mesh(f.bright,new CylinderGeometry(.005,.005,.009,6),polar(a,.048,t+.024),[PI/2,0,0],[1,1,1],nickel);
      }
      if(golf) {
        w.mesh(f.bright,new TorusGeometry(.032,.003,4,20),[0,0,d*(t+.03)],[0,0,0],[1,1,1],silver);
        for(const k of SIDES){
          w.line(f.bright,[[.014*k,.028,d*(t+.03)],[0,.002,d*(t+.03)]],.003,2,false,silver);
          w.line(f.bright,[[.029*k,.012,d*(t+.03)],[.016*k,-.021,d*(t+.03)],[0,-.002,d*(t+.03)]],.003,2,false,silver);
        }
      } else {
        w.patch(f.bright,16,1,(u,v)=>[.03*v*cosine(TAU*u),.015*v*sine(TAU*u),d*(t+.031)],true,'#29527e');
        w.line(f.bright,[[.015,.002,d*(t+.032)],[-.016,-.001,d*(t+.032)]],.004,2,false,silver);
      }
    }
  }
  function caliper(d:number){
    const fixed=new Coachwork(c.studio,'vehicle/'+shop+'/brake/'+d);
    const block=(u:number,v:number,z:number):[number,number,number]=>{
      const a=PI+(u-.5)*1.034;
      const rad=steel*(.484+.071*Math.pow(Math.abs(u*2-1),3)+v*.268);
      return [cosine(a)*rad,sine(a)*rad,d*z];
    };
    fixed.patch(f.bright,12,4,(u,v)=>block(u,v,.092+.011*sine(PI*v)),d>0,'#77716b');
    for(const k of [0,1]){
      fixed.patch(f.bright,12,1,(u,v)=>block(u,k,.092-v*.024),k>0,'#41403e');
      fixed.patch(f.bright,1,4,(u,v)=>block(k,v,.092+.011*sine(PI*v)-u*.028),k>0,'#393938');
    }
    for(const j of [.12,.713]){
      fixed.patch(f.bright,3,2,(u,v)=>block(j+.184*u,v,.106+.004*sine(u*PI)),d>0,'#a8a39c');
    }
    for(let i=0;i<4;i++)fixed.patch(f.bright,1,1,(u,v)=>block(.369+i*.056+.025*u,.197+.59*v,.104),d>0,'#282723');
    const brake=new Group();
    brake.name='Pinza de freno';
    fixed.finish(brake);
    return brake;
  }
  for(const d of SIDES) {
    const w=new Coachwork(c.studio,'vehicle/'+shop+'/tyre/'+d+(road?'/lite':''));
    build(w,d);
    const original=new Group();w.finish(original);
    const bracket=road?undefined:caliper(d);
    for(const end of ends){
      const hub=original.clone();
      hub.position.set(end*axle,r,d*center);world.add(hub);
      const brake=bracket?.clone();
      if(brake){
        // The rotor is part of the hub while its caliper steers but never spins.
        if(end<0)brake.scale.setScalar(.921);
        hub.add(brake);
      }
      hubs.push({hub,brake,end,d});
      if(wheelAngle)c.studio.turns.push(()=>{hub.rotation.z=wheelAngle();});
    }
  }
  return {hubs,center};
}
