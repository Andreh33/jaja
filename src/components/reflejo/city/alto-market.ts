import { Frame, Q, p, sides } from './kit';
import { alto as c, guard, ledge, line, pier, seedOf, climb } from './alto-kit';

export const market={x:202,z:-44.5,width:24,depth:29.4,lift:6.3};
const half=market.depth*.5;
const track=6.3;
const iron=c.deep;
const truss=market.depth/6;

function footbridge(f:Frame) {
  // At the tower sill and market gallery the top surface remains flush.
  const length=68.87-59.2;
  for(let i=0;i<5;i++){
    const q=f.at(0,0,(i+.5)*length/5);
    const deck=q.box(0,6.204,0,3.368,.192,length/5,p.oak,{map:'roble'});
    const t=q.trimOn(deck,'medium');
    for(let n=-2;n<=2;n++){
      t.box(0,6.303,n*length/25,3.343,.012,.019,p.walnut);
    }
    for(const s of sides){
      t.box(s*1.567,6.001,0,.187,.412,length/5,iron,{shape:'broadFlange'});
      t.box(s*1.559,5.846,0,.214,.057,length/5,iron);
      if(i!==3)guard(q.at(s*1.604,6.3,0,1),length/5,iron,true);
    }
    if(i===2){
      for(const s of sides){
        const column=q.pole(s*1.548,2.964,0,.211,5.926,iron);
        const t=q.trimOn(column,'medium');
        t.pole(s*1.548,.36,0,.429,.716,c.slate,{shape:'flutedStone'});
        t.box(s*1.548,5.363,s*.732,.111,.137,1.832,c.leaf,{rx:-s*.683});
      }
    }
  }
}

function valance(q:Frame,s:number){
  const blind=q.box(0,3.592,.811,4.632,.061,1.941,s===1?c.thyme:c.wine,{canvas:'sheet',rx:.26,solid:false});
  const t=q.trimOn(blind,'medium');
  t.box(0,3.234,1.772,4.632,.276,.066,s===1?c.thyme:c.wine,{canvas:'hem'});
  for(let j=-3;j<=3;j++){
    t.box(j*.616,3.605,.811,.106,.066,1.94,p.linen,{rx:.26});
    t.box(j*.616,3.232,1.813,.106,.275,.032,p.linen);
  }
  for(const a of sides)t.box(2.162*a,2.791,.919,.046,.048,1.962,iron,{rx:-.521});
}

/** The fanlight sheds four independent sectors. Each section keeps the
 * attached leadwork, leaving the freestanding cast-iron clock intact. */
function facade(f:Frame,north:boolean){
  const base=north?c.teal:c.leaf;
  for(const s of sides){
    pier(f.at(s*5.87,0,0),.643,.766,5.899,c.brick);
    f.box(3.877*s,3.05,0,.222,6.1,.287,iron);
    const spandrel=f.box(4.361*s,5.913,0,8.732,.577,.509,base);
    const trim=f.trimOn(spandrel,'medium');
    trim.box(4.287*s,5.685,.291,8.516,.127,.193,p.cornice,{shape:'castLedge'});
    trim.box(4.361*s,6.136,.261,8.718,.118,.178,p.brass);
    const pane=f.box(4.291*s,7.429,-.038,5.093,2.251,.048,p.sea,
      {shape:'leadPane',group:'vidriera-mercado-'+(north?'n':'s')+s});
    const lattice=f.trimOn(pane,'medium');
    for(let i=-1;i<=1;i++)lattice.box((4.291+i*1.275)*s,7.409,-.013,.079,2.246,.077,iron);
    f.box(1.678*s,7.402,0,.129,2.353,.16,iron);
    f.box(6.928*s,7.392,0,.163,2.36,.181,iron);
    if(s===1){
      const vault=f.box(0,10.556,-.013,15.817,3.668,.253,iron,{shape:'vaultRib',solid:false});
      const ribs=f.trimOn(vault,'medium');
      ribs.box(0,10.513,.031,15.411,3.571,.231,c.copper,{shape:'vaultRib'});
    }
    for(let j=0;j<4;j++){
      const a=Q*(j+.5)/4;
      const x=6.502*Math.sin(a),y=8.607+3.478*Math.cos(a);
      line(trim,0,8.679,s*x,y,-.062,.087,iron);
    }
  }
  const sill=f.box(0,6.187,0,14.211,.2,.516,iron);
  const t=f.trimOn(sill,'medium');
  t.box(0,5.612,.18,12.632,.149,.584,p.cornice,{shape:'castLedge'});
  t.box(0,8.624,0,14.161,.171,.171,iron);
  for(let i=-9;i<=9;i++){
    const x=i*.67;
    const h=3.494*Math.sqrt(1-(x/6.589)**2);
    const pane=f.box(x,8.631+.5*h,-.074,.678,h,.046,i%4?p.glass:p.mirror,
      {group:'vidriera-rosa-'+(north?'n':'s')+'-'+Math.floor((i+9)/5)});
    f.trimOn(pane,'medium').box(x-.334,8.631+.5*h,-.034,.051,h,.075,iron);
  }
  const frame=f.box(0,10.447,.127,2.374,.202,2.374,c.deep,{shape:'disc',rx:Q});
  const clock=f.trimOn(frame,'medium');
  clock.pole(0,10.447,.248,2.125,.091,p.ivory,{shape:'disc',rx:Q});
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    clock.box(.921*Math.sin(a),10.447+.921*Math.cos(a),.291,i%3?.039:.06,.166,.019,c.deep,{rz:-a});
  }
  clock.box(.143,10.682,.331,.077,.59,.071,iron,{rz:-.527});
  clock.box(-.276,10.72,.354,.058,.841,.069,iron,{rz:.801});
  clock.pole(0,10.447,.391,.162,.09,p.brass,{rx:Q});
  if(north)f.box(0,7.39,0,3.225,2.137,.077,p.mirror,{group:'vidriera-galeria-norte',shape:'leadPane'});
  if(!north)f.sign(0,5.979,.374,6.373,.663,'MERCADO DE LA LUZ',base,p.ivory).serif=true;
}

function vault(f:Frame) {
  const count=10;
  const radius=7.934;
  const spring=8.722;
  const rise=3.668;
  for(let i=0;i<=6;i++){
    const z=truss*(i-3);
    const host=f.box(0,spring+rise*.5,z,radius*2,rise,.218,iron,{shape:'vaultRib',solid:false});
    const rim=f.trimOn(host,'medium');
    rim.box(0,spring+.5*rise,z,radius*1.943,rise*.976,.203,c.copper,{shape:'vaultRib'});
    if(i>0&&i<6){
      for(const s of sides){
        f.box(7.826*s,4.423,z,.238,8.843,.263,iron,{shape:'broadFlange'});
        f.box(7.826*s,.592,z,.619,1.181,.604,p.brickDark);
        line(rim,7.829*s,4.998,5.761*s,6.211,z,.111,c.copper);
        rim.pole(5.842*s,9.874,z,.037,2.462,iron);
        rim.pole(5.842*s,8.655,z,.496,.192,p.brass,{shape:'cone'});
        rim.orb(5.842*s,8.554,z,.306,.299,.306,p.light);
      }
    }
    if(i===6)break;
    const run=f.at(0,0,z+truss*.5);
    for(let k=0;k<count;k++){
      const a=Math.PI*k/count,b=Math.PI*(k+1)/count;
      const x0=-Math.cos(a)*radius,x1=-Math.cos(b)*radius;
      const y0=spring+rise*Math.sin(a),y1=spring+rise*Math.sin(b);
      const x=(x0+x1)*.5,y=(y0+y1)*.5;
      const w=Math.hypot(x1-x0,y1-y0);
      const pitch=Math.atan2(y1-y0,x1-x0);
      const clear=k===4||k===5||k===2||k===7;
      const cell=run.box(x,y,0,w+.006,.081,truss-.007,clear?p.glass:i%2?c.copper:p.patina,
        {roof:true,rz:pitch,group:clear?'vidriera-boveda-'+i+'-'+k:undefined});
      const t=run.trimOn(cell,'medium');
      t.box(x0,y0,0,.086,.164,truss+.002,iron,{rz:pitch});
      if(clear)for(const d of sides)t.box(x,y+.044,d*.843,w,.048,.067,iron,{rz:pitch});
    }
    for(const s of sides){
      const capital=run.box(7.826*s,8.729,0,.264,.337,truss,iron,{shape:'broadFlange'});
      const drip=run.trimOn(capital,'medium');
      drip.box(7.956*s,8.703,0,.229,.142,truss,p.brass);
      drip.box(7.826*s,8.93,0,.316,.207,truss,p.patina);
      for(const d of sides)drip.box(s*7.796,8.446,1.916*d,.139,.546,.156,c.deep,{rz:s*.245});
      const led=ledge(run,9.826*s,track,0,4.347,truss,c.biscuit,.286);
      const edge=run.trimOn(led,'medium');
      edge.box(11.946*s,6.161,0,.143,.234,truss,p.cornice);
      const post=run.box(11.751*s,2.998,-truss*.5,.436,6.008,.443,c.brick,{map:'ladrillo'});
      const base=run.trimOn(post,'medium');
      base.box(11.761*s,.365,-truss*.5,.649,.714,.656,p.curb);
      base.box(11.761*s,5.866,-truss*.5,.714,.279,.726,p.cornice,{shape:'castLedge'});
      if(i!==2&&i!==4)guard(run.at(11.794*s,track,0,1),truss-.022,iron,true);
      if(i%3!==2)valance(run.at(11.92*s,0,0,s===1?1:3),s);
    }
    if(i!==2&&i!==4){
      const bridge=run.box(0,track-.114,0,3.27,.228,truss,p.oak,{map:'roble'});
      const inner=run.trimOn(bridge,'medium');
      for(const s of sides)inner.box(1.49*s,5.974,0,.188,.302,truss,c.deep);
    }else{
      // Two service trenches give a real 1.65 m jump over the ground hall.
      for(const s of sides)run.box(0,track-.114,1.634*s,3.27,.228,1.632,p.timber,{map:'roble'});
    }
    if(i===1||i===3||i===5){
      for(const s of sides){
        const bridge=run.box(4.721*s,track-.114,0,6.187,.228,2.412,p.oak);
        const trim=run.trimOn(bridge,'medium');
        for(const n of sides)trim.box(4.72*s,5.928,.994*n,6.284,.311,.175,iron);
      }
    }
  }
}

function produce(f:Frame,fruit:number) {
  const skins=[p.ochre,p.leaf,c.apricot,c.amber,p.red,p.sun,p.olive];
  const next=seedOf(fruit*43+8);
  const crate=f.box(0,.622,0,2.994,1.127,1.14,c.tobacco,{map:'roble'});
  const t=f.trimOn(crate,'medium');
  for(const s of sides){
    t.box(0,1.248,.537*s,3.019,.151,.078,p.maple);
    t.box(1.472*s,1.263,0,.089,.242,1.126,p.timber);
    for(const n of sides)t.box(1.388*s,.713,.566*n,.118,1.298,.066,p.oak);
  }
  t.box(0,1.231,0,.082,.193,1.032,p.timber);
  for(let n=0;n<18;n++){
    const x=(n%6-2.5)*.443+(next()-.5)*.128;
    const z=(Math.floor(n/6)-1)*.321+(next()-.5)*.08;
    const r=.271+next()*.113;
    t.orb(x,1.275+next()*.051,z,r,r*(.69+.41*next()),r*.971,skins[(fruit+(x>0?1:0))%skins.length],{detail:'near',shape:'bead'});
  }
}

function stalls(f:Frame){
  const dark=c.deep;
  for(let i=0;i<5;i++){
    const z=(i-2)*truss;
    for(const s of sides){
      const stall=f.at(s*5.326,0,z,s===1?3:1);
      const side=s*(i%2===0?1:-1);
      if(i===2&&s===-1)continue;
      produce(stall.at(0,0,.616),i*2+(s>0?1:0));
      const display=stall.box(0,.586,-1.024,3.115,1.114,.782,i%2?p.ironBlue:c.teal);
      const t=stall.trimOn(display,'medium');
      t.box(0,1.168,-1.024,3.191,.098,.857,p.ivory,{map:'azulejo'});
      for(let j=0;j<5;j++){
        const x=(j-2)*.416;
        t.pole(x,1.451,-1.049,.239,.458,j%2===0?p.sky:p.ivory,{shape:'vessel',detail:'near'});
      }
      const top=stall.box(0,2.763,-.232,3.65,.133,3.31,i%2?c.thyme:c.wine,{canvas:'sheet',rx:-.076});
      const canvas=stall.trimOn(top,'medium');
      canvas.box(0,2.712,1.396,3.65,.307,.045,i%2?c.thyme:c.wine,{canvas:'hem'});
      for(let j=-2;j<=2;j++){
        canvas.box(j*.631,2.774,-.226,.146,.14,3.298,p.linen,{rx:-.076});
        canvas.box(j*.631,2.711,1.435,.146,.31,.033,p.linen);
      }
      for(const d of sides){
        stall.pole(1.621*d,1.382,-.943,.086,2.76,dark);
        canvas.box(1.622*d,2.184,-.146,.079,.102,2.116,dark,{rx:-.513});
      }
      if(i===1||i===3){
        const label=i===1?(side===1?'NARANJAS':'ACEITUNAS'):(side===1?'ALMAZARA':'LA HUERTA');
        stall.sign(0,2.319,1.248,2.443,.427,label,p.ivory,dark).serif=true;
      }
    }
  }
}

function galleryAccess(f:Frame){
  const run=10.14;
  for(let i=0;i<30;i++){
    const at=f.at(0,0,run*(1-(i+.5)/30));
    const host=at.box(0,(i+.5)*.21,0,2.562,.21,run/30,p.sand,{tread:.21});
    at.trimOn(host,'medium').box(0,(i+.95)*.21,.163,2.491,.028,.029,c.copper);
  }
  const pitch=Math.atan2(track,run);
  for(const s of sides){
    const support=f.box(1.252*s,3.001,run*.5,.162,.291,Math.hypot(run,track),iron,{rx:pitch,solid:false});
    const trim=f.trimOn(support,'medium');
    trim.box(1.281*s,4.217,run*.5,.082,.086,Math.hypot(run,track),iron,{rx:pitch});
    for(let i=0;i<11;i++)trim.pole(1.281*s,(10-i)*.63+.582,run*i/10,.047,1.139,iron);
  }
}

export function bazaar(city:Frame){
  const f=city.at(market.x,0,market.z);
  const base=f.pave(0,0,24.273,29.52,p.salt,.075);
  base.map='plaza';
  const floor=f.trimOn(base,'medium');
  for(const s of sides){
    floor.pave(s*2.628,0,.297,29.504,c.teal,.081).map='azulejo';
    floor.pave(s*2.458,0,.046,29.504,p.ivory,.085).map='azulejo';
    floor.pave(s*2.799,0,.046,29.504,p.ivory,.085).map='azulejo';
    for(let i=0;i<8;i++){
      floor.pave(2.614*s,(i-3.5)*3.559,.392,.392,c.cobalt,.089,Math.PI*.25);
      floor.pave(2.614*s,(i-3.5)*3.559,.214,.214,p.ivory,.092,Math.PI*.25);
    }
  }
  footbridge(city.at(market.x,0,-68.87));
  facade(f.at(0,0,-half,2),true);
  facade(f.at(0,0,half),false);
  vault(f);
  stalls(f);
  galleryAccess(f.at(9.716,0,half));
  galleryAccess(f.at(-9.716,0,-half,2));
  climb(f.at(12.014,0,-2.45,1),track,.126);
  climb(f.at(-12.014,0,7.35,3),track,.12);
  for(const s of sides){
    const rail=f.at(9.77*s,0,0);
    for(let i=0;i<4;i++){
      const n=rail.box(0,6.419+i*.216,2.411*i-4,2.061,.238,1.329,c.slate,{shape:'saltSlab'});
      rail.trimOn(n,'near').box(0,6.559+i*.216,2.411*i-4,1.992,.025,.146,c.amber);
    }
    const duct=f.box(10.16*s,6.866,-10.927,1.291,1.112,2.727,p.zinc);
    const rib=f.trimOn(duct,'medium');
    rib.box(10.16*s,6.897,-9.558,1.171,.739,.071,iron,{shape:'shutterDoor'});
    rib.pole(10.156*s,7.437,-10.782,.864,.095,iron,{shape:'fanShade'});
    for(const d of sides)rib.box(10.16*s,6.317,-10.927+d*1.14,1.471,.154,.212,p.steel);
  }
}
