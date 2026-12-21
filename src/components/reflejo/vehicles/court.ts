import { Casting,type Vec } from './casting'
const Q=Math.PI/2,red='#e53921',navy='#1b2b51',ink='#141617',pearl='#f6f7f9',lime='#dcee4f'

export function racket(paddle:boolean){
 const c=new Casting()
 const len=paddle?.493:.735
 const start=paddle?.193:.318
 const top=paddle?.351:.526
 const radius=paddle?.129:.152
 const span=(len-start)/2
 const rim=(a:number,s=1,z=0):Vec=>[s*radius*Math.cos(a)*(paddle?.977+.148*Math.sin(a):1),top+span*Math.sin(a)*s,z]
 if(paddle){
  c.panel(37,3,(u,v)=>rim(u*Q*4,v*.997+.001,.021),navy,true)
  c.panel(37,3,(u,v)=>rim(u*Q*4,v*.997+.001,-.021),navy)
  c.panel(37,2,(u,v)=>rim(u*Q*4,.993,v*.042-.021),red)
  for(const s of [-1,1]){
   c.line(Array.from({length:32},(_,i)=>rim(i*Q/8,.988,s*.021)),.005,lime,32,true)
   for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    if(i*i+j*j>16)continue
    c.pipe([.022*i,.354+.029*j,.022*s],.008,.003,'#4e5067',[Q,0,0],6)
   }
   c.line([[-.063,.329,s*.024],[.021,.441,s*.024],[.09,.372,s*.024]],.006,lime,2)
  }
 }else{
  c.line(Array.from({length:44},(_,i)=>rim(i*4*Q/44)),.013,navy,44,true)
  for(const s of [-1,1]){
   c.line(Array.from({length:15},(_,j)=>rim(-Q*.664+j*.102,1,s*.009)),.004,red,15)
   c.line(Array.from({length:15},(_,j)=>rim(Q+.614+j*.109,1,s*.009)),.004,red,15)
   c.line(Array.from({length:34},(_,j)=>rim(j*Q/8.5,.967,s*.006)),.003,pearl,34,true)
  }
  for(const n of [17,21])for(let i=0;i<n;i++){
   const t=(i+1)/(n+1)*2-1,k=Math.sqrt(1-t*t)
   if(n===17)c.line([[t*radius,top-k*span,.001],[t*radius,top+k*span,.001]],.0015,pearl,1)
   else c.line([[-radius*k,top+t*span,-.001],[radius*k,top+t*span,-.001]],.0013,pearl,1)
  }
 }
 for(const s of [-1,1]){
  const r=rim(-Q+s*.826)
  c.line([[.004*s,.117,0],[.018*s,start-.052,0],[.084*s,start+.04,0],r],.014,navy,8)
 }
 c.pipe([0,.086,0],.024,.172,ink)
 c.pipe([0,.006,0],.03,.012,navy)
 c.pipe([0,.17,0],.027,.017,paddle?lime:red)
 for(let i=0;i<8;i++)c.ring([0,.011+i*.019,0],.024,.002,'#545658',[Q+.11,0,0],10)
 return c.finish()
}

export function basket(){
 const c=new Casting()
 c.ring([0,0,0],.271,.015,red,[Q,0,0],40)
 for(let i=0;i<12;i++){
  const a=i*Q/3
  const p=(r:number,h:number,b=0):Vec=>[r*Math.cos(a+b),h,r*Math.sin(a+b)]
  for(const s of [-1,1]){
   c.line([p(.269,0),p(.221,-.084,s*.26),p(.163,-.168,s*.521),p(.148,-.332)],.004,pearl,6)
  }
 }
 return c.finish()
}

export function basketball(){
 const c=new Casting()
 c.ball([0,0,0],[1,1,1],'#dc6927',[0,0,0],32)
 for(const dir of [1,-1]){
  const list=Array.from({length:34},(_,i):Vec=>{
   const a=4*Q*i/34
   const y=.334+.327*(Math.sin(a)**2)
   const r=Math.sqrt(1-y*y)
   return [Math.cos(a)*r,y*dir,Math.sin(a)*r]
  })
  c.line(list,.019,ink,34,true)
 }
 c.ring([0,0,0],.999,.019,ink,[Q,0,0],36)
 c.ring([0,0,0],.999,.019,ink,[0,Q,0],36)
 return c.finish()
}

export function tennisBall(){
 const c=new Casting()
 c.ball([0,0,0],[1,1,1],lime,[0,0,0],16)
 const path=Array.from({length:44},(_,i):Vec=>{
  const a=i*Q/11,y=.71*Math.cos(2*a)
  const r=Math.sqrt(1-y*y)
  return [Math.cos(a)*r,y,Math.sin(a)*r]
 })
 c.line(path,.037,pearl,44,true)
 return c.finish()
}
