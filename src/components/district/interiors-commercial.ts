import {
  Box3, BufferGeometry, IcosahedronGeometry, InstancedMesh, LatheGeometry, Object3D, Vector2, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, Vector3, type Material,
} from 'three';
import { type Workshop } from './studio';
import { ballAt, ballRadius, groundTime, shotTime } from './ball-flight';
import { hardware } from './interiors-hardware';
import { machinery } from './interiors-machinery';
import { randomSequence } from './street';

const steel='#9faab0', porcelain='#e8e5db', onyx='#182333', night='#0a141e', wood='#bb8250';


function panel(s:Workshop,p:Group,x:number,y:number,z:number,width:number,height:number,mat:Material){
  s.animatedPaint.add(mat);
  const surface=s.mesh(p,s.geometry('plane',()=>new PlaneGeometry()),mat,x,y,z);
  surface.scale.set(width,height,1);
  return surface;
}

function workshopMark(s:Workshop,p:Group,x:number,y:number,z:number,width:number,height:number,id:string) {
  const logo=s.material('plate/'+id,()=>new MeshBasicMaterial({map:s.photo('/district/brands/'+id+'.webp'),transparent:true,depthWrite:false,alphaTest:.02}));
  panel(s,p,x,y,z,width,height,logo);
}

function drivingSchool(s:Workshop,p:Group){
  const silver=s.metal(steel), blue='#0753b3', red=s.lamp('#ff422b',1.25);
  const pole= (x:number,z:number,h:number)=>{
    s.tube(p,x,.047,z,.23,.094,night);
    s.tube(p,x,.13,z,.127,.17,silver,.64,12);
    s.tube(p,x,h/2,z,.046,h,silver);
    s.shadow(p,x,.016,z,1.1,.71);
  };
  // Projecting learner plate modelled after the Montijo shopfront.
  const plate=s.group(p,2.58,4.25,3.54);
  s.box(plate,0,.06,0,.146,1.02,1.32,silver,.028);
  for(const d of [1,-1]){
    s.box(plate,.074*d,.06,0,.012,.98,1.247,porcelain);
    s.box(plate,.086*d,.06,0,.016,.828,1.08,s.lamp(blue,.98));
    s.box(plate,.097*d,.06,.154*d,.018,.578,.133,s.lamp('#fbfff6'));
    s.box(plate,.097*d,-.171,-.02*d,.018,.121,.478,s.lamp('#fbfff6'));
    s.box(plate,0,d*.318,-.786,.083,.086,.37,silver);
  }
  // An octagonal STOP and a small set of working lights on the practice floor.
  const stop=s.group(p,3.584,1.888,1.251);
  pole(3.584,1.251,1.842);
  stop.rotation.y=-.242;
  for(const [r,z,mat] of [[.476,0,silver],[.459,.039,'#fcfcf6'],[.427,.053,'#ae1728']] as const){
    const sheet=s.tube(stop,0,0,z,r,.038,mat,1,8);
    sheet.rotation.x=Math.PI/2;sheet.rotation.y=Math.PI/8;
  }
  s.text(stop,0,.005,.077,.698,.329,'STOP','#fff','900 126px Arial');
  for(const d of [-1,1]){
    s.tube(stop,0,d*.308,.081,.017,.009,silver,1,6).rotation.x=Math.PI/2;
    s.box(stop,0,d*.31,-.033,.273,.045,.02,silver);
  }
  // Back of the freestanding practice sign as seen from the driver's seat.
  const back=s.group(stop,0,0,-.074);
  back.rotation.y=Math.PI;
  for(const [radius,z,material] of [[.444,0,night],[.426,.009,porcelain]] as const){
    const sheet=s.tube(back,0,0,z,radius,.012,material,1,8);
    sheet.rotation.x=Math.PI/2;sheet.rotation.y=Math.PI/8;
  }
  workshopMark(s,back,0,.026,.018,.638,.153,'autoescuela-agora');
  s.box(back,0,-.098,.018,.533,.008,.003,blue);
  s.text(back,0,-.166,.021,.411,.061,'PISTA  01','#18478c','800 60px Arial');
  for(const y of [-.314,.314]){
    s.tube(back,0,y,.019,.018,.008,silver,1,6).rotation.x=Math.PI/2;
    s.box(back,0,y,.025,.02,.004,.003,night);
  }
  const signal=s.group(p,-3.48,2.041,1.461);
  pole(-3.48,1.461,1.63);
  s.box(signal,0,0,0,.413,1.162,.28,night,.082);
  s.box(signal,0,0,.133,.45,1.182,.058,onyx,.04);
  const lights=[red,s.lamp('#ffbc4c',1.5),s.lamp('#65ffb5',1.1)];
  for(let n=0;n<3;n++) {
    const y=.365-n*.365;
    s.tube(signal,0,y,.178,.156,.068,'#08101b',1,32).rotation.x=Math.PI/2;
    s.tube(signal,0,y,.213,.124,.023,'#253442',1,32).rotation.x=Math.PI/2;
    s.box(signal,0,y+.151,.233,.31,.033,.195,night,.045);
    const bulb=s.group(signal,0,y,.23);
    const lip=s.ring(signal,0,y,.222,.134,.072,silver);
    lip.scale.z*=.5;
    s.tube(signal,-.183,y,.04,.019,.182,silver);
    s.tube(signal,.183,y,.04,.019,.182,silver);
    for(let i=0;i<5;i++){
      const radius=.106 - (i%2?.009:.027);
      s.box(signal,0,y+.112+i*.012,.211+i*.024,radius*2,.021,.031,onyx);
    }
    s.tube(bulb,0,0,0,.124,.02,lights[n],1,32).rotation.x=Math.PI/2;
    s.light(bulb,0,-.013,.105,.615,.612,['#ff4232','#ffb43b','#00ffae'][n],.64);
    s.animate(bulb,()=>{
      const k=s.action('autoescuela-agora');
      bulb.visible=n===(k<.19?0:k<.68?1:2);
    });
  }
  signal.rotation.y=.27;
  for(const [a,b] of [[-2.69,1.72],[-2.37,2.15],[2.38,2.16]]){
    const traffic=s.group(p,a,0,b);
    traffic.rotation.y=.333*a;
    s.box(traffic,0,.044,0,.433,.076,.433,night,.121);
    for(let i=0;i<5;i++){
      const radius=.171-i*.027;
      s.tube(traffic,0,.131+i*.118,0,radius,.118,i%2?porcelain:'#f05719',1-.027/radius,18);
    }
    s.tube(traffic,0,.659,0,.038,.03,'#e8420c');
    s.tube(traffic,0,.676,0,.022,.005,onyx);
    s.shadow(traffic,0,.014,0,.946,.917);
  }
  // Workbooks at the counter, in the same position as the classroom reception.
  s.shadow(p,1.92,.012,-2.49,4.637,2.157);
  s.box(p,1.92,.526,-2.523,3.26,1.042,.907,'#f5f4ed',.016);
  s.box(p,1.92,1.06,-2.523,3.343,.073,.994,silver,.035);
  s.box(p,1.92,.157,-2.053,3.255,.097,.022,blue);
  workshopMark(s,p,1.92,.664,-2.063,2.634,.636,'autoescuela-agora');
  for(let i=0;i<3;i++)s.box(p,1.35+.03*i,1.135+.06*i,-2.488,.44,.06,.327,i===1?blue:porcelain).rotation.y=i*.074;
  s.box(p,2.94,1.38,-2.51,.055,.57,.056,silver);
  s.box(p,2.94,1.57,-2.49,.77,.44,.055,onyx,.043);
  s.box(p,2.94,1.57,-2.453,.741,.404,.015,night);
  s.box(p,2.94,1.113,-2.51,.397,.036,.246,silver);
  s.box(p,2.84,1.115,-2.213,.613,.032,.17,onyx);
  for(let n=0;n<3;n++)s.box(p,2.84,1.136,-2.162-n*.042,.549,.013,.024,'#515961');
  // The actual reception has branded manuals and a square black-framed clock.
  const shelf=s.group(p,.05,1.973,-3.15);
  clock(s,shelf);
  for(let n=0;n<2;n++){
    s.box(p,1.921,.286+n*.102,-2.056,3.124,.016,.027,n?'#652679':blue);
  }
  for(const y of [.103,1.119]){
    s.box(p,-2.439,y,-3.137,2.96,.053,.71,'#cbc7b0');
    s.box(p,-2.439,y-.031,-2.82,2.955,.028,.06,s.lamp('#fff0d9',1.22));
  }
  for(let j=0;j<3;j++){
    s.box(p,-3.84+j*1.396,.609,-3.137,.035,1.053,.579,porcelain);
    for(let n=0;n<4;n++){
      s.box(p,-3.625+j*.91,.169+n*.062,-3.103,.383,.059,.434,n%2?'#724190':'#facb61').rotation.y=.02*n;
      s.box(p,-3.625+j*.91,.169+n*.062,-2.882,.321,.032,.017,porcelain);
    }
  }
  for(let j=0;j<4;j++)s.box(p,2.81,1.675-j*.06,-2.444,.362-j*.034,.02,.005,s.lamp('#83cbed',.96));
}

function clock(s:Workshop,p:Group){
  s.box(p,0,0,0,.759,.758,.082,onyx,.025);
  s.box(p,0,0,.048,.665,.665,.023,'#4e8d96');
  const paint=s.material('agora-clock',()=>new MeshBasicMaterial({
    transparent:true,depthWrite:false,
    map:s.texture('agora-clock',512,512,c=>{
      c.textAlign='center'; c.textBaseline='middle';
      c.fillStyle='#fffbda';
      c.font='900 62px Georgia'; c.fillText('EL ÉXITO',256,92);
      c.font='italic 52px Georgia'; c.fillText('se basa en',256,155);
      c.font='900 50px Georgia'; c.fillText('PERSISTENCIA',256,223,445);
      c.font='italic 43px Georgia'; c.fillText('no en',256,317);
      c.font='900 74px Georgia'; c.fillText('SUERTE',256,393);
      c.translate(256,256);
      for(let j=0;j<60;j++){
        c.fillStyle=j%5?'#b8e3d4':'#282e33';
        c.fillRect(-2,-250,j%5?2:6,j%5?8:17);
        c.rotate(Math.PI/30);
      }
    }),
  }));
  panel(s,p,0,0,.063,.645,.645,paint);
  s.tube(p,0,0,.123,.032,.047,night).rotation.x=Math.PI*.5;
  const now=new Date();
  const clockTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(now);
  const [hours,minutes,seconds]=clockTime.split(':').map(Number);
  const offset=(hours*60+minutes)*60+seconds-Date.now()/1000;
  [43200,3600,60].forEach((period,i)=>{
    const hand=s.group(p,0,0,.079+i*.014);
    s.box(hand,0,i===0?.073:.109,0,i===2?.007:.02,i===0?.183:.289,.012,i===2?'#c3302b':night);
    s.animate(hand,()=>{hand.rotation.z=-Math.PI*2*(((Date.now()/1000+offset)%period)/period)});
  });
}

// The folded centre seam gives the leaves a different highlight on either side.
function housePlant(s:Workshop,p:Group,x:number,z:number,scale:number){
  const plant=s.group(p,x,0,z);plant.scale.setScalar(scale);
  const clay=s.metal('#ae7854',.68);
  s.tube(plant,0,.215,0,.191,.427,clay,1.25,28);
  s.tube(plant,0,.417,0,.243,.054,'#af764d',1,28);
  s.tube(plant,0,.441,0,.225,.019,'#49302a',1,28);
  for(const height of [.08,.113,.14])s.ring(plant,0,height,0,.195+height*.09,.016,'#d79875').rotation.x=-Math.PI*.5;
  const shape=s.geometry('folded-foliage',()=>{
    const g=new BufferGeometry(),v:number[]=[],triangles:number[]=[];
    for(let i=0;i<=10;i++){
      const u=i/10;
      const w=.117*Math.sin(Math.PI*Math.pow(u,.82))+.002;
      const y=.516*u-.233*u*u;
      const depth=.146*u*u+.035*u;
      v.push(-w,y,depth-.39*w,0,y,depth,w,y,depth-.33*w);
      if(i){
        const j=(i-1)*3;
        triangles.push(j,j+1,j+3,j+3,j+1,j+4,j+1,j+2,j+4,j+2,j+5,j+4);
      }
    }
    g.setAttribute('position',new Float32BufferAttribute(v,3));
    g.setIndex(triangles);g.computeVertexNormals();
    return g;
  });
  const leaves=s.material('leaf-verde',()=>new MeshStandardMaterial({
    roughness:.47,side:DoubleSide,color:'#496b32',
  }));
  s.animatedPaint.add(leaves);
  const random=randomSequence(51);
  for(let i=0;i<27;i++){
    const theta=i*2.39, h=.588+.443*(i%6)/5, r=.37-.31*(i%6)/5;
    const a=Math.sin(theta),b=Math.cos(theta);
    s.pole(plant,[0,.439,0],[r*a,h,r*b],.0086,'#35582b');
    const leaf=s.mesh(plant,shape,leaves,r*a,h,r*b);
    leaf.scale.set(.709+random()*.332,.894+random()*.354,.96);
    leaf.rotation.order='YXZ';leaf.rotation.y=theta;leaf.rotation.x=.533-.576*(i%6)/5;
    leaf.rotation.z=random()*.463-.231;
    s.pole(leaf,[0,0,0],[0,.186,.042],.003,'#749457');
  }
  s.shadow(plant,0,.016,0,1.28,1.33);
}

// Handmade furniture at model scale. It moves with the exploded section.
function terraceFurniture(s:Workshop,p:Group,level:number){
  const balcony=s.group(p,0,level===0?.022:.015,.547);
  const woodColor='#995736',cushion='#ede6d7';
  function seat(x:number,z:number,yaw:number) {
    const chair=s.group(balcony,x,0,z);
    chair.rotation.y=yaw;
    for(const a of [-1,1]){
      s.box(chair,.101*a,.095,0,.011,.158,.205,woodColor);
      s.box(chair,.101*a,.169,0,.018,.012,.208,woodColor);
      for(const b of [-1,1])s.box(chair,.102*a,.051,.081*b,.017,.106,.017,woodColor);
    }
    s.box(chair,0,.105,0,.214,.037,.19,cushion,.068);
    s.box(chair,0,.174,-.087,.214,.141,.029,cushion,.068).rotation.x=-.176;
    s.box(chair,0,.148,.026,.13,.087,.033,x<0?'#ab725a':'#d5a448',.106).rotation.z=.142;
  }
  seat(-1.401,.021,.418);seat(-.843,.026,-.32);
  s.tube(balcony,-1.136,.056,.046,.023,.099,woodColor);
  s.tube(balcony,-1.136,.114,.046,.122,.021,cushion);
  if(level===0){
    seat(.87,-.022,1.346);seat(1.412,-.022,-1.467);
    s.box(balcony,1.141,.168,-.034,.292,.024,.153,woodColor,.021);
    for(const side of [-1,1])s.box(balcony,1.141+side*.124,.08,-.034,.018,.16,.152,onyx);
    s.tube(balcony,1.149,.429,0,.003,.23,night);
    s.tube(balcony,1.149,.336,0,.096,.066,'#bc7a46',.31,18);
    s.tube(balcony,1.149,.298,0,.051,.02,s.lamp('#ffcd84',1.06));
    s.light(balcony,1.149,.274,.039,.41,.41,'#ffd9a1',.264);
  }
  for(const x of [-1.794,-.484,1.711]){
    s.tube(balcony,x,.047,-.045,.055,.091,cushion,1.12,12);
    for(let i=0;i<7;i++){
      const a=i*2.39,leaf=s.ball(balcony,x+.03*Math.sin(a),.105+i*.009,-.045+.03*Math.cos(a),.05,i%2?'#405e30':'#749347');
      leaf.scale.set(.022,.08,.019);leaf.rotation.order='YXZ';leaf.rotation.y=a;leaf.rotation.x=.842;
    }
  }
}

function windowPaint(s:Workshop,id:string,sequence:number){
  const colors=['#ffc47f','#ffe0b7','#ffc674','#ffe4c7','#faaf68'];
  const windows=colors.map((color,n)=>{
    const mat=s.material('model-window/'+id+'/'+n,()=>new MeshStandardMaterial({
      color:'#172e3c',metalness:.39,roughness:.27,emissive:color,emissiveIntensity:0,
    })) as MeshStandardMaterial;
    s.animatedPaint.add(mat);
    return mat;
  });
  // Expose an independent bank at each step of the light switch.
  s.turns.push(()=>{
    const t=Math.min(1,-Math.log(Math.max(.001,1-s.action(id)))/6.7);
    windows.forEach((m,k)=>{
      m.emissiveIntensity=.018+.767*Math.min(1,Math.max(0,(t-.057-.149*((k+sequence)%5))*16));
    });
  });
  return windows;
}

function houseModels(s:Workshop,p:Group,architect:boolean){
  const id=architect?'f5-arquitectos':'quality-homes';
  const base=s.group(p,-.39,0,.4);
  base.rotation.y=architect?-.167:.159;
  const windows=windowPaint(s,id,architect?1:0);
  const glass=s.metal('#183745',.18);
  const stone=architect?'#f0ede6':'#fff7e8';
  const door=s.metal('#ab5930',.46);
  const rnd=randomSequence(221);
  const grass=s.material('model-grounds',()=>new MeshStandardMaterial({
    map:s.texture('model-grounds',512,256,ctx=>{
      ctx.fillStyle='#74855a';
      ctx.fillRect(0,0,512,256);
      for(let j=0;j<39000;j++){
        ctx.fillStyle=j%2?'#45664699':'#cad88a77';
        ctx.fillRect(512*rnd(),256*rnd(),1.15,.84+rnd()*1.7);
      }
    }),roughness:.91,
  }));
  s.animatedPaint.add(grass);
  s.shadow(base,0,.018,0,9.7,5.75);
  s.box(base,0,.393,0,4.31,.779,1.658,night,.03);
  s.box(base,0,.742,0,5.08,.136,2.4,s.metal('#a2abab',.25),.025);
  s.box(base,0,.822,0,5.28,.092,2.644,stone,.026);
  s.box(base,0,.866,0,5.11,.041,2.52,grass);
  s.box(base,0,.679,1.04,4.953,.026,.072,s.lamp('#ffe4bb',1.22));
  s.box(base,0,.36,.842,3.994,.525,.036,architect?'#d7d4cb':'#004759',.027);
  const logoHeight=.331;
  workshopMark(s,base,0,.36,.865,logoHeight*(architect?3.59:6.16),logoHeight,id);
  const model=s.group(base,0,.896,-.22);
  for(const x of [-2.26,2.27]){
    for(let i=0;i<4;i++){
      const tree=s.group(model,x+(i%2?.084:0),0,i*.455-.872);
      s.tube(tree,0,.157,0,.016,.316,'#704328',.68);
      for(let b=0;b<17;b++){
        const a=b*2.39,grow=.114*rnd(),h=.18+rnd()*.244;
        const bush=s.ball(tree,Math.sin(a)*grow,h,Math.cos(a)*grow,.093+rnd()*.028,['#425835','#49623b','#647a41','#526b33'][b%4],true);
        bush.scale.y=.103+rnd()*.103;
        bush.rotation.z=rnd()*2.148;
      }
      s.shadow(tree,0,.003,0,.65,.637);
    }
  }
  if(architect){
    // Two projecting white slabs and burnt orange infill, after the F5 project in the photograph.
    for(const level of [0,1]){
      const layer=s.group(model);
      s.box(layer,0,.267,-.216,3.49,.517,1.026,night);
      s.box(layer,.046,.314,.361,3.5,.57,.031,glass);
      terraceFurniture(s,layer,level);
      s.box(layer,1.925,.28,-.056,.168,.578,1.642,stone);
      s.box(layer,-1.917,.28,-.266,.128,.578,1.221,stone);
      for(let k=0;k<8;k++)s.box(layer,-1.838,.04+k*.066,.445,.11,.015,.015,onyx);
      for(const sign of [-1,1]){
        s.box(layer,sign*1.786,.284,-.15,.049,.574,1.254,glass);
        s.box(layer,sign*1.817,.289,.28,.05,.566,.305,door);
        s.box(layer,sign*1.975,.279,.56,.052,.571,.054,stone);
      }
      for(let j=0;j<12;j++){
        const x=-1.67+j*.309;
        s.box(layer,x,.28,.387,.019,.545,.034,onyx);
        if((level?[1,4,7]:[0,4,8]).includes(j)){
          s.box(layer,x+.136,.274,.399,.282,.548,.091,door);
          s.box(layer,x+.136,.197,.446,.275,.005,.006,'#774128');
        }else if(j!==11){
          s.box(layer,x+.15,.29,.379,.261,.506,.019,windows[(level+j)%5]);
          if(j%3!==0){
            s.box(layer,x+.15,.393,.392,.264,.017,.02,onyx);
            s.box(layer,x+.15,.187,.392,.014,.366,.02,onyx);
          }
          if(j===3||j===9){
            for(let k=0;k<3;k++)s.box(layer,x+.034+k*.017,.284,.41,.014,.509,.019,k%2?'#bdae8f':'#e0d1b3');
          }
        }
        if(j===1||j===8)s.box(layer,x+.127,.482,.398,.222,.022,.038,s.lamp('#fcd5a5',1.25));
      }
      s.box(layer,0,.666,-.056,4.042,.193,1.642,stone,.01);
      s.box(layer,0,.763,-.07,3.871,.022,1.505,'#cecdb9');
      s.box(layer,0,.568,.645,3.77,.018,.036,s.lamp('#ffdda4'));
      if(level===1){
        const shield=s.material('terrace-glass',()=>new MeshStandardMaterial({
          color:'#a1b9c9',roughness:.176,metalness:.28,opacity:.31,transparent:true,depthWrite:false,
        }));
        s.box(layer,.033,.112,.719,3.601,.21,.012,shield);
        for(let a=0;a<6;a++)s.box(layer,.033-1.785+a*.714,.113,.719,.009,.221,.011,steel);
        s.box(layer,.033,.222,.719,3.614,.009,.015,steel);
        s.box(layer,1.119,.815,-.21,.85,.153,.54,stone);
      }
      s.animate(layer,t=>{
        const apart=s.action(id);
        layer.position.y=level*(.771+.465*apart)+apart*.016*Math.sin(t*1.51+level);
        layer.position.x=(level?1:-1)*.063*apart;
        layer.rotation.y=(level?1:-1)*apart*.062;
      });
    }
    // Pale stone garden terrace, the lawn and vertical timber slats from the built house.
    s.box(model,0,.008,.681,4.082,.031,.61,'#bfbaa6');
    for(let n=0;n<6;n++)s.box(model,1.2+n*.141,.027,1.021,.131,.017,.266,'#bbb69e');
    s.shadow(model,0,.017,.22,4.201,1.926,.61);
  } else {
    // Wrapping white bands, recesses and roof terrace based on Edificio Q Cinco.
    for(let i=0;i<5;i++){
      const layer=s.group(model,0,i*.345,0);
      if(i===4)layer.scale.set(.74,1,.85);
      s.box(layer,0,.16,-.02,3.349,.32,1.34,'#1b2b31');
      for(const sign of [-1,1]){
        s.box(layer,sign*1.69,.16,-.02,.024,.313,1.288,glass);
        for(let n=0;n<3;n++)s.box(layer,sign*1.702,.159,-.52+n*.52,.056,.321,.046,stone);
        if(i!==0) s.box(layer,sign*1.9,.116,-.081,.044,.099,1.73,onyx);
      }
      for(let n=0;n<11;n++){
        const x=-1.55+n*.307;
        const variation=(n+2*i)%5;
        const closed=(n*17+i*7)%7===0;
        s.box(layer,x,.168,.657,.294,.265,.025,closed?glass:windows[variation]);
        s.box(layer,x-.151,.181,.694,.016,.32,.076,(n+i)%3?onyx:stone);
        if(variation===1||n===4)s.box(layer,x,.142,.675,.01,.284,.01,onyx);
        if((n+i)%6===1||closed){
          const height=closed?.196:.067;
          s.box(layer,x,.244-height/2,.683,.286,height,.017,'#9b9180');
          for(let m=0;m<(closed?6:2);m++)s.box(layer,x,.231-m*.032,.699,.284,.011,.014,'#dfd0bc');
        }else if(n%2){
          for(let m=0;m<3;m++)s.box(layer,x+.062+m*.027,.158,.685,.027,.221,.028,m===1?'#c2af8e':'#f2dfbe');
        }
        if(i>0&&n%4===0){
          s.box(layer,x,.062,.754,.201,.065,.09,'#f3edde');
          for(let k=0;k<8;k++){
            const sprig=s.ball(layer,x+(.086-k*.022),.106,.755,.028,k%2?'#627c31':'#2e5635',true);
            sprig.scale.y=.035+rnd()*.041; sprig.rotation.z=rnd();
          }
        }
      }
      s.box(layer,0,.31,-.021,3.934,.122,1.761,stone,.01);
      s.box(layer,0,.248,.801,3.898,.023,.032,onyx);
      if(i>0){
        s.box(layer,0,.127,.802,3.791,.012,.014,onyx);
        s.box(layer,0,.076,.809,3.843,.063,.029,stone);
        for(let l=0;l<3;l++){
          const x=-1.227+l*1.229;
          s.tube(layer,x,.078,.738,.011,.094,steel);
          s.tube(layer,x,.125,.738,.069,.008,'#776552');
        }
        for(let n=0;n<6;n++)s.box(layer,n*.747-1.869,.076,.805,.009,.108,.011,onyx);
      }
    }
    // The white garden wall running into the louvred entry gate of Q Cinco.
    s.box(model,1.016,.087,1.004,2.185,.177,.083,stone);
    for(let n=0;n<5;n++)s.box(model,1.016,.191+n*.017,1.009,2.191,.012,.062,'#466268');
    for(let n=0;n<6;n++)s.box(model,-1.98+n*.149,.114,1.014,.016,.227,.028,onyx);
    for(const x of [-1.988,-1.234,-.113]){
      s.box(model,x,.12,1.023,.049,.245,.054,stone);
      s.box(model,x,.255,1.023,.051,.035,.057,s.lamp('#ffedc8'));
    }
    for(let n=0;n<8;n++)s.box(model,n*.229-1.979,.008,1.161,.221,.022,.417,'#b4b1a9');
    s.box(model,1.266,.057,1.218,1.574,.11,.327,stone);
    for(let i=0;i<7;i++)s.ball(model,.621+.212*i,.13,1.218,.117,i%2?'#43714c':'#2e5e3d');
    s.shadow(model,0,.022,.42,4.401,1.9,.61);
  }
  housePlant(s,p,-3.695,.32,1.63);
  // Scale drawings and three rolled plans on display.
  const table=s.group(p,2.653,0,-1.62);table.rotation.y=-.48;
  for(const x of [-.786,.786]){
    s.box(table,x,.458,0,.032,.916,.74,night);
    s.box(table,x,.042,0,.098,.069,.842,night);
  }
  s.box(table,0,.94,0,1.925,.082,.891,wood,.017);
  for(let n=0;n<3;n++){
    const roll=s.tube(table,.282,1.063+(n===2?.106:0),n===2?.01:n*.17-.08,.074,1.191,porcelain,1,16);roll.rotation.z=Math.PI/2;
    const strap=s.tube(table,.187,1.063+(n===2?.106:0),n===2?.01:n*.17-.08,.076,.049,onyx);strap.rotation.z=Math.PI/2;
  }
  for(const side of [-1,1]) {
    s.box(p,side*3.746,1.66,-1.85,.776,2.158,.048,stone);
    for(let n=0;n<5;n++)s.box(p,side*3.746,1.03+n*.33,-1.82,.645,.022,.015,onyx);
    for(let n=0;n<3;n++)s.box(p,side*3.749+(-1+n)*.297,1.703,-1.826,.02,1.337,.02,onyx);
    s.box(p,side*3.74,2.561,-1.823,.631,.027,.02,s.lamp('#ffd8a4',1.56));
  }
}

const PI=Math.PI;

function fruitGeometry(segments:number){
  // A shallow stem recess and wider shoulders keep the oranges distinct from balls.
  const radii=[[0,-.876],[.276,-.934],[.617,-.806],[.913,-.468],[1,-.078],[.976,.332],[.793,.685],[.456,.896],[.166,.89],[0,.772]];
  return new LatheGeometry(radii.map(([x,y])=>new Vector2(x,y)),segments);
}

function crates(s:Workshop){
  const random=randomSequence(384);
  const map=s.texture('orchard/crate',512,80,ctx=>{
    ctx.fillStyle='#bd8254';ctx.fillRect(0,0,512,80);
    for(let i=0;i<224;i++){
      const start=random()*512,at=random()*80;
      ctx.strokeStyle=i%2?'#7b542740':'#f4df9b39';ctx.lineWidth=random()*1.362+.111;
      ctx.beginPath();ctx.moveTo(start-161,at);
      ctx.bezierCurveTo(start-57,at+8*random(),start+60,at-6*random(),start+167,at+random()*1.8);
      ctx.stroke();
    }
    for(const x of [37,475])for(const y of [22,59]){
      ctx.fillStyle='#5e4936';ctx.beginPath();ctx.arc(x,y,3.25,0,PI*2);ctx.fill();
      ctx.fillStyle='#ad9e8d';ctx.beginPath();ctx.arc(x,y-1,2.25,0,PI*2);ctx.fill();
    }
  });
  const mat=s.material('orchard/boards',()=>new MeshStandardMaterial({map,roughness:.753,bumpMap:map,bumpScale:.0013}));
  s.animatedPaint.add(mat);return mat;
}

function fruitShop(s:Workshop,p:Group){
  const random=randomSequence(72),metal=s.metal('#afbdc1',.21);
  const crateColors=['#9d5a30','#b97c46','#c9935b','#d4a671'];
  const board=crates(s);
  const walnut='#765038';
  const grain=s.texture('citrus/peel',256,256,ctx=>{
    ctx.fillStyle='#ff8927';ctx.fillRect(0,0,256,256);
    for(let i=0;i<6900;i++){
      ctx.fillStyle=i%2?'#b24b1829':'#ffce6580';
      const x=random()*256,y=random()*256;
      ctx.fillRect(x,y,random()*2.13,random()*1.75);
    }
  });
  const citrus=s.material('citrus/rind',()=>new MeshStandardMaterial({map:grain,roughness:.71,bumpMap:grain,bumpScale:.0018}));
  s.animatedPaint.add(citrus);
  const orange=(frame:Group,x:number,y:number,z:number,r:number,type=0)=>{
    const coat=type===0?citrus:['#de5c21','#e34a28','#ffd02f','#95bd42'][type%4];
    const fruit=s.mesh(frame,s.geometry('fruit/lathe',()=>fruitGeometry(11)),coat,x,y,z);
    fruit.scale.setScalar(r);
    fruit.rotation.z=(random()-.5)*.371;
    fruit.rotation.y=random()*PI;
    fruit.scale.y*=.95+random()*.107;
    if(type===2)fruit.scale.x*=1.23;
    if(random()>.42) {
      const leaf=s.ball(frame,x+.01,y+r*.96,z,.045,'#435f2e',true);
      leaf.scale.set(.067,.017,.029);leaf.rotation.z=random()*.48;leaf.rotation.y=random()*3.14;
    }
  };
  // Orchard crates, open between the boards. A mix of fruit sizes avoids perfect rows.
  function basket(x:number,y:number,z:number,angle:number,fruitId:number) {
    const unit=s.group(p,x,y,z);
    unit.rotation.y=angle;
    s.box(unit,0,.098,0,1.173,.179,.78,walnut);
    for(const dir of [-1,1]){
      for(let j=0;j<3;j++){
        s.box(unit,0,.077+j*.138,dir*.423,1.219,.108,.034,board);
        s.box(unit,dir*.581,.077+j*.138,0,.055,.108,.821,wood);
      }
      for(const row of [-1,1]) {
        s.box(unit,dir*.554,.209,row*.381,.064,.434,.06,walnut);
        s.box(unit,dir*.519,.347,row*.443,.019,.016,.009,steel);
      }
    }
    const group=s.group(unit);
    for(let a=0;a<6;a++)for(let b=0;b<4;b++){
      const high=a>0&&a<5&&b>0&&b<3;
      orange(group,(a-2.5)*.178+random()*.018,.366+random()*.02,(b-1.5)*.18,.093+random()*.008,fruitId);
      if(high)orange(group,(a-2.46)*.181,.523+random()*.027,(b-1.5)*.194,.098,fruitId);
    }
    if(fruitId===0){
      s.box(unit,0,.223,.45,.561,.226,.016,porcelain,.04);
      workshopMark(s,unit,0,.224,.461,.529,.167,'megias-frutas');
    }
    s.shadow(unit,0,.012,0,2.38,1.632);
  }
  for(const [x,z] of [[-2.951,.145],[2.124,.197]]){
    const stall=s.group(p,x,0,z);
    s.box(stall,0,.217,.092,2.568,.411,1.683,walnut);
    s.box(stall,0,.523,.092,2.661,.19,1.711,wood);
    s.box(stall,0,.856,-.321,2.562,.55,.851,walnut);
    s.box(stall,0,1.176,-.32,2.602,.119,.931,wood);
    s.box(stall,0,1.172,-.836,2.56,1.428,.122,walnut);
    s.box(stall,0,1.864,-.866,2.718,.108,.24,wood);
    for(let h=0;h<3;h++)s.box(stall,0,.152+.095*h,.945,2.589,.068,.024,wood);
    for(let m=0;m<2;m++){
      const left=x-.646+m*1.292;
      basket(left,.614,z+.484,random()*.053,(m+(x>0?1:0))%4);
      basket(left,1.237,z-.371,random()*.033,(m+(x>0?2:3))%4);
    }
    s.shadow(stall,0,.016,.148,4.427,3.257);
    // Handwritten blackboards behind each crate.
    for(const d of [-.65,.65]){
      const tag=s.group(stall,d,2.065,-.856);
      s.box(tag,0,0,0,1.067,.486,.086,wood,.028);
      s.box(tag,0,0,.044,.968,.395,.017,'#1c2a22');
      s.text(tag,0,0,.059,.835,.249,x<0?(d<0?'Manzana':'Naranja'):(d<0?'Limón':'Manzana'),porcelain,'italic 104px Georgia');
    }
  }
  const stand=s.group(p,-.43,0,1.043);
  s.shadow(stand,0,.016,0,3.276,2.572);
  s.box(stand,0,.391,0,2.117,.771,1.135,walnut,.015);
  for(let n=0;n<10;n++)s.box(stand,-.949+n*.211,.385,.562,.189,.725,.052,crateColors[n%4],.01);
  s.box(stand,0,.793,0,2.266,.128,1.296,wood,.033);
  s.box(stand,0,.392,.608,1.743,.602,.062,'#fff6df',.04);
  workshopMark(s,stand,0,.393,.642,1.683,.534,'megias-frutas');
  // Counter scale in powder-coated steel with moving needle and brushed metal pan.
  const scales=s.group(stand,0,.858,0);
  scales.rotation.y=.108;
  s.box(scales,0,.059,0,.948,.119,.756,'#20423c',.037);
  s.tube(scales,0,.312,0,.381,.489,'#435d51',.69,32);
  s.tube(scales,0,.392,.23,.356,.253,metal,1,32).rotation.x=Math.PI/2;
  s.tube(scales,0,.392,.367,.321,.023,porcelain,1,32).rotation.x=Math.PI/2;
  s.ring(scales,0,.392,.384,.319,.047,steel);
  const dial=s.group(scales,0,.392,.391);
  for(let i=-16;i<=16;i++){
    const theta=i*.159;
    s.box(dial,.265*Math.sin(theta),.265*Math.cos(theta),0,.009,i%4?.037:.068,.011,night).rotation.z=-theta;
  }
  s.text(dial,0,-.159,.01,.156,.078,'kg',night);
  const scale=s.material('dial/numerals',()=>new MeshBasicMaterial({
    transparent:true,depthWrite:false,alphaTest:.1,
    map:s.texture('dial/numerals',512,512,c=>{
      c.textBaseline='middle';c.textAlign='center';c.font='700 36px Arial';c.fillStyle='#192832';
      for(let j=0;j<9;j++){
        const a=(j-4)*.636;
        if(j%2===0)c.fillText(String(j/4).replace('.',','),256+161*Math.sin(a),256-161*Math.cos(a));
      }
    }),
  }));
  panel(s,dial,0,0,.011,.605,.605,scale);
  const pivot=s.group(dial,0,0,.026);
  s.box(pivot,0,.092,0,.015,.327,.019,'#cd3019');
  s.tube(pivot,0,0,0,.039,.043,night).rotation.x=Math.PI/2;
  const pan=s.group(scales);
  s.tube(pan,0,.661,0,.092,.331,metal);
  s.tube(pan,0,.842,0,.246,.13,metal,2.022,32);
  s.ring(pan,0,.916,0,.5,.026,steel).rotation.x=Math.PI/2;
  // Eight oranges roll down a pair of steel rails. A retaining gate rises, then the
  // pan and needle respond only to landed fruit. The sequence can reverse mid-roll.
  const railStart=new Vector3(-2.212,1.719,-.658);
  const railEnd=new Vector3(-.413,1.183,-.182);
  const cradle=s.group(scales);
  const along=(f:number)=>railStart.clone().lerp(railEnd,f);
  const level=(d:number)=>[d*-.012,-.076,d*.054];
  for(const d of [-1,1]){
    const a=along(0).add(new Vector3(...level(d))),b=along(1).add(new Vector3(...level(d)));
    s.pole(cradle,a.toArray(),b.toArray(),.015,metal,12);
    s.pole(cradle,[a.x,a.y+.081,a.z+.051*d],[b.x,b.y+.081,b.z+.051*d],.008,metal);
  }
  for(const n of [0,.38,.77,1]){
    const {x,y,z}=along(n);
    s.pole(cradle,[x-.02,y-.091,z+.103],[x+.02,y-.091,z-.103],.014,metal);
    if(n===0||n===.77){
      const floor=n===0?.391:0;
      s.tube(cradle,x,(y-.091+floor)/2,z,.028,y-.091-floor,metal);
      s.tube(cradle,x,floor+.015,z,.073,.028,onyx);
    }
  }
  const flap=s.group(cradle,railEnd.x-.019,railEnd.y-.091,railEnd.z);
  s.box(flap,0,.108,0,.021,.192,.204,metal,.038);
  s.tube(flap,0,0,0,.024,.319,night).rotation.x=PI/2;
  s.batch.add(flap);
  const fruitMesh=new InstancedMesh(s.geometry('fruit/round',()=>fruitGeometry(22)),citrus,8);
  fruitMesh.castShadow=fruitMesh.receiveShadow=true;
  const green=s.material('citrus/leaf',()=>new MeshStandardMaterial({color:'#3e6630'}));
  const tops=new InstancedMesh(s.geometry('leaf',()=>new IcosahedronGeometry(1,0)),green,8);
  const orchard=s.group(scales);
  s.external.add(orchard);
  orchard.add(fruitMesh,tops);
  fruitMesh.frustumCulled=tops.frustumCulled=false;
  const motions=Array.from({length:8},(_,i)=>{
    const x=i<6?(i%3-1)*.207:(i-6.5)*.204;
    const z=i<6?(i<3?-.104:.108):0;
    const y=i<6?1.014:1.168;
    return {start:.91-.108*i,end:new Vector3(x,y,z),radius:.099+random()*.007,spin:random()*PI};
  });
  let time=0,last=0,previous=0,up=false;
  const sphere=new Object3D(),leaf=new Object3D();
  leaf.position.set(.137,1,.04);
  leaf.scale.set(.467,.119,.291);
  sphere.add(leaf);
  s.turns.push(t=>{
    const power=s.action('megias-frutas');
    if(power!==previous||power===0||power===1)up=power>previous||power===1;
    const dt=Math.max(0,Math.min(.075,t-last));last=t;previous=power;
    if((time>=1&&up)||(time<=0&&!up&&fruitMesh.userData.started))return;
    fruitMesh.userData.started=true;
    time=Math.max(0,Math.min(1,time+(up?1:-1)*dt*.526));
    const gate=Math.min(1,time/.093);
    flap.rotation.z=-gate*1.74;
    const roll=Math.max(0,time-.064);
    const travel=1.813*roll*roll;
    let load=0,impact=0;
    for(const path of motions){
      const age=Math.max(0,roll-Math.sqrt((1-path.start)/1.813));
      load+=Math.min(1,Math.max(0,(age/.117-.841)/.159));
    }
    for(let i=0;i<8;i++){
      const path=motions[i];
      const at=Math.min(1,path.start+travel);
      const age=Math.max(0,roll-Math.sqrt((1-path.start)/1.813));
      const fall=Math.min(1,age/.117);
      sphere.position.lerpVectors(railStart,railEnd,at).lerp(path.end,fall);
      sphere.position.y+=fall*(1-fall)*.166;
      const weight=Math.min(1,Math.max(0,(fall-.841)/.159));
      if(weight>0){
        const vibrate=Math.max(0,age-.109)*1.9;
        sphere.position.y+=Math.abs(Math.sin(vibrate*22))*.043*Math.exp(-vibrate*11);
        sphere.position.y-=.065*load/8;
        impact+=Math.sin(vibrate*27)*Math.exp(-vibrate*13);
      }
      sphere.scale.setScalar(path.radius);
      sphere.rotation.set(path.spin+at*3,.318,path.spin-(at-path.start)*18-fall*3);
      sphere.updateMatrixWorld(true);
      fruitMesh.setMatrixAt(i,sphere.matrixWorld);
      tops.setMatrixAt(i,leaf.matrixWorld);
    }
    fruitMesh.instanceMatrix.needsUpdate=tops.instanceMatrix.needsUpdate=true;
    pan.position.y=-.065*load/8-.008*impact;
    pivot.rotation.z=2.544-4.067*load/8-.155*impact;
  });
  s.batch.add(pan);s.batch.add(pivot);
  // Two enamel pendant lamps over the weighing station.
  for(const x of [-1.469,.573]){
    s.tube(p,x,3.051,.66,.013,.436,night);
    s.tube(p,x,2.833,.66,.079,.114,metal);
    s.tube(p,x,2.737,.66,.261,.151,'#175039',.302,24);
    s.tube(p,x,2.652,.66,.238,.024,s.lamp('#ffe4ad',1.488),1,24);
    s.light(p,x,2.594,.66,.736,.412,'#ffb266',.372);
    s.light(p,x,1.889,.66,1.864,.709,'#ffde9e',.184,'floor');
  }
}

function sportsShop(s:Workshop,p:Group){
  const silver=s.metal(steel),orange='#e06514';
  const base=s.group(p,-.496,0,.4);
  // One three-point bay, with two racks of boxed shoes behind it.
  s.box(base,0,.033,0,6.52,.066,3.456,wood,.013);
  const woodRandom=randomSequence(84);
  for(let n=0;n<27;n++){
    const plankColors=['#c99258','#d7af71','#d9ac71','#c79055','#c39660','#d7a860'];
    s.box(base,0,.077,n*.126-1.644,6.43,.017,.124,plankColors[Math.floor(woodRandom()*plankColors.length)]);
  }
  for(const a of [-1,1]) {
    s.box(base,0,.088,a*1.551,6.18,.007,.049,porcelain);
    s.box(base,a*3.085,.087,0,.051,.007,3.103,porcelain);
  }
  s.box(base,1.739,.091,0,2.638,.012,1.684,'#b74528');
  for(const a of [-1,1])s.box(base,1.738,.1,a*.841,2.656,.01,.042,porcelain);
  s.box(base,.406,.095,0,.051,.016,1.711,porcelain);
  s.ring(base,.391,.108,0,.792,.016,porcelain).rotation.x=-Math.PI*.5;
  for(const a of [-1,1]){
    const rack=s.group(base,a*2.965-.121,0,-1.7);
    rack.rotation.y=-a*.4;
    s.box(rack,0,1.34,0,1.684,2.68,.164,onyx,.017);
    for(let i=0;i<5;i++){
      s.box(rack,0,.211+i*.511,.221,1.711,.048,.671,silver);
      s.box(rack,0,.222+i*.511,.557,1.643,.014,.017,s.lamp('#c7f5ff',1.51));
      for(let j=0;j<3;j++){
        const color=[orange,'#e1e4dd','#b73527','#285ead',night][(j*2+i)%5];
        for(let l=0;l<2;l++){
          const box=s.group(rack,(j-1)*.52,.351+i*.511+.209*l,.283);
          box.rotation.y=woodRandom()*.07;
          s.box(box,0,0,0,.493,.194,.396,color,.025);
          s.box(box,0,.079,0,.513,.047,.415,color,.015);
          s.box(box,-.101,-.008,.204,.155,.066,.01,porcelain);
          s.box(box,-.104,-.014,.21,.115,.014,.003,night);
        }
      }
    }
    s.box(rack,0,2.617,.07,1.715,.049,.691,night);
  }
  const stand=s.group(base,-1.284,.09,0);
  s.shadow(stand,0,.014,0,3.78,1.94);
  s.tube(stand,0,.308,0,.85,.61,onyx,1,44);
  s.tube(stand,0,.628,0,.883,.062,s.lamp('#c2fdfb',1.5),1,44);
  s.tube(stand,0,.679,0,.896,.06,silver,1,44);
  s.box(stand,0,.335,.861,1.013,.61,.079,'#fbfbf6',.054);
  workshopMark(s,stand,0,.335,.905,.814,.526,'zonasport');
  const turntable=s.group(stand,0,1.173,0);
  s.external.add(turntable);
  let requested=false;
  s.turns.push(t=>{
    turntable.position.y=1.192+Math.sin(t*1.54)*.058;
    turntable.rotation.y=Math.sin(t*.68)*.59+.147;
    turntable.rotation.z=-.143;
    if(requested)return;
    for(let node:Group['parent']=turntable;node;node=node.parent) if(!node.visible)return;
    requested=true;
    void import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>{
      if(s.disposed)return;
      new GLTFLoader().load('/district/details/asics.glb',gltf=>{
        const shoe=gltf.scene;
        const bounds=new Box3().setFromObject(shoe);
        const size=bounds.getSize(new Vector3());
        const center=bounds.getCenter(new Vector3());
        const adjust=2.245/Math.max(size.x,size.y,size.z);
        const object=new Group();object.add(shoe);
        object.scale.setScalar(adjust);object.position.copy(center).multiplyScalar(-adjust);
        const dispose=()=>shoe.traverse(item=>{
          if(!(item instanceof Mesh))return;
          item.geometry.dispose();
          for(const mat of Array.isArray(item.material)?item.material:[item.material]){
            mat.map?.dispose();
            mat.dispose();
          }
        });
        if(s.disposed){dispose();return}
        s.onDispose.add(dispose);
        turntable.add(object);
      },undefined,()=>{turntable.visible=false});
    }).catch(()=>{turntable.visible=false});
  });
  const basket=s.group(base,1.566,.09,-.396);
  s.shadow(basket,0,.012,-.441,1.631,1.331);
  s.box(basket,0,.117,-.649,.957,.213,.84,onyx,.078);
  s.tube(basket,0,1.264,-.664,.074,2.534,silver);
  for(const k of [-1,1])s.pole(basket,[0,1.247,-.679],[.554*k,2.281,-.533],.029,silver);
  s.box(basket,0,2.388,-.543,1.963,1.165,.124,porcelain,.032);
  s.box(basket,0,2.393,-.473,1.842,1.042,.037,night);
  s.box(basket,0,2.392,-.443,1.783,.99,.032,porcelain);
  s.box(basket,0,2.292,-.414,.888,.556,.045,'#d44024');
  s.box(basket,0,2.293,-.388,.798,.473,.012,porcelain);
  s.box(basket,0,2.06,-.362,.226,.134,.233,'#a13c22');
  s.ring(basket,0,2.087,.108,.445,.068,'#de3916').rotation.x=-Math.PI/2;
  const net=s.group(basket,0,2.079,.108);
  for(let i=0;i<14;i++){
    const a=2*Math.PI*i/14;
    for(const dir of [-1,1]){
      s.pole(net,[.441*Math.cos(a),0,.441*Math.sin(a)],[.248*Math.cos(a+dir*.61),-.388,.248*Math.sin(a+dir*.61)],.011,porcelain,6);
      s.pole(net,[.248*Math.cos(a+dir*.61),-.388,.248*Math.sin(a+dir*.61)],[.239*Math.cos(a),-.598,.239*Math.sin(a)],.008,porcelain,6);
    }
  }
  const ball=s.group(base,.104,.342,1.013);
  const surface=s.material('basketball/pebble',()=>{
    const skin=s.texture('basketball/skin',512,256,ctx=>{
      ctx.fillStyle='#ca5820';
      ctx.fillRect(0,0,512,256);
      for(let j=0;j<68;j++)for(let k=0;k<129;k++){
        ctx.fillStyle=j%3?'#98370f80':'#f3844395';
        ctx.beginPath();ctx.arc(k*4+(j%2)*2,j*3.92,1.47,0,PI*2);ctx.fill();
      }
    });
    return new MeshStandardMaterial({map:skin,bumpMap:skin,bumpScale:.0018,roughness:.736});
  });
  s.animatedPaint.add(surface);
  s.mesh(ball,s.geometry('basketball',()=>new SphereGeometry(ballRadius,38,21)),surface,0,0,0);
  s.ring(ball,0,0,0,ballRadius-.002,.026,night);
  s.ring(ball,0,0,0,ballRadius-.002,.021,night).rotation.x=PI/2;
  for(const dir of [-1,1])s.ring(ball,dir*.15,0,0,.172,.028,night).rotation.y=PI/2;
  const shadow=s.group(base,0,.107,1);
  s.shadow(shadow,0,.006,0,.96,.72);
  const scored=s.group(basket,-.667,2.764,-.394);
  s.box(basket,-.667,2.764,-.411,.367,.216,.036,night,.036);
  s.text(scored,0,0,.003,.311,.193,'02','#ff6942','900 128px monospace');
  s.light(scored,0,0,.014,.61,.364,'#ff815e',.404);
  s.batch.add(scored);
  s.batch.add(shadow);
  s.batch.add(net);
  let started=-1,recovery=-1,previous=0,wantsShot=false;
  s.animate(ball,t=>{
    const power=s.action('zonasport');
    if(power!==previous||power===0||power===1)wantsShot=power>previous||power===1;
    previous=power;
    if(wantsShot&&started<0)started=t;
    const age=started<0?0:Math.min(5,t-started);
    if(!wantsShot&&started>=0&&age>=groundTime+.63&&recovery<0)recovery=t;
    const sample=ballAt(age);
    const back=recovery<0?0:Math.min(1,Math.max(0,(t-recovery)/.643));
    const u=back*back*(3-2*back);
    ball.position.set(sample.x*(1-u)+.103*u,sample.y*(1-u)+.345*u,sample.z*(1-u)+1.012*u);
    ball.rotation.z=sample.roll+u*9.232;
    ball.rotation.x=Math.min(1,age)*.837*(1-u);
    scored.visible=age>=shotTime+.137&&u<.72;
    const stretch=sample.stretch;
    net.scale.set(1+.212*stretch,1+.271*stretch,1+.212*stretch);
    net.rotation.z=.173*stretch;
    net.rotation.x=.114*stretch;
    shadow.position.set(ball.position.x,.105,ball.position.z);
    shadow.scale.setScalar(1+sample.y*.261);
    if(back>=1){started=-1;recovery=-1}
  });
}

export function commercial(s:Workshop,p:Group,id:string){
  const display=s.group(p);
  display.name='interior/'+id;
  if(id==='autoescuela-agora')drivingSchool(s,display);
  if(id==='f5-arquitectos'||id==='quality-homes')houseModels(s,display,id==='f5-arquitectos');
  if(id==='megias-frutas')fruitShop(s,display);
  if(id==='gonzalez-del-viejo')hardware(s,display);
  if(id==='05-maquinaria')machinery(s,display);
  if(id==='zonasport')sportsShop(s,display);
}
