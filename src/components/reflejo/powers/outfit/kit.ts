import * as T from 'three'
import {workshop,H,ivory,cloth,metal,leather,chrome,rubber,webbing,enamel,carbon,reflector,energy,TAU} from '../../figures/kiln'

type V=[number,number,number]
const face:V=[H,0,0],side:V=[0,0,H]
const ink='#233447',sage='#788761',tan='#9f6136',hide='#58361f',fawn='#d9ab66'
const gesso='#ffe2a2',gold='#e6ac46',bronze='#a76f2e',lapis='#082341'
const blue='#24439a',signal='#e62041',volt='#c2fb3e',black='#1e2430',chalk='#f2eddb'
const both=[-1,1]
const {sin,cos}=Math

/** These two patches use the local artwork already present in the district.
 * A stitched backing is part of the silhouette even while the print loads. */
function patch(id:string,round:boolean){
 const map=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load('/district/brands/'+id+'.webp')
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const g=round?new T.CircleGeometry(.065,36):new T.PlaneGeometry(.082,.051)
 const mat=new T.MeshStandardMaterial({map,alphaTest:.47,roughness:.71})
 const badge=new T.Mesh(g,mat)
 badge.name='Bordado '+id
 badge.receiveShadow=true
 return {badge,dispose(){badge.removeFromParent();map.dispose();mat.dispose();g.dispose()}}
}

export function orea(){
 const w=workshop()
 const b=w.bone(w.rig,'Alforja')
 const {puck,bar,lathe}=w
 // Forest canvas, gusseted leather boot and a separate fold-over lid.
 puck(b,ink,webbing,[0,.104,.239],[.167,.097,.219],face,20,.47,.3)
 lathe(b,sage,cloth,[0,0,.285],[
  [-.136,0,0],[-.13,.124,.088],[-.109,.158,.121],[-.075,.163,.125],
  [.078,.172,.132],[.155,.162,.126],[.245,.167,.122],[.294,.151,.093],[.31,0,0]
 ],undefined,28,.419,.01)
 puck(b,hide,leather,[0,-.091,.284],[.17,.053,.131],undefined,24,.413,.264)
 puck(b,tan,leather,[0,-.072,.284],[.171,.036,.132],undefined,24,.413,.264)
 puck(b,ink,webbing,[0,.239,.333],[.171,.104,.096],face,24,.333,.246)
 puck(b,'#657850',cloth,[0,.244,.344],[.167,.098,.088],face,24,.334,.257)
 puck(b,hide,leather,[0,.015,.406],[.143,.039,.096],face,24,.34,.294)
 puck(b,'#948768',cloth,[0,.012,.418],[.136,.032,.088],face,24,.32,.248)
 // Bedroll and the concentric folded canvas visible at either end.
 puck(b,tan,cloth,[0,.347,.279],[.072,.202,.078],side,28,.789)
 for(const s of both){
  for(let i=0;i<5;i++){
   w.hoop(b,i%2?hide:fawn,cloth,[s*.202,.347,.279],.009+.013*i,.0032,side,21)
  }
  puck(b,hide,leather,[s*.11,.347,.279],[.076,.016,.081],side,24,.81)
  puck(b,bronze,metal,[s*.11,.341,.359],[.018,.006,.014],face,12,.48)
  bar(b,tan,leather,[s*.11,.338,.357],[s*.111,.303,.44],.014,.009,true)
  // Soft compression straps and brass closures.
  bar(b,tan,leather,[s*.111,.301,.44],[s*.111,.123,.451],.015,.008,true)
  bar(b,tan,leather,[s*.111,.123,.451],[s*.105,-.068,.448],.014,.008,true)
  bar(b,hide,leather,[s*.105,-.068,.448],[s*.105,-.121,.385],.014,.007,true)
  puck(b,gold,metal,[s*.111,.125,.461],[.023,.005,.026],face,16,.47)
  puck(b,hide,leather,[s*.111,.125,.465],[.017,.003,.018],face,12,.42)
  puck(b,gold,chrome,[s*.111,.121,.469],[.003,.002,.013],face,8)
  for(const y of [.041,.065,.089])puck(b,fawn,leather,[s*.109,y,.456],[.0024,.002,.003],face,7)
  puck(b,ink,cloth,[s*.169,.016,.309],[.048,.118,.074],undefined,16,.651)
  puck(b,hide,leather,[s*.169,.114,.309],[.05,.023,.078],undefined,16,.611)
  puck(b,tan,leather,[s*.169,-.044,.309],[.05,.015,.078],undefined,16,.611)
 }
 // Field bottle, strap and cap. Opposite pocket carries a bound map.
 puck(b,'#63746a',enamel,[.17,.136,.303],[.045,.061,.061])
 puck(b,ink,metal,[.17,.198,.303],[.034,.017,.034])
 puck(b,gold,metal,[.17,.202,.303],[.035,.004,.035])
 puck(b,'#d7c694',cloth,[-.17,.173,.301],[.028,.105,.028])
 puck(b,tan,leather,[-.17,.19,.301],[.03,.018,.03])
 puck(b,ink,webbing,[0,.208,.442],[.073,.008,.073],face,28)
 w.hoop(b,fawn,webbing,[0,.208,.45],.069,.0024,face,26)
 // Double topstitching along the lower pocket and four fastening studs.
 for(const s of both){
  for(const y of [-.034,.014])puck(b,bronze,metal,[s*.106,y,.457],[.005,.002,.005],face,10)
  bar(b,hide,leather,[s*.083,.042,.451],[s*.015,.042,.451],.003)
  bar(b,hide,leather,[s*.083,-.044,.451],[s*.015,-.044,.451],.003)
  bar(b,fawn,webbing,[s*.083,-.038,.451],[s*.015,-.038,.451],.0011)
 }
 puck(b,ink,leather,[0,.002,.45],[.038,.003,.026],face,10,.37)
 puck(b,fawn,reflector,[0,.009,.454],[.008,.002,.008],face,14)
 for(let i=0;i<3;i++)puck(b,ivory,reflector,[0,-.002-i*.005,.454],[.021-.004*i,.002,.0014],face,8,.35)
 const cast=w.fire(1.46)
 const logo=patch('granja-orea',true)
 logo.badge.position.set(0,.208,.451)
 cast.root.add(logo.badge)
 cast.root.name='Orea · mochila de campo'
 return {root:cast.root,update(time:number,pace:number){
  cast.root.rotation.x=.014*sin(time*2.7)+.031*pace*sin(time*12)
  cast.root.rotation.z=.019*pace*sin(time*6)
 },dispose(){logo.dispose();cast.dispose()}}
}

export function runner(s:number){
 const w=workshop()
 const b=w.bone(w.rig,'Horma')
 const {puck,bar,lathe}=w
 // Running shoe. Rocker toe, raised heel, broken tread and a luminous midsole.
 lathe(b,black,rubber,[0,0,0],[
  [-.088,0,0],[-.088,.072,.15,0,-.053],[-.082,.079,.173,0,-.063],
  [-.068,.081,.18,0,-.068],[-.052,.083,.192,0,-.079],[-.045,0,0]
 ],undefined,28,.726)
 lathe(b,chalk,rubber,[0,0,0],[
  [-.067,0,0],[-.067,.079,.181,0,-.069],[-.057,.082,.192,0,-.077],
  [-.039,.084,.198,0,-.079],[-.021,.08,.191,0,-.074],[-.012,0,0]
 ],undefined,28,.724)
 puck(b,volt,energy,[0,-.043,-.075],[.085,.006,.199],undefined,28,.714)
 lathe(b,blue,cloth,[0,0,0],[
  [-.034,0,0],[-.034,.078,.191,0,-.075],[-.003,.075,.187,0,-.078],
  [.013,.073,.164,0,-.064],[.027,.073,.133,0,-.032],
  [.065,.072,.104,0,-.008],[.081,.075,.094],[.09,.071,.091],[.09,0,0]
 ],undefined,24,.748,.0015)
 puck(b,signal,leather,[0,.08,.003],[.077,.018,.093],undefined,22,.771)
 puck(b,'#31457e',cloth,[0,.102,0],[.058,.035,.063],undefined,20,.89)
 puck(b,black,carbon,[0,.099,.003],[.073,.009,.088],undefined,20,.812)
 puck(b,signal,leather,[0,-.006,-.213],[.066,.026,.057],[.08,0,0],18,.678,.41)
 puck(b,ink,leather,[0,.016,.092],[.072,.019,.051],face,18,.491)
 puck(b,volt,energy,[0,.059,.096],[.045,.009,.007],face,16,.43)
 for(let i=0;i<4;i++){
  const y=.023+.013*i,z=-.19+i*.027
  for(const d of both)bar(b,chalk,webbing,[d*.044,y,z],[-d*.044,y+.011,z+.018],.0042)
 }
 for(const d of both){
  const u=d*.076
  // Sidewall Z, sewn into a leather cradle. Smaller flashes on the inside.
  bar(b,chalk,leather,[u,.051,.041],[u,.036,-.104],.009)
  bar(b,chalk,leather,[u,.036,-.104],[u,-.006,.032],.01)
  bar(b,chalk,leather,[u,-.006,.032],[u,-.017,-.133],.008)
  bar(b,signal,leather,[d*.069,.079,.023],[d*.072,-.011,.077],.012)
  for(let i=0;i<6;i++)puck(b,black,carbon,[u,-.069,-.177+i*.044],[.011,.009,.012],side,8,.417)
  for(let i=0;i<3;i++)puck(b,d===s?volt:chalk,reflector,[u,.027+i*.013,.066-i*.005],[.003,.004,.011],side,7)
 }
 const cast=w.fire(1.4)
 cast.root.name='Zona Sport · '+(s===1?'derecha':'izquierda')
 cast.tint.value.set(volt)
 const logo=patch('zonasport',false)
 logo.badge.position.set(0,.018,.113)
 cast.root.add(logo.badge)
 return {root:cast.root,update(time:number,pace:number){
  cast.pulse.value=.34+.067*sin(time*3.2)+.43*pace
 },dispose(){logo.dispose();cast.dispose()}}
}

export function mayor(rear:number){
 const w=workshop()
 const b=w.bone(w.rig,'Insignias')
 const {panel,puck,bar}=w
 const red='#9d2338'
 // Two fitted halves of one sash wrap around the officer's shoulder
 // and the load vest, with a folded silk rosette at the hip.
 function wrap(side:number,color:string,size:number,shift:number,height:number){
  panel(b,color,color===gold?reflector:cloth,[0,0,0],8,34,(t,u)=>{
   const a=-side*t*size+shift
   const x=-.145+.285*u+a*.852
   const y=-.114+.421*u-a*.524
   const fall=Math.min(1,Math.max(0,(u-.712)/.288))
   const hem=Math.max(0,1-u*5)
   const z=side===1?rear+.061-.019*(x/.155)**2-.041*fall*fall-.021*hem:.185-.016*(x/.161)**2-.147*fall*fall
   return [x,y,side*(z+height+.002*cos(a*172))]
  })
 }
 for(const s of both){
  wrap(s,lapis,.056,0,0)
  wrap(s,red,.045,0,.0013)
  for(const edge of both)wrap(s,gold,.004,edge*.046,.0021)
  wrap(s,gesso,.0018,0,.0022)
  const z=s===1?rear+.072:-.196
  puck(b,bronze,metal,[0,.098,z],[.077,.009,.077],face,30)
  for(let i=0;i<16;i++){
   const a=i/16*TAU
   bar(b,i%2?gold:gesso,metal,[.052*sin(a),.098+.052*cos(a),z+s*.008],[.088*sin(a),.098+.088*cos(a),z+s*.008],.006)
  }
  puck(b,gold,metal,[0,.098,z+s*.014],[.064,.006,.064],face,28)
  puck(b,lapis,enamel,[0,.098,z+s*.02],[.052,.004,.052],face,28)
  w.hoop(b,gesso,reflector,[0,.098,z+s*.025],.048,.002,face,26)
  // Sun and three engraved lines of the harbour.
  puck(b,gold,reflector,[0,.112,z+s*.027],[.02,.003,.02],face,20)
  for(let i=0;i<3;i++)puck(b,gesso,reflector,[0,.098-i*.01,z+s*.031],[.033-.003*i,.002,.0028],face,10,.342)
  puck(b,gold,metal,[s*.177,.294,.014],[.082,.022,.111],undefined,20,.623,.26)
  puck(b,lapis,cloth,[s*.177,.311,.014],[.073,.012,.104],undefined,20,.679)
  for(let i=-1;i<=1;i++)puck(b,ivory,reflector,[s*.173,.324,.012+i*.04],[.022,.003,.007],undefined,10,.51)
  for(let i=0;i<9;i++){
   const z=.015+(i-4)*.021
   bar(b,gold,metal,[s*.242,.302,z],[s*.261,.236+.006*cos(i*3),z-.004],.006)
  }
 }
 // A continuous folded return under the arm with a brass rosette.
 for(const sign of both){
  const upper=sign===1
  const x=upper?.142:-.145
  const start=upper?-.025:-.18
  const end=upper?rear+.009:rear+.025
  const y=upper?.307:-.114
  const slope=-.615
  for(const stripe of [0,-1,1]){
   const paint=stripe?gold:red
   panel(b,paint,stripe?reflector:cloth,[0,0,0],4,13,(t,u)=>{
    const dx=-sign*t*(stripe?.003:.045)+stripe*.039
    return [x+dx+sign*.018*sin(u*Math.PI),y+dx*slope+sign*(.019*sin(u*Math.PI)+.003*Math.abs(stripe)),start+(end-start)*u]
   })
  }
 }
 puck(b,gold,metal,[-.153,-.118,-.184],[.032,.008,.032],face,16)
 puck(b,red,enamel,[-.153,-.118,-.192],[.023,.004,.023],face,16)
 puck(b,gesso,reflector,[-.153,-.118,-.197],[.008,.003,.008],face,12)
 const cast=w.fire(1.52)
 cast.root.name='Alcaldía · medalla y banda'
 return {root:cast.root,update(time:number,pace:number){
  cast.root.rotation.z=sin(time*7.7)*.006*pace
 },dispose:cast.dispose}
}
