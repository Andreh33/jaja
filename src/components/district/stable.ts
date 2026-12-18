import { AdditiveBlending, MeshBasicMaterial, ShaderMaterial, type Group } from 'three';
import { Joinery, chrome, roseGold, stock, flat } from './interiors-shared';
import { plane, finish } from './surfaces';
import { randomSequence } from './street';
import type { Workshop } from './studio';
import type { XYZ } from './vehicles-kit';

const { PI, sin, cos }=Math;
const iron='#272127', slate='#474449', maple='#8b5638', oak='#774228', ash='#bd8854';
const zAxis:XYZ=[PI/2,0,0],xAxis:XYZ=[0,0,PI/2];

/** A forward cut saddle with cantle, flaps, stitched pad, stirrup leathers and irons. */
function saddle(s:Workshop,p:Group,n:number,x:number,z:number,yaw:number) {
  const seat=new Joinery(s,'orea/saddle'+n);
  const suede=stock(s,'suede','leather'),quilt=stock(s,'cotton','linen');
  const hide=n===0?'#87442c':'#46312a',felt=n===0?'#243952':'#3e5a42';
  const base=n===0?'#633022':'#302222';
  const thread='#eeceb0';
  // A folded saddle cloth arcs over the timber stand.
  const pad=(u:number,v:number):XYZ=>{
    const a=PI*(v-.5),rib=.004*sin(u*PI*32)*sin(v*PI*19);
    const x=(u-.5)*1.116;
    return [x,1.197+.44*cos(a)+.082*x*x+rib,.332*sin(a)];
  };
  seat.patch(quilt,24,24,pad,false,felt);
  const edge=(side:number):XYZ[]=>Array.from({length:16},(_,i)=>pad(i/15,side));
  const across=(side:number):XYZ[]=>Array.from({length:12},(_,i)=>pad(side,i/11));
  seat.line(quilt,[...edge(0),...across(1).slice(1),...edge(1).reverse().slice(1),...across(0).reverse().slice(1,-1)],.014,54,true,thread);
  for(const d of [-1,1]){
    seat.block([.019,1.426,.278*d],[.842,.396,.161],base,suede,.079,[d*-.49,0,.074]);
    seat.bead([.109,1.38,d*.352],[.23,.368,.087],hide,suede,[0,-d*.134,.389]);
    seat.line(suede,[[.354,1.618,d*.283],[.281,1.442,d*.399],[.078,1.153,d*.432],[-.046,1.043,d*.389]],.04,11,false,base);
    seat.line(suede,[[-.073,1.669,.23*d],[-.15,1.44,.381*d],[-.177,1.183,.423*d],[-.234,.934,.425*d]],.019,12,false,base);
    const stirrup:XYZ[]=[[-.234,.932,d*.429],[-.326,.859,d*.432],[-.354,.705,d*.434],[-.137,.705,d*.434],[-.14,.873,d*.432]];
    seat.line(seat.brass,stirrup,.015,13,true,chrome);
    seat.block([-.238,.709,.434*d],[.241,.03,.095],slate);
    seat.trim([-.139,1.474,.374*d],.031,.006,roseGold);
    seat.bead([-.268,1.583,.244*d],[.014,.016,.017],roseGold,seat.brass);
  }
  const bowl=(u:number,v:number):XYZ=>{
    const a=(u-.5)*2,b=(v-.5)*2,span=.231-.061*a+.039*sin(a*PI);
    return [.473*a,1.669+.132*a*a-.027*a-.143*b*b+.068*a*a*b*b,span*b];
  };
  seat.patch(suede,23,17,bowl,false,hide);
  for (const d of [0,1]){
    const trim:XYZ[]=Array.from({length:11},(_,i)=>bowl(i*.1,d));
    seat.line(suede,trim,.021,21,false,base);
    seat.line(suede,trim.map(([x,y,z]):XYZ=>[x,y+.016,z]),.004,21,false,thread);
  }
  seat.bead([-.438,1.781,0],[.074,.095,.301],hide,suede);
  seat.bead([.402,1.755,0],[.086,.072,.211],hide,suede);
  seat.block([.015,1.431,0],[.836,.121,.226],maple);
  for(const d of [-1,1]){
    for(const v of [-1,1])seat.block([.312*d,.73,.147*v],[.054,1.44,.058],oak,seat.matte,.004,[v*-.164,0,0]);
    seat.block([0,.409,d*.201],[.749,.072,.057],ash);
    seat.block([d*.296,.194,0],[.081,.059,.443],oak);
  }
  const frame=seat.attach(p,true);
  frame.rotation.y=yaw;
  frame.position.set(x,0,z);
  s.shadow(p,x,.013,z,2.482,1.726,.839);
}

function flame(s:Workshop,p:Group,z:number) {
  const strength={value:0};
  const mat=s.material('orea/hearth',()=>new ShaderMaterial({
    uniforms:{age:s.time,amount:strength},transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform float age;
      uniform float amount;
      float hash(vec2 p){return fract(sin(dot(p,vec2(71.37,36.91)))*347.479);}
      float curl(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 p=coord*vec2(6.7,3.8)-vec2(age*.39,age*3.23);
        float whorl=curl(p)*.485+curl(p*2.35)*.266+curl(p*5.25)*.153+curl(p*9.39)*.096;
        float core=(coord.x-.5)*2.+.17*sin(age*4.-coord.y*6.)*coord.y;
        float focus=1.-core*core;
        float falloff=smoothstep(.0,.109,coord.y)*smoothstep(.0,.29,focus);
        float height=max(.029,.877+sin(coord.x*37.+age*2.87)*.144)*focus*amount;
        float d=height*whorl*1.35-coord.y;
        float hot=smoothstep(.0,.325,d);
        vec3 hue=mix(vec3(1.,.049,.011),vec3(1.,.458,.058),hot);
        hue=mix(hue,vec3(1.,.958,.639),smoothstep(.211,.618,d));
        gl_FragColor=vec4(hue,falloff*smoothstep(-.062,.085,d)*amount);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  const fire=plane(s,p,-.583,1.084,z,1.492,1.083,mat);
  fire.renderOrder=1.1;
  const light=s.group(p,-.583,.954,z+.063);
  s.light(light,0,0,0,3.781,2.98,'#ff8735',.569);
  s.light(light,0,-.934,.518,4.427,2.573,'#ff752e',.481,'floor');
  s.light(light,0,-.481,.196,3.21,1.061,'#ffb541',.523,'floor');
  const cinders=new Joinery(s,'orea/embers');
  for(let i=0;i<8;i++){
    const x=-.592+.52*sin(i*1.89);
    cinders.bead([x,.66+cos(i*3)*.035,z-.133],[.095,.023,.052],'#ff5a14',cinders.lit);
  }
  const coals=cinders.attach(p);
  s.turns.push(t=>{
    const a=s.action('granja-orea');
    strength.value=a*(.965+.066*sin(t*4.183)+.069*sin(t*9.843));
    light.scale.setScalar(Math.max(.01,a*(.959+.069*sin(t*7.289)+.036*sin(t*17.073))));
    fire.visible=light.visible=coals.visible=a>.017;
  });
}

function hearth(s:Workshop,p:Group) {
  const stove=new Joinery(s,'orea/fireplace');
  const oven=stove.finishPaint('cast iron',.664,.391);
  const x=-.583,z=-.211;
  stove.block([x,.267,z-.211],[2.334,.524,1.002],slate,oven,.023);
  stove.block([x,.49,z-.161],[2.414,.066,1.194],'#998f7d',stove.matte,.012);
  stove.block([x,1.053,z-.029],[1.726,1.126,.809],iron,oven,.049);
  stove.block([x,1.059,z+.373],[1.712,1.094,.071],slate,oven,.027);
  stove.block([x,1.048,z+.411],[1.559,1.002,.058],'#1b1110',oven,.016);
  stove.block([x,.574,z+.434],[1.614,.11,.056],iron,oven,.017);
  for(let i=-6;i<=6;i++)stove.block([x+i*.105,.573,z+.474],[.066,.051,.041],slate);
  stove.pipe([x,2.364,z-.047],.194,1.647,iron,oven,flat,1,24);
  for (const y of [1.667,2.729,3.169])stove.pipe([x,y,z-.047],.223,.071,slate,oven,flat,1,24);
  for(const d of [-1,1]){
    stove.block([x+.885*d,1.061,z+.353],[.064,.108,.166],iron,oven,.021);
    stove.pipe([x+.885*d,1.069,z+.449],.023,.387,ash,stove.matte);
    for(const y of [.804,1.314])stove.pipe([x+.814*d,y,z+.426],.024,.152,slate,oven);
  }
  stove.block([x,1.635,z-.032],[1.932,.067,.971],iron,oven,.014);
  stove.block([x,1.603,z+.448],[1.634,.031,.071],slate,oven,.011);
  for(let i=-3;i<=3;i++){
    const angle=i%2===0?.518+i*.114:-.381+i*.036;
    const t=.761+.024*cos(i*7.45),w=.401+.04*sin(i*1.336);
    stove.pipe([x+i*.182,t,z+w],.087,.341,i%2?maple:oak,stove.matte,[.286,0,angle],.953,9);
    stove.pipe([x+i*.182-.172*sin(angle),t+.169*cos(angle)*cos(.286),z+w+.169*cos(angle)*sin(.286)],.076,.007,ash,stove.matte,[.286,0,angle],.968,10);
  }
  // Kindling beneath the hearth.
  stove.block([x,.254,z+.291],[1.994,.394,.021],'#221616');
  const rand=randomSequence(974);
  for(let j=0;j<2;j++)for(let i=-5;i<=5;i++){
    const r=.073+rand()*.015;
    const px=x+i*.172+(j-.5)*.069;
    const y=.161+.172*j;
    stove.pipe([px,y,z+.337],r,.062,oak,stove.matte,zAxis,.939,10);
    stove.pipe([px,y,z+.373],r*.833,.029,ash,stove.matte,zAxis,.987,10);
    stove.trim([px,y,z+.389],r*.543,.003,maple,stove.matte);
  }
  stove.attach(p,true);
  s.shadow(p,x,.015,z,4.224,3.126,.928);
  flame(s,p,z+.527);
}

export function ridingSchool(s:Workshop,p:Group) {
  const tack=new Joinery(s,'orea/equipment');
  const wood=finish(s,'timber','#78432b');
  const beams=finish(s,'plank','#975d39');
  s.box(p,-.529,1.696,-2.841,3.074,3.348,.128,wood);
  for(const x of [-4.179,-2.072,.958,2.827,4.191]){
    s.box(p,x,1.586,-2.349,.214,3.211,.367,wood);
    s.box(p,x,3.097,-.527,.202,.191,5.749,beams);
    s.box(p,x,2.789,-2.153,.219,.857,.225,beams).rotation.x=.769;
    s.box(p,x,.315,-2.249,.243,.597,.231,iron);
  }
  s.box(p,0,3.145,-2.29,8.751,.22,.266,beams);
  // Timber stable gate, wrought iron latch and leather halters.
  for(const d of [-1,1]){
    const x=-.568+d*2.531;
    for(let i=-4;i<=4;i++)s.box(p,x+i*.207,.681,-2.074,.197,1.35,.124,wood);
    for(const y of [.132,1.28])s.box(p,x,y,-1.993,1.982,.168,.143,beams);
    s.box(p,x,.717,-1.991,1.778,.144,.158,beams).rotation.z=.591*d;
    for(let j=-5;j<=5;j++)tack.pipe([x+j*.16,1.793,-2.07],.016,.873,iron);
    tack.block([x,2.198,-2.063],[1.891,.065,.114],iron);
    tack.block([x-d*.75,1.232,-1.89],[.419,.08,.063],slate);
    tack.pipe([x-d*.751,1.232,-1.858],.026,.317,chrome,tack.brass,xAxis);
    for(const y of [1.013,1.277])tack.pipe([x-d*.785,y,-1.835],.015,.026,chrome,tack.brass,zAxis);
    const belt=stock(s,'halter','leather');
    const rope:XYZ[]=[[x,2.582,-1.929],[x-.211,2.108,-1.88],[x-.077,1.779,-1.784],[x+.112,1.708,-1.85],[x+.184,2.038,-1.911]];
    tack.line(belt,rope,.031,27,true,d>0?'#962922':'#b37b44');
    tack.line(belt,[[x-.201,2.099,-1.883],[x,1.898,-1.856],[x+.181,2.064,-1.89]],.022,8,false,oak);
    tack.pipe([x,2.54,-2.129],.024,.631,iron,tack.brass,zAxis);
    tack.block([x,2.537,-2.439],[1.956,.083,.086],oak);
    tack.trim([x+.056,1.683,-1.831],.069,.012,roseGold);
    const bootX=x-.069;
    for (const side of [-1,1]){
      tack.pipe([bootX+side*.116,.363,1.297],.09,.552,'#37261e',belt,flat,1.319,14);
      tack.bead([bootX+side*.116,.108,1.39],[.103,.1,.195],'#453027',belt);
      tack.bead([bootX+side*.116,.063,1.415],[.109,.054,.203],iron);
      tack.pipe([bootX+side*.116,.612,1.297],.119,.043,'#694633',belt,flat,1.019,14);
      tack.pipe([bootX+side*.116,.631,1.297],.104,.013,iron,tack.matte);
      tack.trim([bootX+side*.153,.202,1.373],.034,.009,roseGold);
    }
    s.shadow(p,bootX,.013,1.381,1.19,.887,.826);
  }
  const x=-.536;
  for(const m of [-1,1]){
    const y=2.375;
    const holder=x+1.114*m;
    tack.pipe([holder,2.431,-2.64],.024,.467,iron,tack.matte,zAxis);
    tack.pipe([holder,y,-2.38],.093,.138,iron,tack.matte,flat,.41);
    tack.pipe([holder,y-.194,-2.38],.066,.252,'#ffd392',tack.lit);
    tack.pipe([holder,y-.336,-2.38],.092,.077,iron,tack.matte);
    s.light(p,holder,y-.194,-2.208,1.676,1.748,'#ffae46',.492);
  }
  tack.attach(p,true);
  s.text(p,-1.152,2.699,-2.747,.725,.272,'Orea','#eed1ab','bold 117px Georgia');
  s.text(p,.132,2.699,-2.747,.862,.272,'Camp','#eed1ab','bold 117px Georgia');
  const rug=s.material('orea/rug',()=>new MeshBasicMaterial({color:'#663722'}));
  plane(s,p,x,.007,.94,2.159,1.131,rug).rotation.x=-PI/2;
  for(let i=-6;i<=6;i++)s.box(p,x+i*.152,.011,.957,.027,.008,1.08,i%2?ash:oak);
  hearth(s,p);
  saddle(s,p,0,-2.926,.062,.357);
  saddle(s,p,1,1.734,.011,-.416);
}
