import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, ivory, umber } from './interiors-shared';
import { randomSequence } from './street';
import { MeshBasicMaterial } from 'three';
import { plane } from './surfaces';

const timber='#a37950',oak='#cea56e', green='#355840';
const binders=['#a34639','#48695e','#244461','#d5a846','#f3d9bd','#755b4c'];
const {PI,sin,cos}=Math;

function board(s:Workshop,p:Group){
  const holder=new Joinery(s,'easel');
  for(const d of [-1,1]){
    const x=1.928*d;
    holder.block([x,.11,0],[.093,.081,1.187],green,holder.brass);
    holder.block([x,1.327,0],[.098,2.411,.097],green,holder.brass);
    holder.pipe([x,1.843,0],.065,.31,chrome,holder.brass,[0,0,PI*.5]);
    for(const z of [-.511,.511]){
      holder.pipe([x,.072,z],.077,.059,black,holder.matte,[0,0,PI*.5]);
      holder.pipe([x+d*.033,.072,z],.038,.016,chrome,holder.brass,[0,0,PI*.5]);
    }
    holder.line(holder.brass,[[x,.192,.421],[x,.551,.113],[x,.893,0]],.018,8,false,chrome);
  }
  holder.block([0,.561,0],[3.859,.091,.065],green);
  holder.block([0,.635,.019],[2.841,.03,.214],oak);
  holder.block([.651,.699,.027],[.279,.13,.157],umber,holder.matte,.013);
  for(let n=0;n<3;n++)holder.pipe([-.583+n*.174,.664,.025],.013,.129,['#fce5d2','#e1b356','#cfefba'][n],holder.matte,[0,0,PI*.5]);
  holder.attach(p,true);
  const chalkboard=s.group(p,0,1.84,0);
  const rim=s.metal('#bfaa8b',.469);
  s.box(chalkboard,0,0,0,3.713,1.885,.084,rim,.018);
  for(const d of [-1,1]) {
    const key='blackboard/'+d;
    const texture=s.texture(key,1024,512,ctx=>{
      const rnd=randomSequence(839+d*73);
      const gradient=ctx.createLinearGradient(0,0,1024,512);
      gradient.addColorStop(0,d===1?'#214c3f':'#163b38');
      gradient.addColorStop(1,d===1?'#102f28':'#1f4644');
      ctx.fillStyle=gradient;
      ctx.fillRect(0,0,1024,512);
      for(let i=0;i<16300;i++){
        ctx.fillStyle='rgba(180,205,192,'+rnd()*.074+')';
        ctx.fillRect(rnd()*1024,rnd()*512,1+rnd()*14,rnd()*2);
      }
      for(let i=0;i<23;i++){
        ctx.strokeStyle='#e3f7de19';ctx.lineWidth=1.5;ctx.beginPath();
        ctx.moveTo(17,19+i*21);ctx.lineTo(1007,19+i*21);ctx.stroke();
      }
      ctx.fillStyle='#ffefd2';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='italic 600 65px Georgia';
      ctx.fillText(d===1?'Colegio Santo Tomás':'El sistema solar',512,82);
      ctx.strokeStyle='#fff0ce';ctx.lineWidth=3.485;
      ctx.beginPath();ctx.moveTo(218,134);ctx.lineTo(802,134);ctx.stroke();
      if(d===1) {
        for(let i=0;i<3;i++){
          const x=201+i*311;
          ctx.font='italic 122px Georgia';ctx.fillStyle=['#ffe9a8','#cef6ee','#ffceb9'][i];ctx.fillText(['Aa','Bb','Cc'][i],x,275);
          ctx.font='italic 48px Georgia';ctx.fillText(['aula','bosque','casa'][i],x,397);
        }
      } else {
        for(let n=0;n<77;n++) {
          ctx.fillStyle='#ffffff98';ctx.fillRect(33+rnd()*958,173+rnd()*279,1+rnd()*3,1+rnd()*3);
        }
        ctx.save();ctx.translate(515,314);ctx.rotate(-.227);
        for(let i=4;i>=0;i--){
          const radius=119+i*66;
          const a=i*1.04;
          ctx.beginPath();ctx.ellipse(0,0,radius,radius*.316,0,0,2*PI);ctx.strokeStyle='#e0f8e796';ctx.stroke();
          ctx.fillStyle=['#e58057','#dee4d6','#377cb5','#d9997d','#ccae88'][i];
          ctx.beginPath();ctx.arc(cos(a)*radius,sin(a)*radius*.316,14+i*4,0,2*PI);ctx.fill();
        }
        ctx.beginPath();ctx.arc(0,0,52,0,2*PI);ctx.fillStyle='#ffd06b';ctx.fill();ctx.restore();
      }
    });
    const text=plane(s,chalkboard,0,0,.048*d,3.624,1.783,s.material(key,()=>new MeshBasicMaterial({map:texture})));
    if(d===-1)text.rotation.x=PI;
  }
  s.animate(chalkboard,()=>{chalkboard.rotation.x=PI*s.action('colegio-santo-tomas');});
}

function globe(s:Workshop,p:Group){
  const cradle=s.group(p,-2.14,.794,.697);
  const brass=s.metal('#d6a86a',.258);
  s.tube(cradle,0,.041,0,.268,.078,brass,.77);
  s.tube(cradle,0,.152,0,.048,.207,brass);
  s.ring(cradle,0,.613,0,.411,.043,brass);
  const planet=s.group(cradle,0,.613,0);
  s.ball(planet,0,0,0,.357,'#254f72');
  for(let j=0;j<8;j++){
    const circle=s.ring(planet,0,0,0,.358,.0072,brass);
    circle.rotation.y=j*.3927;
  }
  for(let j=-3;j<=3;j++){
    const y=j*.085;
    const ring=s.ring(planet,0,y,0,Math.sqrt(.358*.358-y*y),.008,brass);
    ring.rotation.x=PI*.5;
  }
  const mainlands=[[-.964,.64,.76,.481],[-.736,-.324,.413,.832],[.572,.885,.52,.33],[1.482,.582,1.348,.375],[.486,.094,.594,.823],[2.88,-.559,.54,.369]];
  const rnd=randomSequence(218);
  for(const [lon,lat,w,h] of mainlands){
    for(let i=0;i<19;i++){
      const a=lon+(rnd()-.5)*w,b=lat+(rnd()-.5)*h;
      const r=.356;
      const patch=s.ball(planet,r*sin(a)*cos(b),r*sin(b),r*cos(a)*cos(b),.053+rnd()*.025,i%2?'#b4a577':'#98ae81',true);
      patch.scale.z=.018;
      patch.rotation.set(-b,a,0,'YXZ');
    }
  }
  s.animate(planet,t=>{planet.rotation.set(0,.277*t+s.action('colegio-santo-tomas')*PI,.335,'ZXY');});
}

export function classroom(s:Workshop,p:Group){
  const art=new Joinery(s,'primary');
  const rnd=randomSequence(629);
  const easel=s.group(p,-.483,0,-1.62);easel.rotation.y=.076;
  board(s,easel);
  for(const d of [-1,1]) {
    const x=d<0?-2.136:1.04,z=d<0?.837:.588;
    art.block([x,.737,z],[1.832,.092,.846],oak,art.matte,.034);
    art.block([x,.528,z-.279],[1.643,.173,.033],green,art.brass);
    for(const dx of [-.796,.796]){
      for(const dz of [-.332,.332]){
        art.pipe([x+dx,.343,z+dz],.027,.69,green);
        art.pipe([x+dx,.029,z+dz],.033,.051,black);
      }
      art.block([x+dx,.397,z],[.037,.041,.641],green,art.brass);
    }
    s.shadow(p,x,.013,z,3.213,1.817,.748);
    for(let k=0;k<4;k++){
      const h=.808+k*.055;
      art.block([x+.449,h,z+.112],[.455,.054,.369],binders[(k+3)%6],art.matte,.007);
      art.block([x+.465,h,z+.117],[.433,.034,.374],paper);
    }
    const chair=x-.221, cz=z+.662;
    for(const u of [-.267,.267]){
      for(const v of [-.191,.191])art.pipe([chair+u,v>0?.436:.24,cz+v],.019,v>0?.869:.454,green);
      art.block([chair+u,.253,cz],[.024,.029,.383],green,art.brass);
    }
    art.block([chair,.446,cz],[.601,.062,.484],timber,art.matte,.021);
    art.block([chair,.798,cz+.199],[.592,.217,.045],oak,art.matte,.021);
    s.shadow(p,chair,.009,cz,1.093,.998);
  }
  globe(s,p);
  for(let i=-1;i<2;i++) {
    const x=.728+i*.273;
    art.block([x,.909,.599],[.255,.256,.256],binders[1+i],art.matte,.014);
    s.text(p,x,.919,.739,.219,.209,String.fromCharCode(i+66),paper,'bold 127px Georgia',true);
  }
  for(const side of [-1,1]){
    const x=side*3.501,z=-2.526;
    art.block([x,1.179,z],[1.291,2.358,.433],timber);
    art.block([x,1.196,z+.219],[1.145,2.201,.021],umber);
    for(let row=0;row<5;row++){
      const y=.134+row*.462;
      art.block([x,y,z+.25],[1.226,.036,.492],oak);
      for(let n=0;n<12;n++){
        const w=.074+rnd()*.02,h=.227+rnd()*.169;
        const xx=x-.492+n*.089;
        art.block([xx,y+.019+h/2,z+.317],[w,h,.317],binders[Math.floor(rnd()*binders.length)]);
        art.block([xx,y+h*.76,z+.482],[w*.67,.016,.015],ivory);
      }
    }
  }
  art.attach(p,true);
}

