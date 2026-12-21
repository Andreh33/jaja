import type { BufferGeometry } from 'three';
import { SurfaceMesh } from '../street-mesh';

export type DockProfile='propeller'|'castFitting'|'frameHoop'|'reductionGear'|'shellRib'|'oilCask';
type P=[number,number,number];
const tau=2*Math.PI;
function turn(m:SurfaceMesh,lines:number[][],n:number){
  let prev:number[]=[];
  for(const [h,r,t] of lines){
    const row=[];
    for(let i=0;i<n;i++)row.push(m.angular(r,h,tau*i/n,t));
    if(prev.length)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.face(prev[i],prev[j],row[j],row[i]);
    }
    prev=row;
  }
}

// A blade sweeps backwards relative to its hub. Each section is elliptical,
// tapering in thickness while the pitch relaxes towards the outer tip.
function propeller(){
  const m=new SurfaceMesh();
  const n=16;
  for(let k=0;k<4;k++){
    const a=k*tau*.25,c=Math.cos(a),s=Math.sin(a);
    let prev:number[]=[];
    for(const [x,w,z,t] of [[.084,.097,.012,.076],[.135,.119,.021,.081],[.244,.163,.043,.074],
      [.392,.251,.086,.061],[.564,.316,.171,.048],[.693,.339,.242,.043],
      [.824,.3,.331,.033],[.941,.193,.431,.027],[.986,.092,.524,.014],[.993,.017,.527,.008]]){
      const angle=.998-.643*x;
      const row=[];
      for(let j=0;j<n;j++){
        const theta=tau*j/n;
        const u=Math.cos(theta),r=w*u,v=t*Math.sin(theta);
        const y=z+r*Math.cos(angle)-v*Math.sin(angle);
        const d=r*Math.sin(angle)+v*Math.cos(angle)+.048*(1-u*u)-.057*x;
        row.push(m.vertex(x*c-y*s,x*s+y*c,d,.923+.119*Math.cos(x*13.72+u)+.17*m.rng()));
      }
      if(prev.length)for(let j=0;j<n;j++){
        const e=(j+1)%n;
        m.face(prev[j],prev[e],row[e],row[j]);
      }
      prev=row;
    }
    for(let j=2;j<n;j++)m.tri(prev[0],prev[j-1],prev[j]);
  }
  return m.finish();
}

function heat(){
  const m=new SurfaceMesh();
  turn(m,[[0,.133,.617],[.036,.314,.692],[.069,.324,1.08],[.087,.269,.397],
    [.109,.371,.623],[.146,.391,.914],[.238,.389,1.18],[.251,.373,.743],
    [.305,.327,.868],[.334,.316,.908],[.371,.341,.872],[.401,.314,.79],
    [.632,.329,.784],[.695,.341,1.04],[.714,.327,.696],[.739,.331,1.03],
    [.772,.361,.627],[.829,.36,.961],[.851,.337,1.16],[.876,.279,.877],
    [.912,.221,.866],[.946,.133,1.084],[.973,.091,1.203],[.974,.011,.724]],26);
  return m.finish();
}

function gear(){
  const m=new SurfaceMesh();
  const n=32;
  let previous:number[]=[];
  for(let i=0;i<=n*4;i++){
    const a=tau*i/(n*4),s=Math.sin(a),c=Math.cos(a);
    const r=(i%4===0||i%4===1)?1:.911;
    const ring=[];
    for(const [u,z,t] of [[r-.017,-.072,.684],[r,-.052,.71],[r,.041,.874],[r-.012,.067,1.086],
      [.862,.068,.62],[.845,.074,.911],[.791,.074,1.062],[.782,.057,.679],
      [.693,.047,.946],[.689,.033,.789],[.689,-.041,.51],[.71,-.068,.734]]){
      ring.push(m.vertex(c*u,s*u,z,t));
    }
    if(i)for(let j=0;j<ring.length;j++){
      const next=(j+1)%ring.length;
      m.face(previous[j],ring[j],ring[next],previous[next]);
    }
    previous=ring;
  }
  for(let i=0;i<8;i++){
    const a=tau*i/8,s=Math.sin(a),c=Math.cos(a);
    const point=(r:number,v:number,z:number):P=>[r*c-v*s,r*s+v*c,z];
    const arm=(z:number)=>[point(.135,-.082,z),point(.74,-.051,z),point(.74,.051,z),point(.135,.082,z)];
    const front=arm(.066),back=arm(-.063);
    m.flat(front,.832);m.flat(back.slice().reverse(),.763);
    for(let j=0;j<4;j++)m.flat([front[j],back[j],back[(j+1)%4],front[(j+1)%4]],.692);
  }
  return m.finish();
}

function hoop(full:boolean){
  const m=new SurfaceMesh();
  const n=full?26:14;
  let previous:number[]=[];
  for(let i=0;i<=n;i++){
    const a=full?Math.PI*i/n:Math.PI*.5*(i+.2)/(n+.2);
    const x=full?Math.cos(a):Math.cos(a)**.713;
    const y=full?Math.sin(a):Math.sin(a)**1.729;
    const row=[];
    for(const [r,z,t] of [[.998,-.02,.712],[1,.018,.938],[.997,.025,1.011],
      [.963,.026,.81],[.952,.022,.74],[.951,-.021,.76],[.956,-.025,.616],[.996,-.025,.65]]){
      row.push(m.vertex(r*x,r*y,z,t));
    }
    if(i===0)for(let j=2;j<row.length;j++)m.tri(row[0],row[j],row[j-1]);
    if(i)for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length;
      m.face(previous[j],row[j],row[k],previous[k]);
    }
    previous=row;
  }
  for(let j=2;j<previous.length;j++)m.tri(previous[0],previous[j-1],previous[j]);
  return m.finish();
}

function cask(){
  const m=new SurfaceMesh();
  turn(m,[[.001,.062,.64],[0,.482,.68],[.024,.501,.72],[.046,.501,.91],[.057,.479,.79],
    [.291,.48,.891],[.309,.496,.981],[.321,.5,1.033],[.342,.501,1.071],[.359,.481,.741],
    [.645,.478,.884],[.663,.501,.939],[.702,.502,1.07],[.717,.481,.762],[.934,.48,.855],
    [.958,.501,.954],[.991,.501,1.051],[1,.486,1.086],[1,.478,.961],[.981,.467,.768],
    [.979,.391,.874],[.982,.322,.861],[.98,.002,.844]],22);
  return m.finish();
}

export function dockSculpt(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'propeller':return propeller();
    case 'castFitting':return heat();
    case 'reductionGear':return gear();
    case 'shellRib':return hoop(false);
    case 'frameHoop':return hoop(true);
    case 'oilCask':return cask();
  }
}
