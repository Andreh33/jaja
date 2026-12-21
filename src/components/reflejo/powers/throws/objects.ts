import * as T from 'three'
import {Cast,random,cos,sin,abs,tau,type Vec,type Model} from './kit'

export function appliance():Model{
 const root=new T.Group()
 root.name='Precios Locos · Frigorífico'
 const cabinet=new Cast()
 cabinet.box('#bcc3c5',[0,0,-.047],[.843,1.947,.734],undefined,.059)
 cabinet.box('#e2e3dc',[0,0,.323],[.771,1.85,.042],undefined,.026)
 for(let i=0;i<5;i++){
  const y=-.627+i*.321
  cabinet.box('#889a9d',[0,y,.346],[.705,.025,.048])
  for(let j=0;j<4;j++)cabinet.tube(j%3?'#cedcdb':'#917958',[-.27+.169*j,y+.021,.357],[-.27+.169*j,y+.193,.357],.053)
 }
 cabinet.box('#24272a',[0,0,-.417],[.767,1.72,.05],undefined,.016)
 for(let i=0;i<21;i++)cabinet.box('#464c4b',[0,-.767+i*.076,-.459],[.712,.024,.044])
 for(const s of [-1,1]){
  cabinet.tube('#8e6949',[s*.27,.793,-.481],[s*.27,-.78,-.481],.014)
  cabinet.box('#262627',[s*.324,-.993,0],[.09,.051,.61])
 }
 const shell=cabinet.mesh('Condensador y carcasa',.36)
 root.add(shell)
 const door=(upper:boolean)=>{
  const panel=new Cast(),h=upper?1.14:.739
  panel.box('#262b2c',[-.395,0,-.041],[.779,h,.047],undefined,.021)
  panel.box('#d9dedd',[-.395,0,.027],[.793,h,.097],undefined,.042)
  panel.box('#8f999c',[-.743,0,.092],[.038,h*.69,.046],undefined,.014)
  panel.box('#f5faf9',[-.748,0,.107],[.022,h*.67,.025],undefined,.01)
  if(upper){
   panel.box('#232928',[-.408,.154,.078],[.234,.306,.019],undefined,.009)
   panel.box('#192123',[-.408,.142,.089],[.184,.195,.015])
   panel.box('#89ebeb',[-.408,.271,.098],[.123,.013,.006])
   panel.box('#5d6260',[-.188,.427,.077],[.136,.032,.006])
   panel.box('#bb2f1e',[-.591,.331,.089],[.089,.123,.007],[0,0,.27])
   panel.oval('#f5b528',[-.639,.42,.094],[.05,.05,.009])
  }
  const flap=panel.mesh(upper?'Puerta del frigorífico':'Congelador',.52)
  flap.position.set(.395,upper?.381:-.57,.412)
  root.add(flap)
  return flap
 }
 const cold=door(true),ice=door(false)
 return {root,move(t,flight,bump){
  cold.rotation.y=.026+.051*abs(sin(t*4.3))*flight+1.33*bump
  ice.rotation.y=.031+.236*bump*(1+sin(t*12))
  shell.scale.set(1+.076*bump,1-.184*bump,1+.046*bump)
  cold.rotation.z=-.118*bump;ice.rotation.z=.062*bump
 }}
}

export function melon():Model{
 const root=new T.Group()
 root.name='Megías · Sandía'
 const fruit=new Cast()
 fruit.oval('#17411e',[0,0,0],[.563,.528,.61],undefined,24)
 const r=random(71)
 for(let i=0;i<14;i++){
  const a=i*tau/14
  const w=.125+.129*r()
  fruit.shell(i%3?'#769a36':'#95b940',[0,0,0],[.569,.536,.617],a,w)
  fruit.shell('#3a6922',[0,0,0],[.569,.534,.616],a+w,.063)
  for(let j=0;j<7;j++){
   const h=r()*1.76-.88,p=Math.sqrt(1-h*h)
   fruit.oval('#acc354',[-.568*p*cos(a),h*.533,.613*p*sin(a)],[.016,.031,.013],undefined,5)
  }
 }
 fruit.tube('#696333',[0,.522,0],[.046,.6,.019],.024,.012)
 fruit.oval('#ba953c',[0,-.519,0],[.068,.022,.071])
 const rind=fruit.mesh('Corteza')
 root.add(rind)
 return {root,move(t,flight,bump){
  rind.scale.set(1+.14*bump,1-.28*bump,1+.098*bump)
 }}
}

export function burger():Model{
 const root=new T.Group()
 root.name='Gigantes · Hamburguesa'
 const r=random(281)
 const lo=new Cast(),mid=new Cast(),hi=new Cast()
 lo.oval('#a3541b',[0,-.409,0],[.785,.162,.792],undefined,24)
 lo.oval('#ecc071',[0,-.343,0],[.796,.088,.796],undefined,24)
 hi.oval('#c67c2f',[0,.294,0],[.813,.315,.813],undefined,24)
 hi.tube('#eab968',[0,.232,0],[0,.32,0],.801,.793,32)
 for(let i=0;i<66;i++){
  const a=r()*tau,rad=Math.sqrt(r())*.72,y=.297+.311*Math.sqrt(1-(rad/.813)**2)
  hi.oval('#f2dc9e',[cos(a)*rad,y,sin(a)*rad],[.016,.012,.043],[.32*sin(a),r()*tau,-.25*cos(a)],6)
 }
 for(let i=0;i<22;i++){
  const a=i*tau/22
  lo.oval(i%2?'#7d9d2b':'#9ab83b',[.694*sin(a),-.25+.034*sin(3*a),.694*cos(a)],[.161,.049,.216],[.25*sin(i),a,.112])
  mid.oval(i%2?'#834226':'#633116',[.666*sin(a),-.064,.666*cos(a)],[.134,.135,.164],undefined,9)
 }
 mid.tube('#72381f',[0,-.192,0],[0,.012,0],.776,.766,28)
 mid.box('#ffb224',[0,.029,0],[1.257,.067,1.304],[.028,.432,0],.023)
 for(let i=0;i<6;i++){
  const a=i*tau/6,x=sin(a)*.496,z=cos(a)*.496
  mid.tube('#ad2114',[x,.073,z],[x,.15,z],.314,.31,18)
  mid.tube('#e14323',[x,.15,z],[x,.163,z],.289,.292,18)
  hi.ring('#c69ac3',[x,.177,z],.23,.032,[1.57,.1,.203],16)
  hi.tube('#6f8d2a',[x*.9,.177,z*.9],[x*.9,.216,z*.9],.203,.19,14)
 }
 const parts=[lo.mesh('Pan y lechuga'),mid.mesh('Carne y queso'),hi.mesh('Cebolla y sésamo')]
 root.add(...parts)
 return {root,move(t,flight,bump){
  parts.forEach((p,i)=>{
   p.position.y=(i-1)*(.016+.178*bump+.023*flight*(1+sin(t*18)))
   p.rotation.z=(i-1)*(.08*flight*sin(t*9)+bump*.33)
   p.rotation.y=(i-1)*t*.224
  })
 }}
}

export function saw():Model{
 const root=new T.Group(),disk=new Cast()
 root.name='05 Maquinaria · Sierra de corte'
 disk.tube('#a8afb1',[0,0,-.044],[0,0,.044],.81,.81,64)
 disk.ring('#dedfd5',[0,0,0],.807,.041)
 for(let i=0;i<33;i++){
  const a=i*tau/33
  const point=(r:number,z=0):Vec=>[r*cos(a),r*sin(a),z]
  disk.box('#e0d9c2',point(.859),[.135,.121,.074],[0,0,a+.49])
  disk.box('#5b6060',point(.924),[.046,.111,.094],[0,0,a+.49])
  for(const s of [-1,1]){
   if(i%3===0)disk.tube('#303433',point(.636,.046*s),point(.636,.052*s),.052)
   disk.box('#747c82',point(.751,.046*s),[.136,.012,.006],[0,0,a-.37])
  }
 }
 for(const s of [-1,1]){
  disk.ring('#676961',[0,0,.046*s],.55,.007)
  disk.ring('#d54614',[0,0,.046*s],.424,.031)
  disk.ring('#e49b20',[0,0,.046*s],.327,.032)
  disk.tube('#bf471d',[0,0,.046*s],[0,0,.085*s],.278,.273,28)
  disk.tube('#2e3031',[0,0,.083*s],[0,0,.143*s],.094,.083,6)
 }
 const wheel=disk.mesh('Disco dentado',.71)
 wheel.rotation.y=Math.PI/2
 root.add(wheel)
 return {root,move(t){wheel.rotation.z=-t*35.13}}
}
