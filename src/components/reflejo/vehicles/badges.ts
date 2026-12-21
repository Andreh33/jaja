import {Casting,type Vec} from './casting'
import {Q,sides} from '../city/kit'
const steel='#9cabb2',graphite='#252a31',black='#14171c',silver='#d2dbe4',ruby='#c72b35'

/** Screen reliefs on the comparator and the RS Journal desk. */
export function blueprint(suv:boolean){
 const c=new Casting()
 const x=suv?-.312:-.301
 const arc=suv?.116:.107
 const shape:Vec[]=suv?[[-.464,.076,0],[-.474,.167,0],[-.418,.298,0],[-.423,.334,0],[-.256,.349,0],[.011,.347,0],[.231,.227,0],[.407,.202,0],[.485,.158,0],[.496,.074,0]]:[[-.482,.076,0],[-.481,.207,0],[-.43,.284,0],[-.426,.325,0],[-.264,.332,0],[.072,.329,0],[.237,.227,0],[.431,.187,0],[.49,.136,0],[.492,.071,0]]
 c.line(shape,.006,silver,24)
 c.block([0,.076,0],[.419,.014,.014],steel,0)
 c.line([[-.423,.218,0],[-.273,.213,0],[.073,.203,0],[.281,.207,0],[.451,.185,0]],.004,steel,7)
 c.line([[-.38,.222,0],[-.34,.311,0],[-.118,.317,0],[.039,.312,0],[.189,.225,0],[-.38,.222,0]],.004,steel,10)
 c.line([[-.105,.315,0],[-.101,.223,0]],.005,steel,2)
 c.line([[-.101,.21,0],[-.097,.087,0]],.003,steel,2)
 c.line([[.168,.214,0],[.172,.081,0]],.003,steel,2)
 c.block([-.482,.183,0],[.066,.022,.021],ruby,0)
 c.block([.463,.151,0],[.062,.019,.021],silver,0)
 for(const s of sides){
  c.ring([x*s,.083,0],arc,.006,steel)
  c.pipe([x*s,.083,0],arc*.792,.021,black,[Q,0,0])
  c.ring([x*s,.083,.012],arc*.563,.009,silver)
  c.pipe([x*s,.083,.018],arc*.203,.013,steel,[Q,0,0],8)
 }
 return c.finish()
}

export function keyFob(){
 const c=new Casting()
 c.block([0,0,-.013],[.048,.022,.091],steel,.009)
 c.block([0,.005,-.013],[.041,.019,.087],graphite,.008)
 c.block([0,.011,-.013],[.037,.009,.071],black,.004)
 for(let i=0;i<3;i++){
  const z=-.036+i*.022
  c.block([0,.016,z],[.031,.004,.018],graphite,.001)
  c.block([0,.019,z],[.009,.002,.006],silver,0)
  c.block([-.003,.019,z-.004],[.003,.002,.003],silver,0)
 }
 c.ring([0,.003,.031],.009,.002,steel,[Q,0,0],10)
 c.ring([0,.009,.057],.022,.0017,silver,[Q+.111,.034,0],17)
 c.block([-.016,.004,-.047],[.004,.003,.007],ruby,0)
 return c.finish()
}
