import * as T from 'three'
import {basin,bounds,canal,extent,glOrigin} from '../geography'

type Ink=CanvasRenderingContext2D
const paper='#f3f9ff',frost='#adc3d9',night='#08101b',lead='#162233'
const models=[
 ['#60c2ff','#10161d','#f1333e','GOLF'],
 ['#55d7fa','#082448','#57ecff','KUGA'],
 ['#f74342','#1a1618','#ff383c','Q2']
]

function write(c:Ink,label:string,x:number,y:number,size:number,color=paper,weight=600){
 c.fillStyle=color
 c.font=weight+' '+size+'px Arial, sans-serif'
 c.fillText(label,x,y)
}

function face(c:Ink,n:number){
 const [ice,base,,brand]=models[n]
 c.save()
 c.scale(1,424/296)
 c.fillStyle=base
 c.fillRect(0,0,768,296)
 for(const x of [152,616]){
  const y=148,revs=x<200,limit=revs?8:13
  const mark=(t:number)=>Math.PI*(.75+1.5*t)
  const circle=(r:number,wide:number,shade:string,start=0,end=Math.PI*2)=>{
   c.beginPath()
   c.arc(x,y,r,start,end)
   c.strokeStyle=shade
   c.lineWidth=wide
   c.stroke()
  }
  const shade=c.createRadialGradient(x,y,7,x,y,135)
  shade.addColorStop(0,base)
  shade.addColorStop(.54,'#0b111a')
  shade.addColorStop(.91,n===1?'#194586':'#101622')
  shade.addColorStop(1,'#06080b')
  c.fillStyle=shade
  c.beginPath()
  c.arc(x,y,135,0,2*Math.PI)
  c.fill()
  if(n!==1){
   circle(135,5,'#707a89')
   circle(130,2,'#acb8ca')
   circle(115,1,'#435066')
  }
  circle(123,n===1?7:3,ice,mark(0),mark(1))
  if(revs)circle(123,6,'#eb274a',mark(.748),mark(1))
  for(let i=0;i<=limit*5;i++){
   const a=mark(i/(limit*5)),dx=Math.cos(a),dy=Math.sin(a)
   const big=i%5===0,offset=big?101:114
   const color=revs&&i>=30?'#ff3035':paper
   c.strokeStyle=color
   c.beginPath()
   c.lineWidth=big?3.5:1.75
   c.moveTo(x+dx*offset,y+dy*offset)
   c.lineTo(x+dx*121,y+dy*121)
   c.stroke()
   if(big)write(c,String(i/5*(revs?1:20)),x+dx*83,y+dy*83,revs?23:18,color)
  }
  write(c,revs?'×1000':'km/h',x,190,17,frost,400)
  const little=x-42
  for(let i=0;i<9;i++){
   c.fillStyle=i>6?'#455269':ice
   c.fillRect(little+10*i,228,7,9)
  }
  write(c,revs?'°C':'E     ½     F',x,253,14,frost)
 }
 c.fillStyle=night
 c.fillRect(292,24,184,248)
 c.fillStyle=ice
 c.fillRect(309,65,150,3)
 write(c,brand,384,44,21)
 write(c,'km/h',384,166,19,frost,400)
 c.fillStyle='#283649'
 c.fillRect(300,185,168,2)
 write(c,'P    R    N    D',384,211,20,frost)
 write(c,'REFLEJO',384,249,14,ice)
 c.restore()
}

function navigation(c:Ink,n:number){
 const [ice,base]=models[n]
 c.fillStyle=base
 c.fillRect(0,0,768,424)
 c.save()
 const scale=1.03125
 c.translate(426,224)
 c.scale(scale,scale)
 c.translate(-(bounds.west+extent.x/2),-(bounds.north+extent.z/2))
 c.fillStyle='#263a50'
 c.fillRect(bounds.west,bounds.north,extent.x,extent.z)
 c.fillStyle='#106282'
 c.fillRect(-canal.x,canal.near,canal.x*2,canal.far-canal.near)
 c.fillRect(-basin.x,basin.near,2*basin.x,bounds.south-basin.near)
 c.fillStyle='#28544d'
 c.fillRect(-215,-152,68,124)
 c.fillRect(145,-91,61,72)
 c.fillRect(-44,-142,88,60)
 const principal=(x:number,z:number,X:number,Z:number,lit=false)=>{
  c.lineCap='round'
  c.beginPath();c.moveTo(x,z);c.lineTo(X,Z)
  c.lineWidth=lit?5:3
  c.strokeStyle=lit?ice:'#a7c7d9'
  c.stroke()
 }
 for(const x of [-130,130,-65,65])principal(x,-160,x,137)
 for(const x of [-50,50])principal(x,-160,x,-76)
 for(const x of [-25,25])principal(x,-76,x,34)
 for(const z of [-160,-76,-31,12,35,62,87])principal(-130,z,130,z,z===-76)
 principal(0,-29,0,89,true)
 c.beginPath();c.arc(0,0,12,0,2*Math.PI);c.strokeStyle=ice;c.lineWidth=5;c.stroke()
 for(const x of [-165,166]){
  principal(x,-76,x,23)
  principal(x,-76,Math.sign(x)*130,-76)
  principal(x,23,Math.sign(x)*130,23)
 }
 write(c,'Distrito',0,-51,18)
 write(c,'Puerto',3,135,15)
 c.restore()
 c.fillStyle=lead
 c.fillRect(0,0,152,424)
 for(let i=0;i<4;i++){
  const y=55+103*i
  c.strokeStyle=i===0?ice:frost
  c.lineWidth=3
  c.beginPath()
  if(!i){c.moveTo(59,y+4);c.lineTo(76,y-27);c.lineTo(93,y+4);c.lineTo(76,y-3);c.closePath()}
  else if(i===1){c.arc(76,y-9,15,0,2*Math.PI);c.moveTo(68,y-16);c.lineTo(68,y);c.lineTo(85,y-9);c.closePath()}
  else if(i===2){c.rect(59,y-24,34,21);c.moveTo(59,y-3);c.lineTo(59,y+4);c.lineTo(71,y-3)}
  else{c.arc(76,y-9,15,0,2*Math.PI);c.moveTo(81,y-9);c.arc(76,y-9,5,0,Math.PI*2)}
  c.stroke()
  write(c,['Mapa','Radio','Avisos','Ajustes'][i],76,y+27,21,i===0?ice:frost)
 }
 c.fillStyle=ice
 c.fillRect(0,12,5,81)
 write(c,'N',706,62,22)
 c.strokeStyle=ice;c.lineWidth=3;c.beginPath();c.arc(706,62,26,0,Math.PI*2);c.stroke()
 c.fillStyle=ice
 c.fillRect(682,360,48,3)
 write(c,'50 m',706,380,15,frost)
}

/** Shared sRGB atlas, built once. Needles, speed, lamps and the navigation
 * arrow are evaluated from the actual instance, with no texture re-upload. */
export function dashboardAtlas(){
 if(typeof document==='undefined')return
 const board=document.createElement('canvas')
 board.width=1536;board.height=1272
 const c=board.getContext('2d',{alpha:false})
 if(!c)return
 c.textAlign='center'
 c.textBaseline='middle'
 for(let i=0;i<3;i++){
  c.save()
  c.translate(0,i*424)
  face(c,i)
  c.translate(768,0)
  navigation(c,i)
  c.restore()
 }
 const texture=new T.CanvasTexture(board)
 texture.name='Instrumentación · Reflejo'
 texture.colorSpace=T.SRGBColorSpace
 texture.flipY=false
 texture.anisotropy=4
 return texture
}

export const panelVarying='varying vec3 vPanel;varying vec2 vBearing;varying float vAwake;\n'

export const digitGLSL=`
float dialBar(vec2 p,vec2 size,float width){
 vec2 q=abs(p)-size;
 return 1.-smoothstep(-width,width,max(q.x,q.y));
}
float digits(vec2 p,float digit,float edge){
 // Seven milled segments of the centre LCD, selected per pixel.
 int code=digit<.5?63:digit<1.5?6:digit<2.5?91:digit<3.5?79:digit<4.5?102:
  digit<5.5?109:digit<6.5?125:digit<7.5?7:digit<8.5?127:111;
 bool up=p.y<0.;
 bool right=p.x>0.;
 int vertical=up?(right?2:32):(right?4:16);
 int horizontal=abs(p.y)<12.5?64:up?1:8;
 p=abs(p);
 float a=(code&vertical)!=0?dialBar(p-vec2(13.,12.5),vec2(4.,9.),edge):0.;
 float b=(code&horizontal)!=0?dialBar(p-vec2(0.,p.y<12.5?0.:25.),vec2(10.,4.),edge):0.;
 return max(a,b);
}
`

export const dashboardGLSL=`
${panelVarying}
uniform sampler2D carDisplays;
${digitGLSL}
vec3 mountedDisplay(vec2 uv,float slot,vec2 world,vec3 driving){
 vec2 p=vec2(uv.x,1.-uv.y);
 float row=floor((slot-.5)*.5);
 float mapScreen=mod(floor(slot+.5)-1.,2.);
 vec2 selectTile=vec2(mapScreen,row);
 vec2 tile=(clamp(p,vec2(.004),vec2(.996))+selectTile)/vec2(2.,3.);
 vec3 col=texture2D(carDisplays,tile).rgb;
 if(mapScreen<.5){
  p*=vec2(768.,296.);
  float edge=max(.84,max(fwidth(p.x),fwidth(p.y))*.539);
  float speed=clamp(abs(driving.z)*3.6,0.,260.);
  bool rev=p.x<240.;
  vec2 rel=p-vec2(rev?152.:616.,148.);
  float rpm=.098+min(.281,speed*.0047)+fract(speed/43.5)*.389;
  float angle=2.35619449+4.71238898*(rev?rpm:speed/260.);
  vec2 f=vec2(cos(angle),sin(angle));
  vec2 local=vec2(dot(f,rel),dot(vec2(-f.y,f.x),rel));
  vec3 pointer=row==1.?vec3(.132,1.43,2.1):vec3(2.4,.043,.012);
  float needle=dialBar(local-vec2(48.,0.),vec2(63.,4.7-local.x*.02),edge);
  col=mix(col,pointer,needle);
  col=mix(col,vec3(.38,.462,.515),1.-smoothstep(8.-edge,8.+edge,length(rel)));
  vec2 centre=p-vec2(384.,113.);
  float places=speed>=99.5?3.:speed>=9.5?2.:1.;
  float cell=clamp(floor(centre.x/42.+places*.5),0.,places-1.);
  centre.x-=(cell+.5-places*.5)*42.;
  float shift=places-cell>2.5?100.:places-cell>1.5?10.:1.;
  float digit=mod(floor(floor(speed+.5)/shift),10.);
  col=mix(col,vec3(1.38,1.51,1.62),digits(centre,digit,edge));
  float gear=driving.z<-.24?1.:abs(driving.z)>.24?3.:2.;
  float underline=dialBar(p-vec2(329.+gear*37.,227.),vec2(11.,2.2),edge);
  col+=underline*vec3(.96,.333,.086);
  vec2 modLight=p-vec2(324.,45.);
  vec2 brake=p-vec2(444.,45.);
  col+=vec3(.027,.91,.29)*driving.x*(1.-smoothstep(8.-edge,8.+edge,length(modLight)));
  col+=vec3(1.28,.062,.015)*driving.y*(1.-smoothstep(2.-edge,2.+edge,abs(length(brake)-8.)));
 }else{
  vec2 pin=vec2(426.,224.)+(world+${glOrigin}-vec2(${extent.x/2}.,${extent.z/2}.))*1.03125;
  vec2 relative=p*vec2(768.,424.)-pin;
  vec2 local=vec2(dot(relative,vBearing),dot(relative,vec2(-vBearing.y,vBearing.x)));
  float triangle=max(max(abs(local.y)*1.69+local.x-20.,-local.x-8.-abs(local.y)*.45),-local.x-15.);
  float edge=clamp(fwidth(relative.x)+fwidth(relative.y),1.,21.)*.377;
  col=mix(col,vec3(1.4),1.-smoothstep(3.-edge,3.+edge,triangle));
  col=mix(col,vec3(2.,.167,.036),1.-smoothstep(-edge,edge,triangle));
 }
 return col;
}
`
