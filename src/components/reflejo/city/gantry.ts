import { Frame, Q, p, sides, trim, type Paint } from './kit';
import { cranes, craneTravel, type CraneId } from './cranes';
import { railing } from './masonry';

function control(g:Frame,id:CraneId){
  const spot=cranes[id].console;
  const f=g.at(spot.x,0,spot.z,id==='este'?0:2);
  const plinth=f.box(0,.204,0,1.237,.327,.958,p.curb);
  const a=f.trimOn(plinth);
  for(const x of sides)for(const z of sides)a.pole(.458*x,.366,.291*z,.091,.087,p.iron);
  const shaft=f.box(0,.681,0,.689,.665,.474,p.ironBlue);
  const m=f.trimOn(shaft);
  m.box(0,.33,0,.982,.173,.657,p.ironBlue);
  m.box(0,.427,0,.846,.067,.554,p.sun);
  m.box(0,.69,.261,.516,.366,.069,p.steel);
  m.box(0,.752,.313,.311,.122,.069,p.sun);
  const plate=f.box(0,1.112,0,1.241,.316,.957,p.sun,{rx:.19});
  plate.control=id;
  const console=f.trimOn(plate);
  console.box(0,1.262,.027,1.137,.077,.882,p.ironBlue,{rx:.19});
  console.box(0,1.323,-.237,.969,.061,.282,p.steel,{rx:.19});
  console.box(0,1.387,-.227,.472,.062,.223,p.sea,{rx:.19,opaque:true});
  console.pole(-.257,1.276,.216,.297,.069,p.iron);
  console.pole(-.257,1.381,.216,.058,.222,p.nickel);
  console.orb(-.257,1.521,.216,.161,.161,.161,p.red);
  for(let i=0;i<3;i++){
    console.pole(.083+.156*i,1.262,.253,.122,.046,p.zinc);
    console.pole(.083+.156*i,1.296,.253,.083,.051,[p.light,p.red,p.sun][i]);
  }
  f.sign(0,1.031,.495,1.096,.252,id==='este'?'GRÚA 02':'GRÚA 01',p.iron,p.ivory);
  for(const s of sides){
    const y=.669;
    f.pole(s*.874,y,0,.115,1.261,p.ironBlue);
    f.pole(s*.874,1.302,0,.171,.089,p.sun);
  }
  f.pole(-.874,1.476,0,.127,.289,p.light);
  // A loading square picked out by chevrons in the quay.
  const pad=f.pave(0,0,2.786,2.475,p.slate,.081);
  const paint=f.trimOn(pad);
  for(const i of sides){
    paint.pave(i*1.352,0,.082,2.48,p.sun,.088);
    paint.pave(0,i*1.187,2.709,.081,p.sun,.088);
    for(let j=-3;j<=3;j++)paint.pave(.304*j,i*.994,.121,.309,p.ochre,.086,.328);
  }
}

function bogie(f:Frame,paint:Paint){
  const body=f.box(0,.624,0,1.254,.754,2.746,paint);
  const casing=f.trimOn(body);
  casing.box(0,1.042,0,1.368,.156,2.869,p.ironBlue);
  casing.box(0,1.178,0,1.263,.113,2.112,p.lead);
  for(const s of sides){
    const axle=f.pole(0,.398,.824*s,.647,1.364,p.iron,{rz:Q});
    const hub=f.trimOn(axle);
    hub.pole(0,.398,.824*s,.537,1.432,p.zinc,{rz:Q});
    hub.pole(0,.398,.824*s,.241,1.498,p.ironBlue,{rz:Q});
    for(const i of sides){
      casing.box(i*.602,.651,s*1.344,.153,.437,.131,p.bronzeDark);
      casing.box(i*.632,.651,s*1.164,.109,.409,.097,p.ironBlue);
    }
  }
}

// Follow the oblique member instead of blocking a rectangular volume under
// the whole diagonal. The lowest flange stays within 36 cm of the wheel base.
// The splice fishplates, flanges and web break together at the same impulse.
function column(f:Frame,s:number,z:number,paint:Paint){
  const angle=.218*s;
  const c=Math.cos(angle),sn=Math.sin(angle);
  const group='portico-'+f.city.parts.length;
  let start=-11.67*.5;
  for(const length of [1.64,2.17,3.64,4.22]){
    const offset=start+length*.5;
    const x=s*3.48-sn*offset,y=6.42+c*offset;
    const web=f.box(x,y,z,.771,length,.644,paint,{rz:angle,group});
    const frame=f.trimOn(web,'medium');
    for(const i of sides){
      frame.box(x,y,z+i*.339,.896,length,.082,paint,{rz:angle});
      const foot=x+sn*length*.5,level=y-c*length*.5;
      frame.box(foot,level,z+i*.392,.874,.168,.038,p.lead,{rz:angle});
      for(const q of sides){
        const inset=q*.323;
        frame.pole(foot+inset*c,level+inset*sn,z+i*.426,.059,.046,p.zinc,
          {rx:Q,detail:'near'});
      }
    }
    start+=length;
  }
}

function legs(f:Frame,paint:Paint){
  for(const s of sides){
    const rail=f.box(s*4.68,.125,0,.495,.191,15.71,p.iron);
    const top=f.trimOn(rail);
    top.box(s*4.68,.227,0,.211,.096,15.73,p.lead);
    for(const z of [-5.62,5.62]){
      bogie(f.at(s*4.68,0,z),paint);
      column(f,s,z,paint);
      if(s===1){
        const cross=f.box(0,12.181,z,8.514,.653,1.112,p.ironBlue);
        f.trimOn(cross).box(0,11.84,z,8.579,.146,1.221,p.lead);
      }
    }
    const girder=f.box(3.43*s,12.51,0,1.31,1.06,13.85,paint);
    const walk=f.trimOn(girder);
    walk.box(3.43*s,13.067,0,1.477,.116,14.147,p.steel);
    walk.box(3.43*s,11.955,0,1.412,.149,14.108,p.steel);
    const balustrade=f.box(s*3.975,14.11,0,.078,.073,14.01,p.iron);
    const posts=f.trimOn(balustrade);
    railing(posts.at(3.975*s,13.103,0,1),13.913,.995,28);
    for(let i=0;i<4;i++)f.box(s*3.46,8.47,(i-1.5)*2.77,.221,6.31,.211,paint,{rx:i%2?.526:-.526,...trim});
    f.box(s*3.46,5.736,0,.313,.236,11.329,paint);
    f.box(s*3.731,5.885,0,.13,.076,11.479,p.steel);
    for(const z of [-6.621,-2.146,2.146,6.621])f.pole(s*3.975,13.582,z,.096,1.073,p.ironBlue);
  }
  f.pole(0,13.519,0,5.791,1.811,p.ironBlue);
}

function cab(f:Frame){
  const panels=f.at(1.957,0,1.622);
  panels.box(0,15.614,0,2.098,1.119,2.628,p.blue);
  panels.box(0,16.913,0,2.084,1.482,2.634,p.sea);
  panels.box(0,16.19,0,2.224,.139,2.724,p.iron);
  panels.box(0,17.704,0,2.453,.151,2.987,p.ironBlue);
  for(const i of sides){
    for(const j of sides)panels.box(i*.998,16.94,j*1.274,.086,1.586,.095,p.iron);
    panels.box(i*1.039,16.94,0,.074,1.569,.078,p.iron);
    panels.box(0,16.94,i*1.276,.092,1.561,.095,p.iron);
  }
}

function armature(f:Frame,id:CraneId,color:Paint){
  const pivot=f.pole(0,14.515,0,5.652,.553,p.iron);
  pivot.crane=id;
  const bearings=f.trimOn(pivot);
  bearings.pole(0,14.256,0,5.843,.104,p.lead);
  bearings.pole(0,14.526,0,5.704,.157,p.ochre);
  const start=f.city.parts.length;
  f.pole(0,14.861,0,5.551,.261,color);
  const reach=craneTravel.radius;
  const length=reach+7.37,mid=reach+.81-length*.5;
  const run=reach+.126;
  f.box(0,15.314,mid,2.823,.862,length,color);
  f.box(0,15.764,mid,2.846,.147,length+.403,p.iron);
  f.box(0,14.923,mid,2.793,.134,length+.214,p.iron);
  f.box(0,16.674,-5.24,4.039,2.111,4.312,p.zinc);
  f.box(0,17.812,-5.24,4.193,.197,4.441,p.iron);
  for(const i of sides){
    f.box(i*1.937,16.677,-5.247,.097,2.188,4.321,p.steel);
    f.box(0,16.677,-5.247+i*1.837,4.144,2.209,.151,p.steel);
    f.box(.998*i,19.36,-.61,.271,7.44,.317,color,{rz:.139*i});
    f.box(0,19.512,run*.5-.578+.121*i,.091,.119,Math.hypot(run,7.151),p.iron,{rx:Math.atan2(7.151,run)});
    f.box(0,19.816,-3.45+.127*i,.126,.159,8.45,p.ironBlue,{rx:-.832});
  }
  f.box(0,23.064,-.616,1.471,.317,.662,p.steel);
  f.orb(0,23.41,-.61,.308,.389,.317,p.light);
  cab(f);
  const r=craneTravel.radius;
  f.pole(0,14.814,r,.859,2.229,p.ironBlue,{rz:Q});
  f.pole(0,14.814,r,.527,2.498,p.sun,{rz:Q});
  // Straight cables keep their upper ends attached when the operator hoists.
  for(const s of sides)f.box(s*.566,10.117,r,.047,9.52,.047,p.iron).lift='cable';
  const unit=f.city.parts.length;
  f.box(0,5.317,r,1.427,.267,.452,p.ironBlue);
  f.pole(0,5.211,r,.385,.611,p.iron);
  f.pole(0,4.886,r,1.298,.313,color);
  f.pole(0,4.744,r,1.755,.172,p.steel);
  f.pole(0,craneTravel.eye,r,2.29,.393,p.sun).hook=true;
  f.pole(0,4.328,r,2.341,.079,p.ironBlue);
  f.pole(0,4.232,r,1.958,.157,p.iron);
  f.pole(0,4.145,r,1.607,.059,p.nickel);
  for(const i of sides){
    f.pole(i*.551,5.406,r,.227,.289,p.sun,{rx:Q});
    f.pole(i*.551,5.406,r,.109,.322,p.lead,{rx:Q});
  }
  for(const [index,part] of f.city.parts.slice(start).entries()){
    part.crane=id;
    if(index>=unit-start)part.lift='magnet';
    f.animate(part,0,14.515,0,'y',.207,.094,id==='este'?1.148:0);
  }
}

function cargo(f:Frame){
  for(const x of sides){
    const load=f.at(x*.719,0,craneTravel.radius-.031);
    const pallet=load.box(0,.194,0,1.398,.19,1.918,p.walnut);
    const timbers=load.trimOn(pallet);
    for(const z of [-.792,0,.792])timbers.box(0,.114,z,1.438,.176,.198,p.timber);
    for(let i=-2;i<=2;i++)timbers.box(i*.284,.286,0,.231,.052,1.949,p.oak);
    for(const z of [-.461,.461]){
      const stack=load.at(0,0,z);
      const casework=stack.box(0,.806,0,1.329,1.019,.876,p.zinc);
      const clamps=stack.trimOn(casework);
      clamps.box(0,.368,0,1.363,.121,.918,p.steel);
      clamps.box(0,1.288,0,1.368,.093,.911,p.steel);
      for(const s of sides){
        clamps.box(.463*s,.825,0,.053,1.092,.945,p.ironBlue);
        clamps.box(0,.79,s*.419,.519,.297,.076,p.ochre);
      }
      if(x===1)stack.box(0,1.849,0,1.319,1.022,.834,p.blue);
    }
  }
}

export function portCranes(city:Frame){
  for(const id of ['este','oeste'] as const){
    const {x,z,turn}=cranes[id];
    const crane=city.at(x,0,z,turn);
    const color=id==='este'?p.red:p.sun;
    legs(crane,color);
    armature(crane,id,color);
    cargo(crane);
    control(city,id);
  }
}
