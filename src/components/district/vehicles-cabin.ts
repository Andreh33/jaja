import { CylinderGeometry, DoubleSide, Group, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Coachwork, type XYZ, mix, PI, TAU, cosine, sine, points } from './vehicles-kit';
import { type Measures, type Finishes, carbon, nickel, piano, SIDES, silver } from './vehicles-body';

function stool(c:Coachwork,f:Finishes,golf:boolean,rear:boolean,d:number){
  const z=(rear?.442:.469)*d;
  const x=rear?-1.078:-.137;
  const y=(golf?.908:.986)+(rear?.046:0);
  const tilt=rear?.197:.213;
  const leather='#2d3138',fabric=golf?'#464c55':'#454248';
  const thread=golf?'#b8b6b5':'#a83932';
  const width=rear?.312:.292;
  const rise=rear?.494:.623;
  const point=(u:number,v:number,raise=0):XYZ=>{
    const col=2*u-1;
    const rib=.058*Math.pow(Math.abs(col),3);
    const padding=.015*sine(PI*v);
    return [x+.088-.5*tilt*(2*v-1)+rib+padding+raise,y+(v-.5)*rise,z+col*width*(1-.18*v)];
  };
  c.mesh(f.dark,new RoundedBoxGeometry(.194,rise,.51,2,.079),[x,y,z],[0,0,tilt],[1,1,1],leather);
  c.patch(f.dark,8,7,(u,v)=>point(u,v),false,leather);
  c.patch(f.dark,6,6,(u,v)=>point(.184+u*.631,.051+v*.834,.004),false,fabric);
  for(const k of SIDES){
    c.mesh(f.dark,new RoundedBoxGeometry(.211,rise*.873,.097,1,.047),[x+.015,y-.009,z+k*width*.844],[0,0,tilt],[1,1,1],leather);
    if(!rear)c.line(f.trim,points(6,u=>point(.501+k*.346,.103+u*.793,.012)),.0025,7,false,thread);
  }
  for(const v of [.201,.348,.51,.685,.82]){
    c.patch(f.trim,5,1,(u,t)=>point(.184+.631*u,v+.006*t,.005),false,carbon);
  }
  if(!rear)c.mesh(f.dark,new RoundedBoxGeometry(.584,.168,.573,1,.074),[x+.21,y-.297,z],[0,0,.079],[1,1,1],leather);
  const headY=rear?y+.351:y+.465;
  const headX=x-(rear?.069:.129);
  for(const k of SIDES)c.mesh(f.bright,new CylinderGeometry(.011,.011,.147,8),[headX,headY-.145,z+k*.081],[0,0,tilt],[1,1,1],nickel);
  c.mesh(f.trim,new RoundedBoxGeometry(.173,rear?.192:.23,.304,2,.068),[headX,headY,z],[0,0,-.039],[1,1,1],leather);
  if(!rear){
    const seam=points(22,t=>{
      const a=TAU*t;
      const sq=(a:number)=>Math.sign(a)*Math.abs(a)**.534;
      return [headX+.067,headY+.095*sq(sine(a)),z+.131*sq(cosine(a))];
    });
    c.line(f.dark,seam.slice(0,-1),.0025,22,true,'#141921');
  }
}

function screen(c:Coachwork,golf:boolean) {
  return c.studio.material('vehicle/console/'+golf,()=>{
    const map=c.studio.texture('veh/console/'+golf,256,144,ctx=>{
      ctx.fillStyle='#06102b';ctx.fillRect(0,0,256,144);
      if(golf){
        for(let i=0;i<6;i++) {
          ctx.fillStyle=['#0994cb','#2f99a1','#e9922f','#e94632','#1c9587','#2769b5'][i];
          ctx.fillRect(19+(i%3)*78,13+Math.floor(i/3)*63,64,49);
          ctx.fillStyle='#f0f3f5';ctx.fillRect(31+(i%3)*78,51+Math.floor(i/3)*63,37,2);
        }
      } else {
        const bloom=ctx.createRadialGradient(122,76,5,122,76,116);
        bloom.addColorStop(0,'#5087dc');bloom.addColorStop(1,'#111a47');
        ctx.fillStyle=bloom;ctx.fillRect(0,0,256,144);
        ctx.strokeStyle='#fffded';ctx.lineWidth=3;
        ctx.beginPath();ctx.ellipse(128,74,63,29,0,0,TAU);ctx.stroke();
        ctx.fillStyle='#fffded';ctx.font='italic 600 39px Georgia';ctx.textAlign='center';ctx.fillText('Ford',128,85);
      }
    });
    return new MeshStandardMaterial({map,emissive:'#ffffff',emissiveMap:map,emissiveIntensity:1.04,side:DoubleSide});
  });
}

function dashboard(c:Coachwork,m:Measures,f:Finishes){
  const {golf}=m;
  const y=golf?.952:1.007;
  const top=(z:number)=>y+.046-.041*z*z+.077*Math.exp(-Math.pow((z+.464)*4.91,2));
  const dash=(u:number,v:number,r=0):XYZ=>{
    const z=(u-.5)*1.749;
    return [.475+.06*v+.037*z*z-r,y-.212+v*(top(z)-y+.212),z];
  };
  c.patch(f.trim,22,4,(u,v)=>dash(u,v),true,'#20242c');
  c.patch(f.dark,22,4,(u,v)=>{
    const start=dash(u,1);
    return [mix(start[0],1.254,v),start[1]-.028*v,start[2]];
  },false,'#30353d');
  c.patch(f.bright,22,1,(u,v)=>dash(u,.582+.042*v,.005),true,'#a4a8a9');
  for(const k of SIDES){
    for(let i=0;i<4;i++)c.patch(f.trim,5,1,(u,v)=>dash(.5+k*.387+.08*(u-.5),.628+.067*i+.045*v,.008),true,piano);
    c.mesh(f.trim,new RoundedBoxGeometry(.081,.182,.098,1,.018),[.497,y+.003,k*.163],[0,0,0],[1,1,1],piano);
    for(let j=0;j<3;j++){
      c.line(f.bright,[[.448,y+.058*j-.056,k*.114],[.448,y+.058*j-.056,k*.213]],.005,2,false,nickel);
    }
    const a=2.21*k;
    c.mesh(f.bright,new CylinderGeometry(.024,.024,.022,12),[.442,y-.106,k*.119],[0,0,PI/2],[1,1,1],silver);
    c.mesh(f.trim,new CylinderGeometry(.017,.017,.024,12),[.439,y-.106,k*.119],[0,0,PI/2],[1,1,1],piano);
    c.line(f.lamp,[[.421,y-.106+.017*sine(a),k*.119+.017*cosine(a)],[.421,y-.106+.011*sine(a),k*.119+.011*cosine(a)]],.0025,1);
  }
  for(const d of SIDES){
    const cx=.519,cy=y-.006,z=-.472+d*.081;
    c.mesh(f.trim,new CylinderGeometry(.075,.075,.025,20),[cx,cy,z],[0,0,PI/2],[1,1,1],'#132953');
    c.mesh(f.bright,new TorusGeometry(.075,.005,4,24),[cx-.018,cy,z],[0,PI/2,0],[1,1,1],nickel);
    for(let i=0;i<12;i++){
      const a=i/12*TAU;
      c.patch(f.lamp,1,1,(u,v)=>[cx-.022,cy+(.054+v*.011)*sine(a+.065*u),z+(.054+v*.011)*cosine(a+.065*u)]);
    }
    c.line(f.red,[[cx-.021,cy,z],[cx-.021,cy+.031,z+d*.041]],.003,2);
  }
  const screenY=golf?y-.047:y+.091,sx=golf?.414:.471;
  c.mesh(f.trim,new RoundedBoxGeometry(.047,.151,.277,1,.017),[sx,screenY,0],[0,0,.122],[1,1,1],piano);
  c.patch(screen(c,golf),2,2,(u,v)=>[sx-.03-(v-.5)*.021,screenY+(v-.5)*.13,(u-.5)*.245]);
  c.mesh(f.trim,new RoundedBoxGeometry(.754,.205,.28,1,.055),[.07,.57,0],[0,0,.069],[1,1,1],'#292e35');
  c.mesh(f.bright,new RoundedBoxGeometry(.236,.035,.191,1,.023),[.203,.684,0],[0,0,.068],[1,1,1],nickel);
  c.mesh(f.trim,new CylinderGeometry(.024,.065,.132,10),[.203,.749,0],[0,0,.155],[1,1,1],piano);
  c.mesh(f.bright,new SphereGeometry(.041,10,7),[.194,.82,0],[0,0,0],[1,1.3,1],nickel);
}

function driverControls(c:Coachwork,world:Group,m:Measures,f:Finishes){
  const y=m.golf?.939:1.018;
  c.mesh(f.trim,new CylinderGeometry(.059,.068,.271,16),[.442,y-.058,-.47],[0,0,1.291],[1,1,1],carbon);
  const wheel=new Group();
  world.add(wheel);
  wheel.name='Dirección';
  wheel.position.set(.338,y,-.47);
  wheel.rotation.set(0,0,-.257,'ZXY');
  // A separate origin along the column keeps the wheel inside the cockpit while it turns.
  const path=points(48,u=>[0,Math.max(-.165,sine(TAU*u)*.181),cosine(TAU*u)*.181]);
  const w=new Coachwork(c.studio,c.prefix+'/steering');
  w.line(f.trim,path.slice(0,-1),.021,42,true,'#151921');
  w.mesh(f.trim,new RoundedBoxGeometry(.076,.124,.189,2,.039),[0,0,0],[0,0,0],[1,1,1],'#2d323d');
  for(const k of SIDES){
    w.line(f.trim,[[0,.003,k*.082],[0,.004,k*.17]],.023,3,false,carbon);
    w.line(f.bright,[[0,-.027,k*.077],[0,-.153,k*.051]],.014,4,false,nickel);
  }
  w.mesh(f.bright,new CylinderGeometry(.022,.022,.01,12),[-.039,0,0],[0,0,PI/2],[1,1,m.golf?1:1.86],silver);
  w.finish(wheel);
  return wheel;
}

export function cabin(c:Coachwork,world:Group,m:Measures,f:Finishes){
  for(const d of SIDES){
    stool(c,f,m.golf,false,d);
    stool(c,f,m.golf,true,d);
    c.mesh(f.dark,new RoundedBoxGeometry(1.562,.357,.076,1,.035),[0,.754,d*.864],[0,0,0],[1,1,1],carbon);
    c.line(f.dark,[[-.475,.661,d*.839],[-.449,1.105,d*.907],[-.438,1.432,d*.746]],.022,8,false,carbon);
  }
  c.mesh(f.dark,new RoundedBoxGeometry(.249,.395,1.523,1,.094),[-1.137,.836,0],[0,0,.202],[1,1,1],carbon);
  c.mesh(f.trim,new RoundedBoxGeometry(.15,.168,.258,1,.048),[-1.147,1.249,0],[0,0,0],[1,1,1],'#31343b');
  dashboard(c,m,f);
  const mount=m.top(.472,0);
  const y=mount[1]-.106;
  c.mesh(f.dark,new RoundedBoxGeometry(.144,.052,.122,1,.012),[.467,mount[1]-.023,0],[0,0,-.487],[1,1,1],piano);
  c.line(f.trim,[[.483,mount[1]-.024,0],[.368,y,0]],.019,3,false,carbon);
  c.mesh(f.trim,new RoundedBoxGeometry(.061,.101,.267,2,.027),[.37,y,0],[0,0,0],[1,1,1],carbon);
  c.mesh(f.bright,new RoundedBoxGeometry(.011,.078,.24,1,.008),[.342,y,0],[0,0,0],[1,1,1],'#7396ae');
  return driverControls(c,world,m,f);
}
