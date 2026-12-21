import {clamp01,ease,grade,lowerTrail,mix,quarryPath,ridgeTrail,road,turnout} from './routes';
import {local,run} from './cableLine';

function hash(i:number,j:number){
 let n=Math.imul(i,1597334677)^Math.imul(j,3812015801);
 n=Math.imul(n^(n>>>16),0x45d9f3b);
 return ((n^(n>>>16))>>>0)/2147483648-1;
}
export function noise(x:number,z:number){
 const i=Math.floor(x),j=Math.floor(z);
 const u=ease(0,1,x-i),v=ease(0,1,z-j);
 return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
const length=Math.hypot;
function northern(x:number,z:number,y:number){
 // The arcade spans a ravine. Cut away only its approach envelope.
 function arch(ax:number,az:number,ay:number,bx:number,bz:number,by:number){
  const u=bx-ax,v=bz-az,t=clamp01(((x-ax)*u+(z-az)*v)/(u*u+v*v));
  const d=length(x-ax-t*u,z-az-t*v);
  y=mix(Math.min(y,Math.max(0,mix(ay,by,t)-2.4)),y,ease(4.5,12,d));
 }
 arch(-155,-97,0,-175,-97,6);
 arch(-175,-97,6,-195,-117,15);
 arch(-195,-117,15,-195,-124,19);
 y*=ease(8.35,15,length(x+155,z+97));
 if(z>=-97)y*=ease(3,10,Math.abs(x+155));
 return mix(19,y,ease(15.35,22,length(x+195,z+138)));
}

// The buried galleries cut down to one mineral seam. The room has a
// level walking ring, but the banks continue up to the springing stones.
function quarry(x:number,z:number,y:number){
 const dz=Math.abs(z+52);
 const aisle=quarryPath.near(x,z);
 const approach=4*ease(0,12,aisle.at);
 const room=Math.max(dz-7.9,-206.5-x,x+189.5);
 const neck=Math.max(dz-4.81,-193-x,x+184.5);
 const tunnel=Math.max(dz-3.21,-186-x,x+175.5);
 const edge=Math.min(room,neck,tunnel);
 const wall=mix(4,y,ease(0,3.8,edge));
 const cut=mix(approach,y,ease(2.46,6.8,aisle.distance));
 return Math.min(wall,cut);
}

// Authoring pass, run once per metre. The two noise fields shear the
// watersheds independently, preserving long escarpments between summits.
export function carve(x:number,z:number){
 const border=Math.min(x+221.5,-135.5-x,z+169.5,160.5-z);
 if(border<=0)return 0;
 const a=noise(x*.067,z*.067),b=noise(x*.14,z*.14),c=noise(x*.37,z*.37);
 const u=x+4*a+1.5*b,v=z+4*noise(z*.056,x*.056)+b;
 function hill(px:number,pz:number,width:number,depth:number,high:number){
  const t=Math.max(0,1-((u-px)/width)**2-((v-pz)/depth)**2);
  return t*t*high;
 }
 const peaks=Math.max(
  hill(-208,-113,36,55,26),hill(-171,-138,32,31,13),
  hill(-195,-39,38,53,28),hill(-205,-6,57,79,45),
  hill(-202,45,54,93,37),hill(-207,79,52,79,33),
  hill(-185,102,36,68,19),hill(-201,130,39,41,16),
  hill(-151,131,18,23,4),hill(-159,2,18,30,7));
 let y=Math.max(0,peaks+2.7*a+1.35*b+.48*c+1.35);
 if(z<-76)y=northern(x,z,y);
 else{
  // Preserve the long view down the cable, including side-to-side swing.
  const {distance,lateral}=local(x,z);
  const t=distance/run;
  const valley=30*ease(.08,.91,t)+1.4*b+.5*c;
  if(t>0&&t<1)y=mix(Math.min(Math.max(0,valley),y),y,ease(6,17,Math.abs(lateral)));
  const ridge=ridgeTrail.near(x,z);
  if(ridge.distance<8){
   const f=clamp01(ridge.at/(ridgeTrail.length-12));
   y=mix(32*mix(f,ease(.04,.97,f),.31),y,ease(2.6,8,ridge.distance));
  }
  y*=ease(3,7,lowerTrail.near(x,z).distance);
  y*=ease(11.4,19,length(x+152,z+54));
  y=mix(32,y,ease(11.4,18,length(x+192,z-35)));
  if(z< -36&&z> -75&&x< -155)y=quarry(x,z,y);
  if(z>33){
   const r=road.near(x,z);
   // Smooth the cut at the shoulders before returning to exposed rock.
   y=mix(grade(r.at),y,ease(4.6,10.1,r.distance));
   y=mix(32,y,ease(turnout.radius+1.35,turnout.radius+4,length(x-turnout.x,z-turnout.z)));
  }
 }
 const avenue=Math.hypot(Math.max(0,-179-x),Math.max(0,Math.abs(z+76)-9));
 return y*ease(0,6.2,border)*ease(0,9,avenue);
}

export function wild(x:number,z:number,clearance=1){
 const c=clearance;
 if(x<-221+c||x>-136-c||z<-66+c||z>160-c)return false;
 if(x>-212-c&&x<-187+c&&z>145-c)return false;
 if(length(x+204,z-145)<4+c)return false;
 if(x>-209-c&&x<-187+c&&Math.abs(z+52)<10+c)return false;
 if(x>=-188-c&&x< -174+c&&Math.abs(z+52)<5.4+c)return false;
 if(quarryPath.near(x,z).distance<2.58+c)return false;
 const {distance,lateral}=local(x,z);
 if(distance>=-10-c&&distance<=run+10+c&&Math.abs(lateral)<5+c)return false;
 if(length(x+152,z+54)<11+c||length(x+192,z-35)<11+c)return false;
 if(length(x-turnout.x,z-turnout.z)<turnout.radius+.7+c)return false;
 if(road.near(x,z).distance<4.4+c||ridgeTrail.near(x,z).distance<2.1+c||lowerTrail.near(x,z).distance<2.2+c)return false;
 return true;
}
