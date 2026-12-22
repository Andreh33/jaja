import * as T from 'three';
import { bodyAt } from '../ground';
import { Pose } from '../paseantes/motionPose';
import type { Person } from '../paseantes/rig';
import { wardrobe } from '../paseantes/wardrobe';
import { Yard } from './puebla';

const { PI, cos, sin, max } = Math;
const floor = .009;
const brass = 0xc98e52, black = 0x121224, oak = 0x543039, plum = 0x852d55;
const amber = 0xffac61, violet = 0x9463ff, blue = 0x55e6f4;
const wood = 1, metal = 2, velvet = 3, led = 4, screen = 5, meter = 6, tiles = 7;

const stage = {x:.12,z:-10.64,w:7.26,d:2.46,h:.42};
const desk = {x:.12,z:-10.06,w:3.64,d:.92,h:1.41};
const stacks = [-2.6,2.84].map(x=>({x,z:-10.64,w:.99,d:1.09,h:2.95}));
const bar = {x:-3.43,z:-5.85,w:.64,d:5.1,h:1.12};
const shelves = {x:-4.71,z:bar.z,w:.30,d:bar.d,h:2.87};
const wings = [-3.45,-8.25].map(z=>({x:-4.29,z,w:1.14,d:.3,h:bar.h}));
const couch = {x:4.69,z:-5.96,w:.83,d:5.4,h:1.07};
const tables = [-4.61,-7.34].map(z=>({x:3.63,z,w:.64,d:.64,h:.57}));

// Metros en el sistema de la puerta, cajas sobre y=0. El edificio resuelve su propio perímetro.
export const salaCajas = [stage,desk,...stacks,bar,...wings,shelves,couch,...tables];

function room(f:Yard) {
  // La piel de la fachada envuelve este revestimiento. Mantener el vano de 3,52 × 3,08 libre.
  f.quad([-4.9,floor,0],[5.16,floor,0],[5.16,floor,-11.92],[-4.9,floor,-11.92],0x383344,tiles);
  f.box(.13,3.966,-5.97,10.09,.06,11.93,0x151128);
  f.box(.13,1.98,-11.91,10.09,3.96,.06,black);
  f.box(-3.34,1.98,-.034,3.16,3.96,.052,0x2d233a);
  f.box(3.47,1.98,-.034,3.42,3.96,.052,0x2d233a);
  f.box(0,3.52,-.034,3.52,.88,.052,0x2d233a);
  f.place(0,-.065,PI);
  f.panel(0,3.42,0,.79,.27,0x1e986d,led);
  f.box(0,3.42,.006,.42,.028,.01,0xeaffec,led);
  for(const s of [-1,1]){
    f.rod([.21,3.42,.006],[.12,3.42+s*.076,.006],.017,0xeaffec,led);
    f.box(s*1.79,1.56,.006,.045,3.12,.01,amber,led);
  }
  f.place();
  for(const s of [-1,1]){
    const x = .13 + 5.02*s;
    f.box(x,1.98,-5.97,.06,3.96,11.82,0x251d31);
    f.box(x-.08*s,3.67,-5.97,.14,.12,11.8,brass,metal);
    f.box(x-.12*s,3.75,-5.97,.06,.034,11.8,violet,led);
    f.box(x-.07*s,.12,-5.97,.09,.19,11.8,black);
    for(let i=0;i<36;i++){
      const z = -.25-i*.325;
      if(s<0 && z<-3.19 && z>-8.5) continue;
      f.box(x-.054*s,1.92,z,.045,3.37,.192,i%2?oak:0x49253d,wood);
      if(i%4===0) f.box(x-.082*s,2.21,z,.02,1.96,.022,i%8?amber:violet,led);
    }
  }
  for(const z of [-1.76,-4.24,-6.42,-8.48,-10.65]){
    f.box(.13,3.84,z,10,.16,.12,black);
    f.box(.13,3.75,z,7.36,.018,.036,0x7d4be6,led);
  }
}

function lounge(f:Yard){
  f.place(couch.x,couch.z,PI/2);
  f.box(0,.255,0,couch.d,.35,couch.w-.1,black);
  f.box(0,.17,.376,couch.d,.029,.026,amber,led);
  f.box(0,.672,-.32,couch.d,.79,.19,plum,velvet);
  for(let i=0;i<18;i++){
    const u=(i-8.5)*.298;
    f.rod([u,.39,-.237],[u,1,-.28],.14,plum,velvet,.135,10);
    f.rod([u,1,-.28],[u,1.07,-.28],.135,plum,velvet,.069,10);
    f.box(u,.456,.087,.295,.117,.65,0xa0395b,velvet);
  }
  for(const s of [-1,1]){
    f.box(s*2.628,.537,0,.137,.45,.82,plum,velvet);
    f.box(s*2.628,.77,0,.139,.025,.82,brass,metal);
  }
  f.place();
  for(const {x,z,w,h} of tables){
    f.rod([x,floor,z],[x,.052,z],.234,black,metal,.193,16);
    f.rod([x,.049,z],[x,h-.04,z],.045,brass,metal);
    f.rod([x,h-.049,z],[x,h,z],w/2,brass,metal,w/2,20);
    f.rod([x,h,z],[x,h+.004,z],w/2-.012,0x241d37,metal,w/2-.012,20);
    f.rod([x,h+.004,z],[x,h+.11,z],.064,amber,led,.048,10);
    f.rod([x,h+.11,z],[x,h+.117,z],.051,brass,metal);
    f.rod([x,3.8,z],[x,2.33,z],.009,black);
    f.rod([x,2.33,z],[x,2.13,z],.044,brass,metal,.243,18);
    f.rod([x,2.13,z],[x,2.111,z],.232,amber,led,.18,18);
    for(const s of [-1,1]){
      f.rod([x+s*.08,h+.004,z+s*.165],[x+s*.08,h+.116,z+s*.165],.038,0xd18d53,metal,.043,8);
      f.rod([x+s*.08,h+.116,z+s*.165],[x+s*.08,h+.121,z+s*.165],.043,0xeccda9,metal,.043,8);
    }
  }
}

function counter(f:Yard,mobile:boolean){
  for(const {x,z,w,h,d} of [bar,...wings]){
    f.box(x,.526,z,w-.058,1.05,d-.048,oak,wood);
    f.box(x,h-.046,z,w,.041,d,brass,metal);
    f.box(x,h-.018,z,w,.036,d,0x352336,metal);
  }
  f.place(bar.x,bar.z,-PI/2);
  for(let i=0;i<56;i++) f.box((i-27.5)*.09,.59,.294,.034,.89,.032,0xad6c50,wood);
  f.box(0,1.038,.311,5.04,.022,.018,amber,led);
  f.box(0,.123,.305,5.04,.036,.018,amber,led);
  f.rod([-2.47,.224,.438],[2.47,.224,.438],.022,brass,metal);
  for(let i=-2;i<=2;i++) f.rod([i*1.21,.224,.438],[i*1.21,.224,.269],.017,brass,metal);
  for(const x of [-1.89,1.9]){
    f.box(x,1.127,-.02,.92,.014,.254,black);
    for(let i=0;i<5;i++){
      const u=x-.32+i*.16;
      f.rod([u,1.134,-.01],[u,1.275,-.01],.036,0x7199aa,metal,.051,8);
      f.rod([u,1.275,-.01],[u,1.281,-.01],.052,0xbce5fa,metal,.052,8);
    }
  }
  f.place(shelves.x,shelves.z,-PI/2);
  f.box(0,.54,0,5.1,1.06,.28,black);
  f.box(0,1.951,-.124,5.1,1.837,.052,0x4f263c,wood);
  for(const u of [-2.51,-.84,.84,2.51]) f.box(u,1.938,0,.047,1.858,.29,brass,metal);
  const glass=[0x087b64,0xa83946,0x386fbe,0xb36827,0x348e8d,0x7a5728];
  for(let row=0;row<5;row++){
    const y=1.074+.444*row;
    f.box(0,y-.023,0,5.1,.046,.30,brass,metal);
    f.box(0,y-.052,.112,5.04,.018,.028,amber,led);
    if(row===4) continue;
    for(let slot=0;slot<3;slot++){
      const n=mobile?6:9;
      for(let j=0;j<n;j++){
        const u=(slot-1)*1.68+(j-(n-1)*.5)*1.47/n;
        const h=.214+f.random()*.141, r=.036+f.random()*.018;
        const tint=glass[Math.floor(f.random()*glass.length)], m=.024;
        f.rod([u,y,m],[u,y+h*.63,m],r,tint,metal);
        f.rod([u,y+h*.63,m],[u,y+h*.76,m],r,tint,metal,.017);
        f.rod([u,y+h*.76,m],[u,y+h,m],.017,tint,metal);
        f.rod([u,y+h*.94,m],[u,y+h+.009,m],.019,brass,metal);
        f.panel(u,y+h*.36,m+r+.001,r*1.42,h*.296,j%3?0xffdda2:0xb1e5d4);
      }
    }
  }
  f.place();
}

function platform(f:Yard){
  f.box(stage.x,stage.h/2,stage.z,stage.w,stage.h,stage.d,0x211c31,wood);
  f.box(stage.x,.334,-9.406,7.23,.035,.012,violet,led);
  f.box(stage.x,2.211,-11.846,7.18,3.319,.046,brass,metal);
  f.panel(stage.x,2.211,-11.816,7.105,3.238,black,screen);
  for(const {x,z,w,d,h} of stacks){
    f.place(x,z);
    f.box(0,(stage.h+h)/2,-.035,w,h-stage.h,d-.07,black);
    for(const s of [-1,1]) f.box(s*.462,1.687,.474,.032,2.487,.046,0x554869,metal);
    for(const y of [.93,1.856,2.599]){
      const r=y>2?.2:.394;
      f.rod([0,y,.477],[0,y,.50],r,0x8e7397,metal,r,22);
      f.rod([0,y,.50],[0,y,.52],r*.95,0x131221,metal,r*.91,22);
      f.rod([0,y,.52],[0,y,.524],r*.77,0x393448,metal,r*.32,18);
      f.rod([0,y,.524],[0,y,.545],r*.32,0x1b1933,metal,r*.224,12);
    }
    f.box(0,1.393,.492,.14,.026,.014,blue,led);
  }
  f.place(desk.x,desk.z);
  f.box(0,.874,0,desk.w-.12,.907,desk.d-.105,0x261827,wood);
  f.box(0,1.361,0,desk.w,.098,desk.d,black,metal);
  f.panel(0,.904,.41,3.448,.718,brass,metal);
  f.panel(0,.904,.415,3.402,.677,black,meter);
  for(const s of [-1,1]){
    const x=s*.581;
    f.box(x,1.43,-.119,.606,.04,.635,0x171421);
    f.rod([x,1.45,-.166],[x,1.465,-.166],.204,0x7d7a8a,metal,.199,24);
    f.rod([x,1.465,-.166],[x,1.488,-.166],.185,black,metal,.181,24);
    f.ring(x,1.489,-.166,.164,.009,s<0?blue:violet,led,24);
    f.ring(x,1.489,-.166,.067,.042,0x844993,metal,18);
    for(let i=0;i<5;i++){
      f.box(x+(i-2)*.099,1.462,.106,.066,.023,.047,[blue,violet,amber,0xff3956,blue][i],led);
    }
    f.box(s*1.41,1.567,-.054,.29,.315,.312,black);
    f.rod([s*1.41,1.577,-.21],[s*1.41,1.577,-.232],.11,0x695a60,metal,.095,14);
  }
  f.box(0,1.434,-.124,.449,.048,.639,0x393546,metal);
  for(let i=0;i<6;i++){
    const u=(i-2.5)*.068;
    f.box(u,1.46,-.294,.014,.006,.184,black);
    f.box(u,1.473,-.366+.137*f.random(),.048,.025,.02,0xc0bac5,metal);
    for(let j=0;j<4;j++) f.rod([u,1.46,-.163+j*.064],[u,1.491,-.163+j*.064],.019,j===3?amber:black,j===3?led:metal);
  }
  // Soporte del portátil elevado para que la pantalla quede visible desde la cabina.
  f.box(1.015,1.561,.138,.049,.299,.059,0x827586,metal);
  f.box(1.015,1.722,.102,.492,.024,.289,0x928ba3,metal);
  f.box(1.015,1.878,.248,.491,.307,.019,0x524663,metal);
  f.box(1.015,1.879,.235,.453,.276,.007,0x4365a7,led);
  f.rod([1.015,1.878,.257],[1.015,1.878,.26],.039,blue,led,.039,12);
  f.place();
}

// Conos truncados abiertos. La misma función de desplazamiento anima la huella y el haz.
const lamps = [[-1.6,-4.24,blue],[1.84,-4.24,violet],[-1.6,-8.48,violet],[1.84,-8.48,blue]];
function rigging(f:Yard){
  const light=new Yard();
  for(let i=0;i<lamps.length;i++){
    const [x,z,c]=lamps[i];
    f.rod([x,3.751,z],[x,3.502,z],.119,black,metal,.153,12);
    f.rod([x,3.502,z],[x,3.482,z],.127,c,led,.119,12);
    const cone=(a:number,y:number,r:number):[number,number,number]=>[x+cos(a)*r,y,z+sin(a)*r];
    for(let j=0;j<12;j++){
      const a=PI*j/6,b=PI*(j+1)/6;
      light.quad(cone(a,3.482,.107),cone(b,3.482,.107),cone(b,.013,.927),cone(a,.013,.927),c,i);
    }
  }
  return light.finish();
}

// Todo el alumbrado trabaja en coordenadas del recinto. No añade luces a la escena de las calles.
const sweep = `
  uniform float seconds;
  vec2 aim(float i){
    float side = mod(i,2.)*2.-1.;
    return vec2(side*(-.63+.99*cos(seconds*.88+i*.93)), (i<2.?-.85:.85)+1.08*sin(seconds*.68+i*2.7));
  }
`;
const lighting = `
  varying vec3 p, tint, n, eye;
  varying float kind;
  float fadeLine(float d,float w,float aa){
    return 1.-smoothstep(w,w+max(.001,aa),abs(d));
  }
  vec3 panel(vec2 a,float beat){
    float r=length(a);
    float phi=atan(a.y,a.x+.00001);
    float orbit=sin(5.*phi-seconds*.81)+.62*cos(8.*phi+seconds*1.21);
    float d=r-.988-.072*orbit-.037*beat;
    float ink=fadeLine(d,.013,.012)+.36/(1.+153.*d*d);
    float echo=fadeLine(r-1.28-.023*orbit,.006,.009);
    vec3 ribbon=mix(vec3(.045,.65,1.),vec3(.69,.115,.96),.5+.5*cos(phi+seconds*.74));
    float bars=pow(.5+.5*cos(phi*80.),3.);
    vec3 result=ribbon*(ink*2.4+echo*.84+bars*fadeLine(d+.114,.032,.075));
    result+=vec3(.8,.19,.09)*fadeLine(r-.76-.063*orbit,.006,.009);
    result+=ribbon*.12*exp(-abs(r-1.13)*2.);
    result+=vec3(.07,.013,.14)*(.53+.47*sin(a.y*6.+a.x*2.+seconds));
    return result;
  }
  vec3 level(vec2 a){
    vec2 g=a*vec2(16.,21.);
    float strip=floor(g.x);
    float target=8.+3.4*sin(strip*.38+seconds*3.14)+2.7*cos(strip*1.37-seconds*6.283);
    float block=step(.16,fract(g.x))*step(.27,fract(g.y));
    vec3 c=mix(vec3(.027,.91,.85),vec3(.46,.13,1.),smoothstep(0.,10.,g.y));
    if(g.y>10.)c=vec3(1.,.317,.165);
    return c*block*(.07+1.3*smoothstep(-1.,1.,target-g.y));
  }
  vec3 dancefloor(vec3 color,float pulse){
    vec2 a=p.xz-vec2(.12,-6.36);
    float edge=max(abs(a.x)-2.625,abs(a.y)-2.975);
    vec2 g=a/.70+.5;
    vec2 tile=abs(fract(g)-.5);
    float seam=max(tile.x,tile.y);
    float aa=max(fwidth(g.x),fwidth(g.y));
    float arc=length(floor(g));
    float wave=.5+.5*cos(arc*1.68-seconds*3.14159);
    float groove=fadeLine(seam-.5,.005,aa);
    vec3 c=mix(vec3(.18,.059,.42),vec3(.019,.223,.348),wave);
    color+=c*(.079+wave*.18+groove*.56)*(1.-smoothstep(-.12,-.06,edge));
    color+=vec3(.278,.075,.65)*fadeLine(edge,.012,.7*aa);
    color+=vec3(.94,.345,.157)*fadeLine(edge-.067,.005,.7*aa);
    for(int i=0;i<4;i++){
      float k=float(i);
      vec2 center=vec2(mod(k,2.)*3.44-1.72,k<2.?2.12:-2.12)+aim(k);
      vec2 v=a-center;
      float spot=dot(v,v);
      vec3 lamp=(i==0||i==3)?vec3(.052,.723,1.):vec3(.57,.085,1.);
      color+=lamp*(.19+.078*pulse)*(.53/(1.+spot*3.)+.47*(1.-smoothstep(.15,.88,spot)));
    }
    // Reflejo ancho de los leds bajo la barra y el escenario.
    color+=vec3(.38,.119,.032)*exp(-2.2*abs(p.x+3.09))*(1.-smoothstep(2.42,3.16,abs(p.z+5.85)));
    color+=vec3(.12,.044,.36)*exp(-1.85*abs(p.z+9.4));
    return color;
  }
  void main(){
    float pulse=.5+.5*cos(seconds*12.56637);
    vec3 look=normalize(eye);
    vec3 unit=normalize(n);
    float terrace=max(0.,dot(unit,vec3(-.45,.78,.42)));
    float rim=1.-clamp(dot(unit,look),0.,1.);
    float warmth=1.-smoothstep(.2,2.1,abs(p.x+4.19));
    float booth=1.-smoothstep(.21,1.9,abs(p.x-3.63));
    float band=sin(p.x*.62+seconds*.8+p.z*.47);
    vec3 wash=mix(vec3(.37,.23,.87),vec3(.25,.58,.79),.5+.5*band);
    wash+=vec3(1.09,.575,.21)*warmth+vec3(.64,.22,.11)*booth;
    vec3 color=tint*wash*(.57+terrace*.66+pulse*.068);
    float textureScale=p.x+p.z;
    float finishId=floor(kind+.5);
    if(finishId==1.){
      float wood=sin(textureScale*78.+4.*sin(12.*textureScale+p.y*2.));
      color*=.93+.11*wood;
    }else if(finishId==2.){
      color+=wash*(.077*rim+.3*pow(max(0.,dot(reflect(-look,unit),vec3(.11,.963,-.237))),16.));
    }else if(finishId==3.){
      color+=tint*vec3(.61,.13,.29)*(.26+rim*rim);
    }else if(finishId==4.){
      color=tint*(1.65+pulse*.25);
    }else if(finishId==5.){
      color=panel(p.xy-vec2(.12,2.307),pulse);
    }else if(finishId==6.){
      color=level(p.xy-vec2(.12,.57));
    }else if(finishId==7.){
      color=dancefloor(color,pulse);
    }
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function finishes(clock:T.IUniform<number>){
  return new T.ShaderMaterial({
    uniforms:{seconds:clock}, vertexColors:true,
    vertexShader:`
      attribute float coat;
      varying vec3 p,tint,n,eye;
      varying float kind;
      void main(){
        p=position; tint=color; kind=coat; n=normal;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        eye=-mv.xyz*mat3(modelViewMatrix);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:sweep+lighting,
  });
}
function haze(clock:T.IUniform<number>){
  return new T.ShaderMaterial({
    uniforms:{seconds:clock},vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:sweep+`
      attribute float coat;
      varying vec3 beam;
      varying float fogHeight;
      void main(){
        vec3 p=position;
        fogHeight=clamp(p.y/3.482,0.,1.);
        p.xz+=aim(coat)*(1.-fogHeight);
        beam=color;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying vec3 beam;
      varying float fogHeight;
      void main(){
        float cloud=(.054+.217*fogHeight*fogHeight)*smoothstep(0.,.062,fogHeight);
        gl_FragColor=vec4(beam,cloud);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

// El casco sigue la cabeza del DJ, incluso cuando gira para escuchar la premezcla.
function headphones(){
  const f=new Yard();
  for(let i=0;i<14;i++){
    const point=(k:number):[number,number,number]=>[.115*cos(k*PI/14),.12+.157*sin(k*PI/14),.004];
    f.rod(point(i),point(i+1),.015,0x483a5e,metal);
  }
  for(const s of [-1,1]){
    f.rod([.077*s,.115,.003],[.128*s,.115,.003],.062,black,metal,.059,12);
    f.rod([.128*s,.115,.003],[.135*s,.115,.003],.042,blue,led,.042,12);
    f.rod([.135*s,.115,.003],[.136*s,.115,.003],.035,0x453e63,metal,.035,12);
  }
  return f.finish();
}

const cast = [
  [.12,-11.02,PI,1.021],[-4.145,-5.79,-PI/2,1.013],
  [-1.05,-6.66,-.88,1.05],[.772,-6.22,1.05,.935],[1.84,-7.83,.24,1.013],
  [2.17,-4.25,1.44,.967],[-1.14,-4.36,-.44,1.035],[-.46,-8.28,.1,1.025],
  [2.265,-5.85,1.67,.992],[-1.66,-8.52,-.68,.928],[.83,-4.05,-.32,1.01],
];
const sides=[-1,1];

// Zapatillas fijadas por cinemática inversa. En cada tiempo el apoyo conserva la
// posición de reposo y sólo el otro pie se desplaza para el paso lateral.
function choreography(){
  const pose=new Pose();
  const goal=new T.Vector3(), pole=new T.Vector3();
  return function dance({id,scale,yaw,body}:Person,time:number){
    const c=cos(yaw),s=sin(yaw), dj=id===0, staff=id<=1;
    const phase=time*2*PI+id*2.792;
    const swing=sin(phase), bounce=cos(phase*2);
    const turn=sin(.5*phase+id);
    const sway=staff?.026:.069+.016*cos(id);
    const u=-swing*sway;
    const v=dj?-.054:.022*turn;
    const y=staff?.863+.016*bounce:.828+(.024+.009*sin(id))*bounce;
    pose.scale=scale;
    pose.point[0].set(body.x+scale*(c*u+s*v),body.y+scale*y,body.z+scale*(-s*u+c*v));
    pose.absolute(0,-.045,yaw+.091*turn,.032*swing);
    pose.local(1,(dj?-.22:-.039)+.041*bounce,.15*turn-.076*swing,staff?.016*turn:-.089*swing);
    pose.local(2,(dj?-.14:-.033)+.071*sin(2*phase-.6),.18*sin(.347*phase+id),.055*cos(phase));
    for(const side of sides){
      const hip=side<0?9:12, shoulder=side<0?3:6;
      const lift=staff?0:max(0,swing*side)**2;
      const dx=side*(.138+.078*lift), dz=side*.044+lift*(.102*cos(id)-.032);
      goal.set(body.x+scale*(c*dx+s*dz),body.y+scale*(.085+.096*lift),body.z+scale*(-s*dx+c*dz));
      pole.set(c*side*.108-s,0,-s*side*.108-c);
      pose.reach(hip,goal,pole);
      pose.absolute(hip+2,-.147*lift,yaw-.116*side,.043*lift*side);

      const accent=sin(phase+side*.88);
      const phone=side>0&&(id===3||id===7);
      const raised=phone||id%4===2||((id===4||id===9)&&side<0);
      if(dj){
        // Una mano en la orejera, la otra barre la ecualización y el plato.
        if(side<0){
          goal.set(-.153,.016,-.025).multiplyScalar(scale).applyQuaternion(pose.rotation[2]).add(pose.point[2]);
        } else {
          goal.set(body.x-.298-.202*turn,1.542+.011*accent,-10.538+.037*swing);
        }
      } else if(staff){
        goal.set(-3.74+.051*turn,1.276+.054*accent,body.z+side*(.156+.051*accent));
      } else {
        const elbow=raised?.332+.104*turn:.287+.13*accent;
        const x=u+side*elbow;
        const h=phone?1.615+.067*accent:raised?1.702+.141*accent:1.096+.148*accent+.084*turn;
        const z=phone?-.372:raised?-.174-.058*turn:-.315-.063*turn;
        goal.set(body.x+scale*(c*x+s*z),body.y+scale*h,body.z+scale*(-s*x+c*z));
      }
      const outward=side*(raised||dj?.75:.63);
      pole.set(c*outward+.23*s,-.69,-s*outward+.23*c);
      pose.reach(shoulder,goal,pole);
      if(dj&&side<0)pose.absolute(shoulder+2,PI-.11,yaw,.143);
      else if(staff)pose.absolute(shoulder+2,1.094+.053*accent,yaw,.068*side);
      else if(raised)pose.absolute(shoulder+2,PI-.21+.17*turn,yaw+.144*accent,side*.116);
      else if(dj)pose.absolute(shoulder+2,1.184,yaw+.186*accent,.115);
      else pose.local(shoulder+2,.072,.062*turn,side*.057);
    }
    return pose;
  };
}

function shadows(count:number){
  const shape=new T.PlaneGeometry(1,1);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      varying vec2 offset;
      void main(){
        offset=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec2 offset;
      void main(){
        gl_FragColor=vec4(.003,.001,.012,.78*(1.-smoothstep(.0,1.,dot(offset,offset))));
      }
    `,
  });
  const mesh=new T.InstancedMesh(shape,material,count*2);
  mesh.frustumCulled=false;
  const transform=new T.Matrix4(), size=new T.Vector3();
  function track(id:number,foot:T.Vector3,side:number,y:number,yaw:number){
    const spread=foot.y-y+.13;
    transform.makeRotationY(yaw).multiply(flat).scale(size.set(spread*1.52,spread*2.35,1));
    transform.setPosition(foot.x-sin(yaw)*.063,y+.003,foot.z-cos(yaw)*.063);
    mesh.setMatrixAt(id*2+(side<0?0:1),transform);
  }
  const flat=new T.Matrix4().makeRotationX(-PI/2);
  return {mesh,track};
}

function crowd(group:T.Group,mobile:boolean,clock:T.IUniform<number>){
  const people:Person[]=cast.slice(0,mobile?8:cast.length).map(([x,z,yaw,scale],id)=>({
    id,body:bodyAt(x,z,id===0?stage.h:floor),yaw,scale,speed:0,distance:0,talk:0,look:0,stunned:false,
  }));
  const outfit=wardrobe(people,group,undefined,true);
  for(const {id} of people)outfit.show(id,mobile?1:0);
  // Conservamos los rostros, gestos y prendas del juego en un único lote animado.
  const batch=group.children.find(o=>o instanceof T.BatchedMesh) as T.BatchedMesh;
  batch.receiveShadow=false;
  const material=batch.material as T.MeshStandardMaterial;
  const dress=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'Distrito · luz de pista 1';
  material.onBeforeCompile=(shader,renderer)=>{
    dress.call(material,shader,renderer);
    shader.uniforms.seconds=clock;
    shader.fragmentShader='uniform float seconds;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float high=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
      float key=.5+.5*dot(normal,vec3(.39,.75,.49));
      float sideFill=.5+.5*sin(.986*seconds+normal.x*2.98);
      vec3 haze=mix(vec3(.3,.08,.91),vec3(.03,.61,.92),sideFill);
      outgoingLight=outgoingLight*.126+diffuseColor.rgb*(vec3(.84,.55,.49)*key+haze*.43)+haze*.27*high;
      #include <opaque_fragment>
    `);
  };
  return {people,outfit};
}

export function sala(mobile:boolean){
  const group=new T.Group();
  group.name='Pista';
  const clock={value:-1};
  const f=new Yard();
  room(f);
  lounge(f);
  counter(f,mobile);
  platform(f);
  const beams=new T.Mesh(rigging(f),haze(clock));
  const materials=finishes(clock);
  const club=new T.Mesh(f.finish(),materials);
  const phones=new T.Mesh(headphones(),materials);
  phones.matrixAutoUpdate=false;
  const {people,outfit}=crowd(group,mobile,clock);
  const shade=shadows(people.length);
  group.add(club,beams,phones,shade.mesh);
  const dance=choreography();
  const rig=Array.from({length:15},()=>new T.Matrix4());
  let disposed=false;
  // Reloj absoluto de la música. Una pausa o salto no acumula deriva en la coreografía.
  function update(time:number,dt:number){
    if(disposed||!Number.isFinite(time))return;
    if(dt===0&&clock.value===time)return;
    clock.value=time;
    for(const actor of people){
      const pose=dance(actor,time);
      pose.write(rig);
      outfit.pose(actor,rig,time);
      if(actor.id===0){
        phones.matrix.copy(rig[2]);
        phones.matrixWorldNeedsUpdate=true;
      }
      shade.track(actor.id,pose.point[11],-1,actor.body.y,actor.yaw);
      shade.track(actor.id,pose.point[14],1,actor.body.y,actor.yaw);
    }
    shade.mesh.instanceMatrix.needsUpdate=true;
    outfit.update(0,1);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    outfit.dispose();
    for(const mesh of [club,beams,phones,shade.mesh])mesh.geometry.dispose();
    materials.dispose();
    beams.material.dispose();
    shade.mesh.material.dispose();
    shade.mesh.dispose();
    group.clear();
    group.removeFromParent();
  }
  update(0,0);
  return {group,update,dispose};
}
