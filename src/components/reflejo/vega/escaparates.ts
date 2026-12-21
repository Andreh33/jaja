import type { Shopfront } from './shopfront'

// Material numbers shared by the sector's instanced geometry. These stores
// use the same two geometry batches and the existing sign atlas as the street.
const plaster=1,plinth=2,shutter=4,pane=6,ribbed=7,iron=9,disc=11,metal=13,stone=15
const cladding=16,foyer=19,screen=22,lamp=27
const dark=0x262524,silver=0xbebdb5,snow=0xeeeae0,ink=0x17181a
const ends=[-1,1]

/** The reveal is real geometry. The last plane adds a second, parallax
 * interior and street reflections without needing a second camera. */
function framing({run,put}:Shopfront,x:number,b:number,t:number,width:number,trim:number,z:number){
 const height=t-b,y=(b+t)*.5
 put(x,y,z-.076,width+.002,height,0,trim,foyer,.64,.98)
 for(const s of ends){
  run(x+s*(width*.5-.021),y,z,.044,height,.113,trim,metal)
  run(x,y+s*(height*.5-.024),z,width-.086,.05,.106,trim,metal)
 }
}

function handle({put,run}:Shopfront,x:number,y:number,z:number){
 // Bent brushed aluminium pull with short standoffs.
 for(const s of ends){
  put(x-.058,y+.078*s,z,.046,.221,.044,silver,metal,.667,1.1,-s*.64)
  run(x,y+s*.152,z-.005,.037,.036,.088,0x646363,metal)
 }
}

function numeral({run,label}:Shopfront,x:number,y:number,z:number,n:string){
 const width=n.length>1?.217:.142
 run(x,y,z,width+.025,.188,.021,0x5e5953,metal)
 run(x,y,z+.004,width,.17,.016,snow)
 label(x,y,z+.008,width-.043,.157,n,'tile')
}

function light({run,put}:Shopfront,x:number,y:number,z:number){
 run(x,y+.059,z-.015,.077,.086,.061,dark,metal)
 put(x,y,z,.082,.062,.082,silver,metal,.681,.872,0,-.483)
 put(x,y-.016,z+.016,.065,.028,0,snow,lamp)
}

function mannequin({put}:Shopfront,x:number,b:number,z:number,tee:number,pants:number,shorts:boolean){
 // Window dress forms. Layered silhouettes remain legible through the glass
 // at a street's width and are inexpensive even when seen edge on.
 const pale=0xd4cfc5
 function fabric(u:number,v:number,d:number,w:number,h:number,c:number,r=0,value=.94,k=0){
  put(x+u,b+v,z+d,w,h,0,c,k,.568,value,r)
 }
 const hem=shorts?.537:.122
 for(const s of ends){
  fabric(s*.094,.451,.002,.091,.812,pale,-s*.037)
  fabric(s*.086,.044,.004,.098,.067,pale)
  fabric(s*.076,(.87+hem)*.5,.008,.148,.87-hem,pants,-s*.044)
  fabric(s*.079,hem+.016,.011,.147,.027,pants,-s*.043,.844)
  fabric(s*.142,.788,.013,.012,.231,pants,-s*.081,1.42)
  fabric(s*.19,1.084,.008,.062,.271,pale,s*.194)
  fabric(s*.216,.864,.009,.057,.237,pale,s*.013)
  fabric(s*.202,.72,.012,.068,.108,pale,-s*.206,.794,disc)
  if(shorts)fabric(s*.19,1.14,.017,.106,.176,tee,s*.346)
  fabric(s*.108,1.212,.016,.155,.066,tee,-s*.277)
  fabric(s*.119,.912,.023,.049,.223,tee,-s*.078)
 }
 fabric(0,1.269,.013,.118,.123,pale)
 fabric(0,1.008,.021,.301,.43,tee)
 fabric(0,1.143,.023,.347,.151,tee)
 fabric(0,1.235,.028,.113,.048,dark,0,.672,disc)
 fabric(0,1.239,.031,.102,.043,pale,0,.978,disc)
 fabric(.084,1.128,.033,.039,.014,snow,-.094)
}

function boot({put}:Shopfront,x:number,b:number,z:number,c:number){
 put(x,b,z,.261,.027,0,0xedece3,0,.486,1)
 put(x-.029,b+.041,z+.003,.201,.072,0,c,0,.74,1.08,-.028)
 put(x+.057,b+.042,z+.006,.14,.054,0,c,disc,.61,1.1,-.324)
 put(x-.069,b+.088,z+.007,.105,.044,0,0x323336,disc,.72,1.04)
 put(x-.011,b+.044,z+.009,.069,.014,0,0xc0b29c,0,.845,1,.453)
 put(x+.04,b+.073,z+.009,.041,.013,0,0xdedbc8,0,.72,.95,-.348)
}

function condenser({run,put}:Shopfront,x:number,y:number,z:number){
 run(x,y,z,.821,.553,.316,0xc1beb1)
 put(x-.097,y,z+.006,.449,.449,0,0x88847b,disc)
 put(x-.097,y,z+.009,.417,.417,0,0x413f3c,disc)
 for(let j=0;j<21;j++)put(x-.097,y,z+.01,.006,.42,0,0xada99c,metal,.81,1,j*Math.PI/21)
 put(x-.097,y,z+.014,.102,.102,0,0xd8d2bf,disc)
 put(x+.255,y+.023,z+.005,.203,.39,0,0xaaa799,plaster)
 for(const s of ends)run(x+s*.272,y-.293,z-.047,.036,.048,.347,0x78746b,iron)
}

// Silos, 3. Buff stucco, muted plum stone, the open-faced lettering and
// the condenser over the right display follow Zona Sport's own shop photo.
function sport(d:Shopfront){
 const {f:{w,h},run,put,label,logo}=d
 const plum=0x8c6b64,buff=0xe6c699,bronze=0xbfb5a7
 const fascia=2.486
 put(0,h*.5,.074,w-.005,h,.071,plum,plaster,.627,.962)
 put(0,(h+fascia)*.5,.077,w-.007,h-fascia,0,buff,plaster,1,.861)
 put(0,h-.254,.231,w,.512,.221,plum,plaster,.484,1)
 run(0,h-.031,.273,w,.059,.286,0x6a5654,stone)
 run(0,h-.558,.541,w,.092,.524,0x785957)
 run(0,h-.611,.504,w,.04,.498,0x423633,metal)
 condenser(d,1.294,h-.279,.552)
 label(0,2.936,.119,2.96,.437,'ZONA SPORT','civic')
 // Brushed roller shutter box and offset glass door, as in the photo.
 run(0,.103,.371,1.413,.204,.328,0x988b81,stone)
 framing(d,0,.205,2.167,1.316,bronze,.203)
 run(.159,1.185,.218,.088,1.974,.051,bronze,metal)
 run(0,.285,.215,1.272,.077,.037,bronze,metal)
 handle(d,.121,1.266,.295)
 run(0,2.302,.302,1.36,.274,.251,bronze,metal)
 run(0,2.172,.306,1.377,.028,.154,0x81796e,metal)
 logo(0,2.303,.308,.376,.232,bronze)
 put(.392,.831,.15,.166,.166,0,0xc89444,disc)
 put(.392,.831,.157,.128,.128,0,0xb33428,disc)
 put(-.523,1.945,.15,.145,.145,0,0x973b2b,disc)
 put(.021,1.957,.157,.123,.179,0,0xdfa351)
 numeral(d,-.886,2.251,.113,'3')
 for(const s of ends){
  const u=w*.289*s,width=w*.309
  run(u,1.392,.127,width+.113,2.14,.084,0xd6c9b8,stone)
  framing(d,u,.341,2.422,width,0xe3dccd,.212)
  run(u,.324,.232,width+.125,.054,.165,0xac9787,stone)
  put(u,1.556,.149,.916,1.385,0,0x584732,plaster,.391,.891)
  logo(u,2.017,.156,.703,.447,0x584732)
  for(const a of ends){
   light(d,u+a*.574,2.314,.219)
   for(let j=0;j<8;j++){
    const c=[0x3e4e63,0x5a5552,0x7d8480,0x444849][j%4]
    const b=.51+j*.179
    put(u+a*.862,b,.153,.456,.025,0,0x857a63)
    if(j%3===0)boot(d,u+a*.818,b+.025,.154,c)
    else put(u+a*.864,b+.062,.157,.328,.085,0,c,0,.634,.949,Math.sin(j*.974+a)*.052)
    if(j%3===2)put(u+a*.864,b+.119,.162,.302,.048,0,s===a?0x9b816c:0x848786,0,.574,.931,Math.cos(j*.537+a)*.04)
   }
  }
  mannequin(d,u-.012,.414,.16,s<0?0xb5cabc:0x9caea1,s<0?0x232e36:0x677771,s>0)
  for(const a of ends){
   const x=u+a*.628
   put(x,.468,.206,.387,.136,0,a*s>0?0x345074:0xa67144)
   put(x,.55,.207,.403,.026,0,0xdad7ca)
   boot(d,x,.584,.211,a===s?0xc88066:0x4e6d85)
   put(x,.754,.21,.023,.231,0,0xaea490,metal)
   put(x,.871,.21,.299,.026,0,0xbaa990,metal)
   boot(d,x,.908,.217,0xbaafa1)
  }
  put(u+.281,.554,.207,.24,.254,0,s>0?0x85352e:0xd9d3be,disc)
  put(u+.257,.613,.213,.108,.038,0,0xede6cb,disc,1,1,.434)
  if(s<0)for(let k=0;k<6;k++){
   const a=k*1.257-.388,r=k===5?0:.092
   put(u+.28+Math.cos(a)*r,.548+Math.sin(a)*r,.228,.056,.055,0,0x302f2e,disc,.848,.962)
  }
 }
}

// The road-side blade is two-sided. The face is perpendicular to the
// pavement, so a learner approaching from the square also sees the L.
function learner({run,blade}:Shopfront,x:number,y:number){
 run(x,y,.736,.094,.653,.644,0xccc8ba,metal)
 for(const s of ends){
  const u=x+.051*s
  blade(u,y,.422,.573,.617,.01,snow,Math.PI*.5)
  blade(u+.008*s,y+.04,.418,.511,.465,.01,0x0872b4,Math.PI*.5)
  blade(u+.016*s,y+.035,.417+s*.107,.089,.357,.01,snow,Math.PI*.5)
  blade(u+.016*s,y-.103,.417,.289,.081,.01,snow,Math.PI*.5)
  blade(u+.016*s,y-.232,.417,.303,.019,.01,0x584880,Math.PI*.5)
 }
}

// Practicante Alfonso González. The centre of the shop is to the left of the
// apartment entrance. The two upper storeys are an interpretation of the
// visible balcony sill and the cadastral volume, not a photograph.
function upper(d:Shopfront){
 const {f:{w,h},run,put}=d
 const colour=0xe6c595
 const step=(h-3.512)*.5
 put(0,h*.5,.087,w-.004,h,.083,colour,plaster,.762,.999)
 for(let row=0;row<2;row++){
  const y=3.512+row*step
  for(let i=0;i<5;i++){
   const x=(i-2)*w*.197
   const walk=i%2===0
   const width=walk?1.493:1.16
   const b=y+(walk?.171:1.002)
   const top=y+2.381
   const length=top-b
   put(x,(b+top)*.5,.098,width+.231,length+.218,0,0xf5ebd9,plaster)
   put(x,(b+top)*.5,.125,width,length,0,0x654e40,pane,.672,.98,0,0,.517+.187*i+.136*row)
   const curtain=(.131+((row*5+i)*.647)%1*.561)*length
   put(x,top-curtain*.5,.129,width-.057,curtain,0,0xd4cab2,shutter)
   if(!walk){
    run(x,b-.031,.192,width+.169,.078,.131,snow,stone)
    continue
   }
   const depth=.461,span=1.997
   for(let j=0;j<3;j++)run(x,y-.145+.087*j,depth+j*.074,span-.18+.126*j,.092,depth+j*.074,snow,stone)
   run(x,y+.094,depth+.167,span+.139,.058,depth+.167,0x5c5451,stone)
   put(x,y+.529,depth+.146,span,.838,0,ink,screen)
   for(const a of ends)put(x+a*(span-.028)*.5,y+.519,depth+.139,.038,.851,0,dark,iron)
   run(x,y+.948,depth+.167,span+.021,.055,.059,ink,iron)
  }
 }
 run(0,h-.172,.271,w,.122,.205,0xe6ded1,stone)
 run(0,h-.053,.359,w,.108,.352,0xa98969,stone)
}

function agora(d:Shopfront){
 const {f:{w},run,put,logo,plant,label}=d
 upper(d)
 const face=0x5a5045,base=0x363430
 put(0,1.683,.137,w-.005,3.368,.053,0x9d958b,plinth,.669,.984)
 put(0,.239,.149,w-.011,.486,.054,0x524f4d,stone,.636,.962)
 const x=-w*.248,entry=x-1.534,window=x+1.238
 // Continuous dark reveal, polished doorstep and slim brushed reveals.
 put(x,1.677,.17,w*.492,3.357,.066,face,plaster,.684,1.041)
 put(x,.233,.206,w*.492,.465,.127,base,stone,.66,.952)
 const width=2.382
 run(entry,.123,.439,width+.091,.24,.374,0x898178,plinth)
 framing(d,entry,.245,2.788,width,silver,.272)
 run(entry+.181,1.206,.259,.069,1.98,.038,0xa59f94,metal)
 handle(d,entry+.27,1.179,.321)
 put(entry+.05,1.758,.231,.135,.133,0,0x853028,disc)
 put(entry+.05,1.758,.235,.093,.017,0,snow)
 put(entry+.05,1.488,.23,.235,.359,0,0x3c3934)
 for(let i=0;i<5;i++)put(entry+.05,1.586-i*.04,.238,i%2===0?.178:.135,.008,0,0xb9b4a9)
 put(entry,2.415,.28,width-.09,.625,0,ink,screen)
 run(entry,2.104,.309,width-.017,.067,.067,ink,iron)
 run(entry,2.959,.343,width+.326,.609,.239,0x3b3a38,metal)
 logo(entry,2.956,.351,width+.281,.554,0xf5f2ee)
 learner(d,x-3.052,2.953)
 plant(entry-.826,.454,.36,.748)
 framing(d,window,.463,2.948,2.89,0xb4a58c,.267)
 run(window,.427,.357,3.042,.083,.194,base,stone)
 for(let i=0;i<4;i++)light(d,window+(i-1.5)*.666,2.814,.229)
 put(window+.696,1.014,.204,.417,.294,0,0x3c3934,disc)
 put(window+.696,.821,.205,.415,.375,0,0x3c3934)
 put(window+.696,.557,.206,.074,.233,0,0x777774,metal)
 put(window-.922,1.942,.208,.519,.644,0,0x365466,0,.697,.967)
 put(window-.922,2.035,.215,.263,.263,0,0x466389,disc)
 put(window-.922,2.025,.218,.193,.055,0,snow)
 put(window-.844,2.053,.221,.069,.061,0,snow,0,.91,.944,-.794)
 put(window-.844,1.994,.221,.069,.061,0,snow,0,.91,.944,.794)
 label(window-.917,1.763,.224,.463,.149,'A  B  C','brass')
 // A desk, class display and a small red driving-school car on the sill.
 put(window-.344,.884,.238,1.819,.066,0,0xae845a)
 put(window-.548,.659,.228,1.171,.423,0,0x715540)
 for(const a of ends)put(window-.344+.863*a,.639,.228,.045,.428,0,0x99978c,metal)
 put(window-.367,1.152,.213,.069,.481,0,dark,metal)
 put(window-.367,1.222,.218,.545,.328,0,ink,metal)
 put(window-.367,1.232,.224,.492,.28,0,0x384750)
 put(window+.402,.957,.231,.338,.116,0,0xefe4cb,ribbed)
 for(const a of ends){
  put(window+.31+a*.148,.524,.227,.098,.098,0,ink,disc)
  put(window+.31+a*.148,.524,.233,.048,.048,0,silver,disc)
 }
 put(window+.31,.581,.221,.459,.093,0,0xb63b25,metal)
 put(window+.298,.627,.223,.286,.138,0,0xb63b25,disc)
 put(window+.293,.645,.229,.192,.069,0,dark,disc)
 put(window+.286,.651,.233,.014,.078,0,0xae4631,metal)
 numeral(d,x-.051,1.999,.214,'2')
 // The adjoining portico faces the plaza. Keep it separate from Ágora.
 for(const c of [1.759,5.038]){
  framing(d,c,.453,2.769,2.457,0x4b4945,.257)
  run(c,.427,.334,2.582,.071,.213,0x6f6a63,stone)
  put(c,1.549,.178,2.329,.344,0,0xc0c0a9,ribbed)
 }
 put(3.441,3.018,.181,6.171,.386,0,0x506048,metal)
 for(const c of [1.759,5.038])put(c,2.508,.21,2.363,.423,0,0xb8b8b2,shutter)
 run(0,3.16,.223,.064,1.211,.076,0x533f35,metal)
}

function washer({put}:Shopfront,x:number,b:number,z:number,caseColour:number){
 put(x,b+.389,z,.554,.771,0,caseColour,0,.756,1)
 put(x,b+.373,z+.013,.557,.026,0,0x898b85,metal)
 put(x,b+.347,z+.021,.443,.443,0,0x575b5b,disc,.561,1.092)
 put(x,b+.347,z+.023,.391,.391,0,0xacb1b1,disc,.741,.976)
 put(x,b+.347,z+.027,.333,.333,0,0x343a3b,disc,.346,1.37)
 put(x+.039,b+.407,z+.032,.163,.044,0,0x838a89,disc,.557,1.135,-.472)
 put(x,b+.641,z+.012,.551,.015,0,0x8c8a83)
 put(x-.157,b+.711,z+.019,.167,.041,0,0x8e918c,metal)
 put(x+.146,b+.706,z+.019,.174,.079,0,0x353534)
 put(x,b+.712,z+.037,.081,.081,0,0x777976,disc)
}

function fridge({put}:Shopfront,x:number,b:number,z:number,c:number){
 put(x,b+.889,z,.597,1.773,0,c,0,.66,1)
 put(x,b+.607,z+.007,.6,.04,0,0x484842,metal)
 put(x-.235,b+1.024,z+.018,.025,.584,0,0x666762,metal)
 put(x-.235,b+.377,z+.018,.025,.317,0,0x666762,metal)
 put(x,b+1.323,z+.018,.13,.299,0,dark)
 put(x,b+1.396,z+.024,.081,.018,0,0xb0deec)
 put(x+.19,b+1.6,z+.024,.127,.21,0,snow)
 for(let i=0;i<4;i++)put(x+.157+i*.006,b+1.663-i*.029,z+.029,.044+i*.012,.023,0,[0x44784c,0x89b460,0xf2bc36,0xb94721][i])
}

// Ronda del Valle, 64. Architectural interpretation of the shop envelope
// with its own brand and stock, without invented prices or opening hours.
function offers(d:Shopfront){
 const {f:{w,h},put,run,label,logo}=d
 const frame=0x444543,bone=0xdedbcf,red=0xa92620
 put(0,h*.5,.083,w-.008,h,.079,0xe3dbc9,plaster,.673,.911)
 put(0,.189,.146,w-.017,.379,.114,0x817973,plinth,.639,.917)
 put(0,h-.188,.235,w,.367,.214,0xb5afa5,stone,.568,.979)
 run(0,h-.061,.277,w,.119,.261,0x6f6b62,metal)
 run(0,3.191,.238,w-.104,.997,.213,0x4b4240,metal)
 run(0,2.739,.294,w-.123,.096,.134,red,metal)
 put(0,3.181,.248,w-.146,.774,0,red,0,.617,.986)
 // Projecting double-depth sign. The side lettering remains readable
 // from the street when another car is parked in front of the centre.
 run(0,3.21,.38,2.221,1.118,.217,0x712624)
 logo(0,3.21,.388,2.153,1.063,0xaa2017)
 label(-w*.306,3.248,.251,w*.282,.27,'ELECTRODOMÉSTICOS','brass')
 label(w*.306,3.248,.251,w*.246,.27,'HOGAR Y COCINA','brass')
 framing(d,0,.128,2.532,1.89,frame,.222)
 run(0,.109,.412,1.971,.217,.367,0x8f8e84,stone)
 run(0,1.317,.25,.081,2.418,.06,frame,metal)
 run(0,2.583,.319,1.939,.136,.203,silver,metal)
 numeral(d,1.096,2.226,.172,'64')
 for(const s of ends){
  const x=w*.307*s,width=w*.319
  framing(d,x,.292,2.552,width,frame,.317)
  run(x,.263,.379,width+.073,.081,.251,0x877b72,stone)
  run(x,2.583,.352,width+.072,.136,.271,0xaba799,shutter)
  for(const a of ends)light(d,x+.844*a,2.423,.38)
  run(s*.12,1.155,.313,.033,.632,.039,silver,metal)
  put(s*.469,1.015,.181,.799,.062,0,0xb33928,0,.768,.84)
  put(s*.469,1.065,.181,.799,.015,0,bone)
  put(x,.467,.265,width-.113,.183,0,bone)
  put(x,.405,.272,width-.113,.029,0,red)
  const positions=[x-.94*s,x-.317*s,x+.317*s,x+.94*s]
  for(let i=0;i<4;i++){
   const u=positions[i]
   if(i<2){
    washer(d,u,.552,.285,i===0?0xc7c8c0:0x9f9e98)
    if(s===1)washer(d,u,1.341,.278,i===1?0xc0bfb7:0xadada7)
    else{
     put(u,1.446,.273,.51,.297,0,bone)
     put(u-.039,1.447,.278,.383,.206,0,0x292c2e)
     put(u+.19,1.485,.282,.043,.043,0,0x737572,disc)
     put(u+.19,1.409,.282,.043,.043,0,0x737572,disc)
    }
   }else fridge(d,u,.527,.273,i===2?0xa9aba8:0xe6e4da)
   if(i%2===0){
    put(u,2.009,.343,.412,.192,0,0xbe3021,0,.899,1,.031)
    label(u,2.009,.348,.374,.121,i===0?'LAVADO':'FRÍO','brass')
   }
  }
  run(s*(w*.5-.153),1.354,.264,.141,2.654,.201,0xaba393,stone)
 }
}

// No dated photograph of the street face is published by the factory.
// The building and height come from the map, the products and finishes from
// the manufacturer's catalogue. The locations of the loading bay and foyer
// are interpretive.
function panels(d:Shopfront){
 const {f:{w,h},run,put,logo,label}=d
 const half=w*.5,edge=0x42464a,blue=0x424a8b,orange=0xe8892f,panel=0xd7d8d1
 const door=w*.166,width=w*.348,bay=4.276
 const office=-w*.281
 put(0,h*.5,.087,w-.007,h,.083,panel,cladding,.644,.999)
 put(0,.468,.108,w-.014,.937,.054,0x928e83,plinth,.631,.899)
 put(0,h-.178,.157,w,.344,.128,blue,metal,.578,.911)
 run(0,h-.032,.205,w,.062,.197,edge,metal)
 run(0,h-.402,.147,w,.061,.099,orange)
 for(const s of ends){
  const u=s*(half-.212)
  run(u,h*.5-.045,.229,.157,h-.09,.158,edge,metal)
  run(u,.431,.323,.224,.862,.22,0x6a6861,iron)
  for(const a of [.843,2.29,3.862,5.411])run(u,a,.253,.194,.051,.172,0xa0a097,metal)
 }
 // Rolling shutter, break lines between sections, guide tracks and door hood.
 put(door,bay*.5,.131,width+.16,bay,.05,ink,metal)
 put(door,bay*.5,.147,width-.231,bay-.098,0,0x9ca4a7,ribbed,.559,1)
 run(door,bay-.179,.467,width+.477,.316,.436,edge,metal)
 run(door,bay+.004,.496,width+.515,.067,.482,silver,metal)
 for(let j=0;j<7;j++){
  const y=.193+j*.569
  put(door,y,.157,width-.119,.021,0,0x55595b,iron)
  for(const x of [-1,0,1])put(door+x*width*.271,y,.171,.071,.061,0,0xb7b9b4,metal)
 }
 for(let i=0;i<5;i++){
  const x=door+(i-2)*.987
  put(x,2.719,.174,.803,.283,0,edge,metal)
  put(x,2.719,.184,.753,.226,0,dark,pane,.836,.957,0,0,i*.16)
 }
 for(const s of ends){
  const x=door+s*(width*.5-.034),u=x+s*.261
  run(x,bay*.5,.266,.187,bay-.018,.17,edge,metal)
  run(u,.494,.49,.143,.976,.149,orange,metal)
  for(const a of [.319,.649])run(u,a,.502,.159,.116,.173,dark,metal)
  run(u,.062,.547,.271,.123,.26,0x636058,stone)
  light(d,x,bay+.296,.24)
 }
 // Sample rack. Three profile samples show the local tile colours.
 const stand=w*.42
 run(stand,.193,.497,1.42,.206,.383,edge,metal)
 for(let i=0;i<3;i++){
  const u=stand+(i-1)*.434
  run(u,1.04,.276,.373,1.486,.122,0xb39d63,stone)
  put(u,1.04,.298,.352,1.481,0,[0x914932,0x5b463c,0x4c555b][i],cladding,.637,.992)
  for(let k=0;k<3;k++)run(u+(k-1)*.124,1.04,.319,.018,1.47,.038,[0x934930,0x65504a,0x57595b][i],metal)
 }
 // Glazed office with a pair of roof-profile samples and a sheltered entrance.
 run(office,2.949,.641,5.386,.184,.628,blue,metal)
 run(office,2.874,.656,5.397,.049,.048,orange)
 framing(d,office-1.719,.132,2.63,1.219,edge,.251)
 handle(d,office-1.311,1.181,.312)
 run(office-1.72,.1,.326,1.351,.197,.279,0x797771,stone)
 numeral(d,office-.92,2.173,.175,'62')
 framing(d,office+.907,.947,2.629,3.091,edge,.238)
 for(let i=0;i<3;i++){
  const x=office-.12+i*1.03,height=[.477,.261,.387][i]
  put(x,2.595-height*.5,.221,.953,height,0,0xc0c1b6,shutter)
 }
 for(const x of [office+.36,office+1.463])run(x,1.782,.249,.066,1.664,.133,edge,metal)
 run(office+.907,.939,.328,3.196,.107,.253,0x909092,stone)
 run(office,4.421,.196,3.394,2.067,.113,edge,metal)
 logo(office,4.42,.204,3.314,1.995,snow)
 run(door,4.918,.159,5.273,.542,.093,0xeee9db)
 label(door,4.918,.165,4.887,.341,'PANEL SÁNDWICH','tile')
}

export function escaparates(draw:Shopfront):boolean {
 switch(draw.f.project){
  case 'zonasport':sport(draw);return true
  case 'autoescuela-agora':agora(draw);return true
  case 'panelex':panels(draw);return true
  case 'precios-locos':offers(draw);return true
  default:return false
 }
}
