import * as T from 'three'

export type TennisEvent={
 kind:'join'|'leave'|'hit'|'point'
 n:number;a:number;b:number;x:number;y:number;z:number;target:number;power:number
}
export const net=93.37,axis=-49.197,clay=.161,radius=.049,base=clay+radius
export const side=(seat:number,west:number,east:number)=>seat<0?0:seat===west?-1:seat===east?1:0
export function nearCourt(p:{x:number;y:number;z:number}){
 return Math.abs(p.x-net)<15.59&&Math.abs(p.z-axis)<8.45&&p.y>-.36&&p.y<3.36
}
export function validTennisEvent(e:TennisEvent){
 return !!e&&['join','leave','hit','point'].includes(e.kind)
  &&Number.isInteger(e.n)&&e.n>=0&&e.n<=100000
  &&Number.isInteger(e.a)&&Number.isInteger(e.b)&&e.a>=0&&e.a<=99&&e.b>=0&&e.b<=99
  &&[e.x,e.y,e.z,e.target,e.power].every(Number.isFinite)
  &&e.power>=0&&e.power<=1&&Math.abs(e.target)<=5
  &&Math.abs(e.x-net)<16.2&&Math.abs(e.z-axis)<9.1&&e.y>=0&&e.y<4.2
}

const {abs,sqrt,max,min}=Math
const g=9.81
export function launch(e:TennisEvent,serve:boolean,shooter:number){
 const sx=e.x,sz=e.z,h=max(.03,e.y-base)
 const tx=net-shooter*(serve?5.86:8.31+2.17*e.power)
 const tz=axis+e.target
 const length=Math.hypot(tx-sx,tz-sz)
 const progress=T.MathUtils.clamp((net-sx)/(tx-sx),.012,.988)
 // Choose loft for net clearance, then solve the first bounce exactly.
 const netHeight=1.54+.19*(1-e.power)+.026*abs(T.MathUtils.lerp(sz,tz,progress)-axis)
 const clearance=sqrt(max(.01,2*(netHeight-base-h*(1-progress))/(g*progress*(1-progress))))
 const first=max(clearance,min(1.93,max(.72,length/(12.2+e.power*3.58))))
 const vertical=g*first*.5-h/first
 const rise=min(5.58,(g*first-vertical)*.639)
 const second=2*rise/g
 const vx=(tx-sx)/first,vz=(tz-sz)/first
 const out=abs(e.target)>(serve?4.143:4.16)
 const finish=out?first:first+second
 function at(t:number,p:T.Vector3){
  const u=T.MathUtils.clamp(t,0,finish)
  if(u<first)return p.set(sx+u*vx,base+h+u*vertical-g*u*u*.5,sz+u*vz)
  const elapsed=u-first
  return p.set(tx+vx*elapsed*.713,base+rise*elapsed-g*elapsed*elapsed*.5,tz+vz*elapsed*.713)
 }
 return {first,second,finish,at,out,tx,tz,serve,shooter}
}

export function marker(a:number,b:number){
 if((Math.max(a,b)>=4&&Math.abs(a-b)>1)||Math.max(a,b)===99)return a>b?-1:1
 return 0
}

export function score(a:number,b:number){
 const winner=marker(a,b)
 if(winner)return winner<0?'Juego oeste':'Juego este'
 if(a>=3&&b>=3)return a===b?'Iguales':a>b?'V · 40':'40 · V'
 const p=['0','15','30','40']
 return p[a]+' · '+p[b]
}
