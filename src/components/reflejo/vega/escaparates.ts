import type { Shopfront } from './shopfront'

// Material numbers shared by the sector's instanced geometry. These stores
// use the same two geometry batches and the existing sign atlas as the street.
const plaster=1,plinth=2,shutter=4,pane=6,ribbed=7,iron=9,disc=11,metal=13,stone=15
const foyer=19,screen=22,lamp=27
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
  put(u,1.391,.239,width-.093,1.978,0,silver,30)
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
 put(window,1.707,.254,2.788,2.389,0,silver,30)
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

// Huerta de los Frailes, 4. The doorway sits to the right of a single
// display, unlike the branch in Puebla. The floor above projects in steps.
// The window divisions above the shop soffit are an interpretation.
function agoraMontijo(d:Shopfront){
 const {f:{w,h,floors},put,run,blade,logo,label,plant}=d
 const granite=0x787174,trim=0xc6c4be,blue=0x204e8c,violet=0x55437c,peach=0xe6b795
 const head=3.478,count=Math.max(1,floors-1),step=(h-head)/count,entry=1.471,window=-1.047
 // Set the granite cheeks forward of the glazing to leave a recessed entry.
 put(0,head*.5,.087,w-.003,head,.077,granite,plinth,.67,.95)
 for(const [x,width] of [[-2.719,.405],[.472,.082],[2.65,.548]]){
  run(x,head*.5,.333,width,head,.29,granite,stone)
 }
 run(0,3.073,.333,w-.012,.811,.287,granite,stone)
 run(0,.067,.362,w-.004,.134,.348,0x514b50,plinth)
 run(entry,.101,.527,1.861,.136,.43,granite,stone)
 run(entry,.158,.516,1.78,.023,.404,0xaaa19c,stone)
 run(entry,.173,.257,1.676,.01,.186,0x91857e)
 for(const s of ends){
  run(entry+s*.908,1.367,.341,.043,2.52,.244,trim,metal)
  run(entry+s*.844,1.339,.148,.037,2.366,.071,dark,metal)
 }
 put(entry,1.345,.115,1.672,2.356,0,ink,foyer,.33,.569)
 put(entry+.429,1.354,.153,.781,.797,0,0x969da0,0,.68,.921)
 put(entry+.429,1.832,.159,.781,.108,0,0x9ca39e,0,.728,.972)
 run(entry+.019,1.314,.191,.026,2.316,.043,0xa0a4a6,metal)
 handle(d,entry+.127,1.121,.216)
 run(entry,2.596,.356,1.858,.281,.206,0xe6ded0,metal)
 run(entry,2.437,.369,1.837,.041,.087,ink,metal)
 run(entry,2.773,.348,1.826,.047,.07,0xd1cdc5,metal)
 // Small white learner car on the classroom wall, with a mark for the L.
 const car=entry-.417
 put(car,1.147,.131,.646,.705,0,0x284552)
 put(car,1.29,.138,.509,.219,0,0x95afb2,disc)
 put(car,1.251,.143,.406,.126,0,0x354c56)
 put(car,1.046,.151,.621,.261,0,snow,disc)
 put(car,1.051,.157,.325,.075,0,dark,disc)
 for(const s of ends){
  put(car+s*.213,.925,.144,.077,.098,0,ink,disc)
  put(car+s*.228,1.088,.159,.071,.071,0,0xe8a958,disc)
 }
 put(car+.097,1.427,.155,.095,.113,0,blue)
 label(car,.975,.166,.203,.053,'ÁGORA','tile')
 // The translucent strips pivot independently. They cast narrow slivers
 // on the shop window without requiring alpha blending or another draw.
 framing(d,window,.139,2.745,2.985,trim,.362)
 const n=29,pitch=2.868/n
 for(let k=0;k<n;k++){
  const u=window+(k-(n-1)*.5)*pitch
  const angle=.728+.137*Math.sin(.63*k)
  blade(u,1.447,.323,.093,2.413,.008,k%6===0?0xc1bba6:0xdbd6c5,angle)
  put(u,1.436,.337,.019,2.388,0,0xa6a49a,0,.715,1)
 }
 run(window,.146,.402,3.02,.079,.171,0xa9a59f,metal)
 run(window,2.672,.375,2.953,.083,.086,silver,metal)
 put(window,1.438,.38,2.874,2.469,0,silver,30)
 logo(window,1.465,.387,1.829,.374,0xd4d3c8)
 plant(-1.993,.368,.321,.831)
 put(.232,1.511,.374,.198,.257,0,snow)
 put(.232,1.478,.381,.176,.144,0,violet)
 for(let i=0;i<3;i++)put(.232,1.513-i*.031,.389,.132-i*.024,.011,0,snow)
 // Brushed sign box, two-sided blade, high-level vent and alarm beacon.
 run(window,3.069,.477,2.843,.532,.177,0x97938f,metal)
 logo(window,3.075,.483,2.793,.487,0xf4eee7)
 run(.395,2.883,.672,.069,.055,.352,silver,metal)
 learner(d,.395,3.12)
 run(1.738,3.132,.358,1.111,.572,.052,0x827d75,metal)
 put(1.738,3.132,.364,1.043,.495,0,ink)
 for(let i=0;i<10;i++)run(1.738,2.922+i*.046,.394,1.037,.021,.036,0x91877b,metal)
 put(2.621,3.128,.442,.272,.272,.122,snow,metal,.61,1,.785)
 put(2.621,3.223,.447,.104,.104,0,0xcc4934,0,.67,.99,.785)
 for(let k=0;k<5;k++)put(2.569+k*.019,3.057,.448,.008,.036,0,dark)
 numeral(d,-2.716,3.124,.365,'4')
 // The peach coloured upper facade wraps over the fascia in two deep bays.
 put(0,(head+h)*.5,.407,w-.014,h-head,.391,peach,plaster,.687,.976)
 for(let j=0;j<count;j++){
  const y=head+step*j
  for(const s of ends){
   const x=s*1.387,depth=s>0?.713:.843
   run(x,y+step*.5,depth,2.234,step,.553,peach,plaster)
   run(x,y+.141,depth+.025,2.268,.079,.079,0xc19172)
   const top=y+2.598,b=y+.867
   run(x,(top+b)*.5,depth+.023,1.528,top-b+.263,.063,0xf3d8bf,plaster)
   put(x,(top+b)*.5,depth+.034,1.321,top-b,0,trim,pane,.77,.934,0,0,.62+j*.261+s*.135)
   const drop=.26+.314*(1+Math.sin(j*2.7+s*.72))
   put(x,top-drop*.5,depth+.043,1.267,drop,0,0xbcb19c,shutter)
   run(x,b-.042,depth+.166,1.516,.093,.233,snow,stone)
   if(j===0){
    put(x,b+.309,depth+.134,1.328,.548,0,dark,screen)
    run(x,b+.611,depth+.158,1.353,.046,.054,dark,iron)
   }
  }
 }
 run(0,h-.097,.946,w-.018,.189,.948,0xecdbc9,stone)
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

// Ronda del Valle, 64. One white-painted bay with two red hoods,
// the asymmetric entrance, roller shutter and a hand-painted radial burst.
function offers(d:Shopfront){
 const {f:{w,h},put,run,label,logo}=d
 const red=0xce221c,gold=0xffce34,white=0xfaf8f3,frame=0x9a9993
 const entry=-2.819,x=1.154,span=4.887
 put(0,h*.5,.087,w-.004,h,.083,white,plaster,.767,1)
 run(0,.438,.116,w-.01,.842,.108,red,plaster)
 run(0,h-.065,.261,w,.122,.251,white,stone)
 for(const [u,width] of [[entry,1.949],[x,span]]){
  run(u,1.394,.129,width+.124,2.707,.119,frame,metal)
  framing(d,u,.122,2.693,width,silver,.217)
  run(u,2.683,.277,width+.134,.092,.218,frame,metal)
  run(u,2.809,.446,width+.294,.193,.431,red)
  run(u,2.687,.451,width+.294,.065,.044,0x851817,metal)
 }
 run(entry,.097,.326,2.035,.152,.298,frame,stone)
 run(entry,1.404,.247,.057,2.494,.096,frame,metal)
 for(const s of ends){
  run(entry+s*.104,1.194,.291,.033,.516,.041,silver,metal)
  put(entry+s*.484,1.113,.161,.887,.082,0,red)
 }
 numeral(d,-1.597,2.216,.181,'64')
 run(x,.468,.28,span+.106,.797,.232,red,plaster)
 run(x,.857,.311,span+.103,.058,.235,0x9b2622)
 for(let i=0;i<7;i++){
  const u=x+(i-3)*.661
  if(i<3)washer(d,u,.903,.153,0xd5d4cb)
  else fridge(d,u,.903,.153,i%2?0xa9aba8:0xe6e4da)
 }
 put(x,1.301,.21,span-.086,.837,0,silver,30)
 put(x,2.199,.204,span-.056,.925,0,0x969692,shutter)
 run(x,1.735,.234,span-.052,.061,.071,0x60615c,metal)
 for(const s of ends)run(x+s*.835,1.318,.211,.036,.89,.053,frame,metal)
 // Two folded red visors at the coping, airing gap around the shop name.
 for(const s of ends){
  const u=s*2.813
  put(u,h-.189,.393,2.754,.649,.047,red,0,.81,.99,0,-1.321)
  run(u,h-.337,.712,2.758,.15,.052,red)
  for(const a of ends)run(u+a*1.221,h-.36,.693,.036,.037,.566,dark,metal)
 }
 const y=3.507
 for(let k=0;k<19;k++){
  const a=k*Math.PI/19
  const length=2.331/Math.hypot(Math.cos(a),Math.sin(a)*1.992)
  put(0,y,.145+k*.001,length*(k%2?.85:1),.213,0,red,0,.76,1,a)
 }
 logo(0,y,.185,1.553,.809,red)
 for(const s of ends){
  label(s*1.465,y,.19,.329,.451,'%','civic')
  for(let i=0;i<6;i++){
   const u=s*(1.884+i*.397),v=y+.17*Math.sin(i*2.182+s)
   const size=i%2?.109:.182
   for(let j=0;j<2;j++)put(u,v,.197+j*.002,size,size,0,i%3?gold:red,0,.89,1,j*.785)
  }
  for(const v of [.24,.643])for(let j=0;j<2;j++)
   put(s*3.955,v,.12+j*.002,.138,.138,0,white,0,.89,1,j*.785)
 }
}

// The manufacturer paints the stepped white gable, paired gate and two
// framed product murals directly on the industrial frontage.
function panels(d:Shopfront){
 const {f:{w,h},run,put,logo,label}=d
 const half=w*.5,edge=0x42464a,blue=0x354397,orange=0xe8892f,white=0xf5f2e9
 const width=w*.25,bay=h*.70,black=0x191c20
 put(0,h*.5,.087,w-.007,h,.083,white,plaster,.767,.997)
 // Three stepped parapet levels and a cap with a dark underside.
 for(const [u,span,lift] of [[0,w*.486,.654],[-w*.33,w*.174,.317],[w*.33,w*.174,.317],[-w*.458,w*.082,.026],[w*.458,w*.082,.026]]){
  run(u,h+lift*.5-.064,.171,span,lift+.137,.389,white,plaster)
  run(u,h+lift,.232,span+.043,.067,.507,0xd1cdc0,stone)
 }
 run(0,.243,.124,w,.483,.084,0x353639,plinth)
 run(0,.671,.13,w,.378,.087,0x89b2d3,plaster)
 run(0,.984,.127,w,.262,.074,white,plaster)
 run(0,1.173,.132,w,.129,.072,blue)
 // Powder-coated steel gate with a raised rectangular perimeter.
 run(0,bay*.5,.15,width+.337,bay+.077,.124,edge,iron)
 put(0,bay*.5,.171,width,bay,.05,black,iron,.574,.941)
 logo(0,bay*.546,.19,width*.858,bay*.657,black)
 run(0,bay*.5,.209,.029,bay,.04,0x23252a,iron)
 run(0,.145,.228,width,.203,.075,0x232629,metal)
 for(const s of ends){
  run(s*(width*.5-.027),bay*.5,.231,.064,bay,.094,edge,metal)
  for(const y of [.589,2.411,3.823])run(s*(width*.5+.027),y,.264,.098,.175,.064,edge,metal)
  run(s*.074,.813,.256,.024,.313,.056,silver,metal)
 }
 run(0,bay+.044,.247,width+.317,.092,.183,0x212324,metal)
 label(0,bay+1.404,.183,6.244,.883,'PANELEX S.L','indigo')
 label(0,bay+.576,.186,6.188,.493,'Fabricantes de panel sándwich','orange')
 numeral(d,-width*.5-.367,2.038,.171,'62')
 // Product murals. A folded seam panel and a terracotta roof sample are
 // built in low relief, with measured offsets instead of texture fetches.
 for(const s of ends){
  const u=s*w*.316,span=w*.241
  run(u,2.923,.15,span+.225,2.833,.106,edge,metal)
  put(u,2.923,.163,span+.119,2.715,0,white)
  put(u,2.923,.177,span,2.599,0,s<0?blue:orange,0,.62,1.122)
  for(let i=0;i<6;i++){
   const x=u+(i-2.5)*.436
   if(s<0){
    put(x,2.95-.053*i,.192+i*.003,.449,1.428,0,i%2?0xa9bbc4:0xdde8e8,metal,.582,1.156,-.477)
    run(x-.153,2.868,.18,.027,.161,.026,edge,iron)
   }else{
    for(let j=0;j<4;j++){
     const v=x+j*.089,y=2.216+.34*j-.041*i
     put(v,y,.19+j*.012,.39,.432,0,0x8e3724,0,.583,1.144,-.241)
     put(v-.103,y,.195+j*.012,.143,.433,0,0xce6338,0,.723,1.191,-.241)
    }
   }
  }
  for(const a of ends)light(d,u+a*.939,4.411,.251)
  run(s*(half-.142),h*.5,.173,.098,h,.096,0xadaa9e,metal)
  for(const y of [.586,2.46,4.77])run(s*(half-.142),y,.201,.135,.069,.061,0x797770,iron)
 }
}

export function escaparates(draw:Shopfront):boolean {
 switch(draw.f.project){
  case 'zonasport':sport(draw);return true
  case 'autoescuela-agora':
   if(draw.f.town===0)agoraMontijo(draw)
   else agora(draw)
   return true
  case 'panelex':panels(draw);return true
  case 'precios-locos':offers(draw);return true
  default:return false
 }
}
