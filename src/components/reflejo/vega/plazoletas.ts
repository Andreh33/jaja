import * as T from 'three'
import { roadWear } from '../road-wear'

type Pair = [number,number]
type Triple = [number,number,number]
const pi=Math.PI
const {cos,sin,hypot}=Math
const black=0x293030,oak=0x8e5736,stone=0xb2ab9f,cream=0xe6d7bd,zinc=0x959995
const bark=0x84735e,green=0x315e4b
const center:Triple[]=[[706649,4309394,0],[706508,4309404,1],[706176,4307944,2]]
const names=['Plaza Constitución','Plaza Cervantes','Plaza Juan Carlos I']

// Reuse parametric profiles and merge the transformed vertices. No static tree mesh
// or material is shared across plazas, only the existing 2×2 canopy atlas.
class Batch {
  pos:number[]=[]
  rgb:number[]=[]
  uv:number[]=[]
  faces:number[]=[]
  color=new T.Color()
  v(point:Triple,tint:number,light:number) {
    this.pos.push(...point)
    const col=this.color.setHex(tint)
    this.rgb.push(col.r*light,col.g*light,col.b*light)
    return this.pos.length/3-1
  }
  quad(a:Triple,b:Triple,c:Triple,d:Triple,tint:number,shadow=.91) {
    const n=this.v(a,tint,shadow)
    this.v(b,tint,shadow);this.v(c,tint,1);this.v(d,tint,1)
    this.faces.push(n,n+1,n+2,n,n+2,n+3)
  }
  attach(group:T.Group,mat:T.Material,name:string,casts:boolean) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,mat)
    mesh.name=name
    mesh.castShadow=casts
    mesh.receiveShadow=true
    group.add(mesh)
    this.pos.length=this.rgb.length=this.uv.length=this.faces.length=0
    return g
  }
}

export function plazoletas(mobile:boolean,foliage:T.Texture):T.Group[] {
  return center.map(([east,north,id])=>{
    const group=new T.Group()
    group.position.set(east-703200,0,4308633-north)
    group.name=names[id]
    const body=new Batch(), leaves=new Batch(), lamps=new Batch()
    let x0=0,z0=0,c=1,s=0
    const xyz=(x:number,y:number,z:number):Triple=>[x0+c*x+s*z,y,z0+c*z-s*x]
    function local(x:number,z:number,angle:number,draw:()=>void) {
      const px=x0,pz=z0,C=c,S=s
      x0+=x*C+z*S;z0+=z*C-x*S
      c=C*cos(angle)-S*sin(angle);s=S*cos(angle)+C*sin(angle)
      draw()
      x0=px;z0=pz;c=C;s=S
    }
    function block(x:number,y:number,z:number,w:number,h:number,d:number,tint:number) {
      const a=xyz(x-w/2,y-h/2,z-d/2), b=xyz(x+w/2,y-h/2,z-d/2)
      const p=xyz(x+w/2,y-h/2,z+d/2), q=xyz(x-w/2,y-h/2,z+d/2)
      const up=([x,y,z]:Triple):Triple=>[x,y+h,z]
      const A=up(a),B=up(b),P=up(p),Q=up(q)
      body.quad(a,b,p,q,tint);body.quad(A,Q,P,B,tint)
      body.quad(p,b,B,P,tint);body.quad(a,q,Q,A,tint)
      body.quad(q,p,P,Q,tint);body.quad(b,a,A,B,tint)
    }
    function col(x:number,y:number,z:number,r:number,h:number,tint:number,top=r,n=8,batch=body,phase=0) {
      const start=batch.pos.length/3
      for(let j=0;j<n;j++){
        const a=j*pi*2/n+phase
        const i=batch.v(xyz(x+r*sin(a),y,z+r*cos(a)),tint,.74)
        batch.v(xyz(x+top*sin(a),y+h,z+top*cos(a)),tint,1)
        const k=j===n-1?start:i+2
        batch.faces.push(i,k,k+1,i,k+1,i+1)
        if(j>1)batch.faces.push(start,i,i-2,start+1,i-1,i+1)
      }
    }
    function link(a:Triple,b:Triple,r:number,tint=black) {
      const from=new T.Vector3(...a),d=new T.Vector3(...b).sub(from).normalize()
      const v=new T.Vector3().crossVectors(d,Math.abs(d.y)>.99?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(r)
      const w=new T.Vector3().crossVectors(d,v)
      const side=([x,y,z]:Triple,i:number,j:number):Triple=>xyz(x+v.x*i+w.x*j,y+v.y*i+w.y*j,z+v.z*i+w.z*j)
      let p=side(a,-1,-1),q=side(b,-1,-1)
      for(const [i,j] of [[1,-1],[1,1],[-1,1],[-1,-1]]){
        const P=side(a,i,j),Q=side(b,i,j)
        body.quad(p,P,Q,q,tint); p=P;q=Q
      }
    }
    function between(a:Pair,b:Pair,draw:(length:number)=>void){
      const dx=b[0]-a[0],dz=b[1]-a[1]
      local((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(-dz,dx),()=>draw(hypot(dx,dz)))
    }
    function floor(poly:Pair[],h:number,tint:number,curb=false) {
      const tri=T.ShapeUtils.triangulateShape(poly.map(([u,v])=>new T.Vector2(u,v)),[])
      const k=body.pos.length/3
      for(const [x,z] of poly)body.v(xyz(x,h,z),tint,1)
      for(const [a,b,c] of tri)body.faces.push(k+a,k+c,k+b)
      if(curb)poly.forEach((v,i)=>between(v,poly[(i+1)%poly.length],w=>{
        const count=Math.ceil(w/.963)
        for(let j=0;j<count;j++)block((j+.5-count/2)*w/count,h*.5+.013,0,w/count-.008,h+.025,.194,j%3===0?0xc7c0af:stone)
      }))
    }
    let seed=5943+id
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function tuft(x:number,y:number,z:number,w:number,h:number,dense=false,blue=false){
      const n=(mobile?48:93)*(dense?.52:1)
      for(let i=0;i<n;i++) {
        const a=i*2.39996,u=(i+.5)/n*2-1
        const R=Math.sqrt(Math.max(.01,1-u*u))*(.49+.51*rand())*w
        const px=x+R*sin(a),pz=z+R*cos(a)
        const dx=.589*w*cos(a),dz=-.589*w*sin(a)
        const H=.52*h,py=y+u*h
        const tone=blue?0x95afb2:u>.25?0xd4e7a9:u<-.36?0x657961:0x9bbd88
        leaves.quad(xyz(px-dx,py-H,pz-dz),xyz(px+dx,py-H,pz+dz),
          xyz(px+dx+.261*w*sin(a),py+H,pz+dz+.261*w*cos(a)),xyz(px-dx+.34*w*sin(a),py+H,pz-dz+.34*w*cos(a)),tone,.62)
        const u0=blue?.503:.003
        leaves.uv.push(u0,.504,u0+.49,.504,u0+.49,.994,u0,.994)
      }
    }
    function tree(x:number,z:number,h:number,r:number,palm=false){
      local(x,z,0,()=>{
        col(0,.085,0,.714,.056,0x806752,.714,16)
        col(0,.142,0,.653,.019,0x5d513d,.653,16)
        if(palm){
          for(let j=0;j<20;j++){
            const size=r*(1+Math.pow(j/20,4)*.68)
            col(0,.161+h*j/20,0,size,h/20+.013,j%3===2?0x785038:0x947154,size+.072,9,body,j*.471)
          }
          const count=mobile?18:29
          for(let j=0;j<count;j++)local(0,0,2.39996*j,()=>{
            const spread=j/count
            const f=(t:number,u:number)=>xyz((.67-.178*t)*u,h+.286+3.46*t-(1.14+spread*4.52)*t*t-.24*Math.abs(u),t*(2.051+spread*1.541))
            for(let k=0;k<8;k++)for(const side of [-1,1]){
              const a=k/8,b=a+.125,v=.005+.487*a,V=.005+.487*b,U=.25+.244*side
              leaves.quad(f(a,side),f(a,0),f(b,0),f(b,side),0xc7da94,.707)
              leaves.uv.push(U,v,.25,v,.25,V,U,V)
            }
          })
        }else{
          col(0,.16,0,r,h*.514,bark,r*.611,9)
          for(let i=0;i<5;i++) {
            const a=i*2.399
            const dx=1.144*sin(a),dz=1.144*cos(a),y=h*(.724+rand()*.223)
            link([0,h*.485,0],[dx,y,dz],r*.335,bark)
            tuft(dx,y,dz,h*.262,h*.281)
          }
        }
      })
    }
    function bench(x:number,z:number,angle:number){
      local(x,z,angle,()=>{
        for(let k=0;k<5;k++)block(0,.536,k*.108-.197,1.953,.049,.097,oak)
        for(let k=0;k<3;k++)block(0,.712+k*.137,-.221-.025*k,1.953,.113,.044,oak)
        for(const j of [-1,1]){
          const u=j*.774
          link([u,.094,-.264],[u,1.08,-.295],.028)
          link([u,.094,.27],[u,.748,.209],.023)
          link([u,.745,.212],[u,.753,-.317],.022)
          link([u,.494,.27],[u,.494,-.247],.023)
          for(let i=0;i<3;i++)col(u,.693+i*.138,-.186-.029*i,.014,.026,black)
        }
      })
    }
    function light(x:number,z:number,angle:number) {
      local(x,z,angle,()=>{
        col(0,.074,0,.147,.687,black,.129)
        col(0,.76,0,.169,.149,black,.077)
        col(0,.904,0,.088,2.865,black,.046)
        col(0,3.713,0,.109,.167,black,.029)
        for(const j of [-1,1]){
          let p:Triple=[0,3.112,0]
          for(let k=1;k<=8;k++){
            const a=k*pi/16
            const q:Triple=[j*.48*sin(a),3.112+.484*(1-cos(a)),0]
            link(p,q,.021);p=q
          }
          link([0,3.568,0],[.414*j,3.356,0],.014)
          col(j*.48,3.543,0,.139,.366,0xffefdf,.184,6,lamps)
          for(let k=0;k<3;k++){
            const a=k*pi*2/3
            link([j*.48+.148*sin(a),3.543,.148*cos(a)],[j*.48+.191*sin(a),3.905,.191*cos(a)],.011)
          }
          col(j*.48,3.909,0,.211,.148,black,.042,6)
          col(j*.48,4.057,0,.05,.083,black,.012,6)
        }
      })
    }
    function bin(x:number,z:number) {
      col(x,.076,z,.078,.561,black)
      col(x,.296,z,.191,.554,black,.241,14)
      col(x,.851,z,.244,.034,zinc,.244,14)
      col(x,.886,z,.216,.001,black,.216,14)
      for(let j=0;j<11;j++) {
        const a=j*pi*2/11
        link([x+.181*sin(a),.313,z+.181*cos(a)],[x+.244*sin(a),.834,z+.244*cos(a)],.009,0x414949)
      }
    }

    // Plaza Constitución. Three raised towers are joined by a rail bridge
    // and a short circular tunnel above contrasting rubber and lawn surfaces.
    const seats:T.Group[]=[]
    function playPark() {
      const vermilion=0xbc4831,yellow=0xeaa83d,cyan=0x488b8a,blue=0x367288
      const base:Pair[]=[[-10.15,1.52],[-9.234,-.863],[-1.54,-8.22],[2.929,-8.841],[6.975,9.472],[1.632,11.917],[-2.81,10.899]]
      floor(base,.079,0xb7af9b,true)
      floor([[-8.462,1.192],[-.746,-5.875],[2.684,-5.381],[5.824,8.802],[1.382,10.83],[-3.036,9.134]],.089,0x75874d)
      const court:Pair[]=[[-4.214,1.02],[-.908,-3.31],[2.826,-3.49],[5.479,8.994],[.264,10.386],[-2.136,6.573]]
      floor(court,.096,0xb06148)
      for(const [x,z,r] of [[.511,.972,2.833],[2.358,4.872,2.364],[2.038,8.296,1.649],[-2.136,2.393,1.325]]){
        col(x,.096,z,r,.004+rand()*.001,0x488685,r,28)
      }
      for(let j=0;j<7;j++){
        const a=j*.471
        col(-1.551+sin(a)*2.042,.103,2.921+cos(a)*2.018,.133,.003,0xe6a13a,.133,10)
      }
      const towers:Pair[]=[[-1.612,1.46],[1.937,.831],[2.637,4.542]]
      const panel=(wide:number,tone:number)=>{
        block(0,1.891,0,wide,.684,.058,tone)
        for(let j=-1;j<2;j++) {
          const x=j*wide*.268
          col(x,1.994,0,.056,.227,yellow,.054)
          block(x,1.879,.037,.14,.192,.025,j===0?cream:cyan)
        }
        block(0,2.221,0,wide+.064,.076,.074,yellow)
      }
      towers.forEach(([x,z],i)=>{
        local(x,z,.185,()=>{
          for(const j of [-1,1])for(const k of [-1,1]){
            const u=j*.612,v=k*.612
            col(u,.104,v,.061,2.508,green)
            col(u,2.612,v,.082,.11,yellow,.051)
            for(const h of [.119,1.32,2.314])col(u,h,v,.081,.099,cyan)
          }
          for(let j=-4;j<=4;j++)block(j*.145,1.377,0,.141,.116,1.286,0xbf905c)
          if(i===1)local(.619,0,pi/2,()=>panel(1.048,vermilion))
          if(i===2)local(.619,0,pi/2,()=>panel(1.048,yellow))
          if(i===2)local(-.619,0,-pi/2,()=>panel(1.048,cyan))
          if(i===0)local(0,-.619,pi,()=>panel(1.048,blue))
          const shade=i===1?yellow:i===2?cyan:vermilion
          col(0,2.456,0,1.143,.127,shade,1.143,4,body,pi/4)
          col(0,2.583,0,1.141,.559,shade,.059,4,body,pi/4)
          col(0,3.126,0,.081,.116,yellow,.033)
          for(const j of [-1,1])for(const k of [-1,1])link([.796*j,2.574,.796*k],[0,3.128,0],.024,cream)
        })
      })
      between(towers[0],towers[1],width=>{
        const length=width-1.228
        for(let j=0;j<11;j++){
          const u=j/10-.5,x=u*(length-.098),y=1.386-.466*(.25-u*u)
          block(x,y,0,.181,.076,.942,j%2?oak:0xa97a49)
          for(const k of [-1,1]){
            col(x,y,k*.459,.026,.713,green)
            if(j===0)continue
            const last=1.386-.466*(.25-(u-.1)**2)
            link([x-(length-.098)/10,last+.714,k*.459],[x,y+.714,k*.459],.035,yellow)
          }
        }
      })
      between(towers[1],towers[2],width=>{
        const len=width-1.112
        for(let i=0;i<5;i++){
          const u=(i/5-.5)*len,v=u+len/5
          for(let k=0;k<16;k++){
            const p=(j:number,t:number)=>xyz(t,1.813+.436*cos(j*pi/8),.436*sin(j*pi/8))
            if(i%2!==0&&k>2&&k<6)continue
            body.quad(p(k,u),p(k,v),p(k+1,v),p(k+1,u),i%2===0?yellow:cyan)
            if(i%2===0)link([u,1.813+.444*cos(k*pi/8),.444*sin(k*pi/8)],[u,1.813+.444*cos((k+1)*pi/8),.444*sin((k+1)*pi/8)],.021,vermilion)
          }
        }
      })
      function chute() {
        const slide=(t:number):Pair=>[.647+t*2.557,1.423-1.14*t*t*(3-2*t)]
        for(let i=0;i<11;i++) {
          const [a,y]=slide(i/11),[b,Y]=slide((i+1)/11)
          body.quad(xyz(-.345,y,a),xyz(.345,y,a),xyz(.345,Y,b),xyz(-.345,Y,b),zinc)
          for(const j of [-1,1]) {
            body.quad(xyz(j*.345,y-.066,a),xyz(j*.345,Y-.066,b),xyz(j*.345,Y+.171,b),xyz(j*.345,y+.171,a),cyan)
            link([j*.347,y+.167,a],[j*.347,Y+.167,b],.043,yellow)
          }
        }
        for(const k of [-1,1]) {
          col(k*.289,.108,2.858,.036,.234,green)
          link([k*.361,1.663,.556],[k*.368,2.059,.628],.031,vermilion)
          link([k*.368,2.059,.628],[k*.368,1.601,1.202],.03,vermilion)
        }
      }
      local(towers[0][0],towers[0][1],-1.03,chute)
      local(towers[2][0],towers[2][1],-.574,chute)
      local(towers[1][0],towers[1][1],.185+pi,()=>{
        for(const k of [-1,1])link([k*.379,.101,1.75],[k*.379,1.686,.577],.038,cyan)
        for(let j=0;j<5;j++)block(0,.314+.222*j,1.559-j*.159,.75,.112,.154,j%2?yellow:vermilion)
      })
      // A low horizontal swing beam. The two seats have separate pivots.
      local(1.936,8.802,.192,()=>{
        for(const j of [-1,1]){
          for (const k of [-1,1])link([j*1.711,.102,k*.951],[j*1.711,2.491,0],.06,green)
          link([j*1.711,1.116,-.546],[j*1.711,1.116,.546],.037,yellow)
          col(j*1.711,2.391,0,.112,.244,cyan,.092)
        }
        block(0,2.481,0,3.829,.164,.149,vermilion)
        const seat=new T.Group()
        seat.position.set(...xyz(0,2.384,0));seat.rotation.y=.192
        group.add(seat)
        for(const j of [-1,1]){
          const pivot=new T.Group()
          seat.add(pivot)
          seats.push(pivot)
          const assembly=new Batch()
          // Build locally to keep swing chains attached at their hinge.
          const draw=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>{
            const a:Triple=[x-w/2,y-h/2,z-d/2],b:Triple=[x+w/2,y-h/2,z-d/2]
            const p:Triple=[a[0],a[1],a[2]+d],q:Triple=[b[0],b[1],p[2]]
            const up=([x,y,z]:Triple):Triple=>[x,y+h,z]
            const A=up(a),B=up(b),P=up(p),Q=up(q)
            assembly.quad(a,p,P,A,tint);assembly.quad(p,q,Q,P,tint)
            assembly.quad(q,b,B,Q,tint);assembly.quad(b,a,A,B,tint)
            assembly.quad(A,P,Q,B,tint);assembly.quad(a,b,q,p,tint)
          }
          const x=j*.822
          for(const k of [-1,1])draw(x+k*.259,-.863,0,.016,1.761,.02,zinc)
          draw(x,-1.757,0,.579,.091,.349,j===1?black:yellow)
          if(j<0){
            draw(x,-1.604,-.169,.575,.263,.046,vermilion)
            for(const k of [-1,1])draw(x+k*.247,-1.593,0,.064,.282,.346,vermilion)
            draw(x,-1.488,.144,.498,.078,.073,cyan)
          }
          assembly.attach(pivot,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Asiento',false)
        }
      })
      for(const [x,z,height] of [[-.31,-2.14,.088],[-2.189,-.76,.051]]) {
        const d=.29+height
        col(x,.096,z,.167,.063,zinc)
        for(let j=0;j<20;j++){
          const a=j*pi*.276,b=(j+1)*pi*.276
          link([x+.081*cos(a),.142+j*.021,z+.081*sin(a)],[x+.081*cos(b),.163+j*.021,z+.081*sin(b)],.015,green)
        }
        block(x,.578,z,.269,.094,d*2,vermilion)
        block(x,.723,z-d*.71,.131,.362,.125,yellow)
        col(x,.879,z-d*.71,.116,.127,yellow,.054)
        block(x,.819,z-d*.613,.465,.06,.065,blue)
        for(const k of [-1,1])block(x+k*.222,.83,z-d*.613,.112,.084,.085,cyan)
      }
      tree(-7.884,1.321,5.4,.221)
      tree(-1.654,-4.418,5.9,.196)
      tree(-3.178,6.892,5.2,.186)
      light(-5.66,3.04,.846)
      bench(-5.042,.596,-.181)
      bench(2.747,-4.451,-1.38)
      bin(-5.246,3.257)
      const rail:Pair[]=[[-6.607,2.999],[-2.723,8.314],[.511,10.913],[5.855,9.266],[2.991,-4.143]]
      for(let j=1;j<rail.length;j++)between(rail[j-1],rail[j],len=>{
        const n=Math.ceil(len/.192)
        for(let k=0;k<=n;k++){
          const u=k*len/n-len/2
          block(u,.436,0,.135,.698,.059,[cyan,vermilion,yellow,green][k%4])
          col(u,.785,0,.067,.088,[cyan,vermilion,yellow,green][k%4],.021,6)
        }
        for(const y of [.27,.634])block(0,y,-.041,len,.058,.06,green)
      })
    }

    function clipped(x:number,z:number,r:number,h:number,blue=false){
      col(x,.075,z,r*.761,.118,0x64553c,r*.781,10)
      col(x,.187,z,h*.046,h*.446,bark)
      tuft(x,h*.58,z,r*.773,h*.419,true,blue)
    }
    // Reserve one byte per vertex only for plazas with road paint.
    // These markings sit directly above the surveyed street surface.
    const marks:number[]=[]
    function stripe(x:number,y:number,z:number,w:number,d:number,tint:number) {
      marks.push(body.pos.length/3)
      body.quad(xyz(x-w/2,y,z-d/2),xyz(x-w/2,y,z+d/2),xyz(x+w/2,y,z+d/2),xyz(x+w/2,y,z-d/2),tint)
    }
    function crossing(x:number,z:number,a:number,width:number,n:number){
      local(x,z,a,()=>{
        // The last stripe on Juan Carlos I straddles the surveyed road edge.
        if(id===2 && x>21)block(0,.001,0,width+.184,.03,n*.819,0x555559)
        for(let i=0;i<n;i++)stripe(0,.034,(i-(n-1)/2)*.819,width,.374,0xdfdcd1)
      })
    }
    function cervantes() {
      const curve:Pair[]=[[-15.307,-7.859],[-8.462,-14.733],[-5.459,-15.638],[-3.13,-14.652],
        [9.441,-2.962],[10.824,-.488],[9.939,1.091],[8.741,2.067],[3.57,2.166],[-4.733,.422],
        [-13.399,-.981],[-15.173,-2.533]]
      floor(curve,.094,0xb5a490,true)
      // A stony footpath, square draining slots and beds under the main branches.
      floor([[-14.885,-7.442],[-8.307,-14.191],[-6.103,-15.092],[-3.584,-14.17],[9.183,-2.61],
        [10.298,-.317],[8.483,1.443],[3.667,1.631],[-4.653,-.056],[-12.934,-1.462],[-14.582,-2.887]],.099,0xcbbb9e)
      for(let j=0;j<320;j++){
        const a=rand(),b=rand()*(1-a)
        const x=-13.817+a*7.938+b*22.523,z=-2.41-a*11.967+b*3.118
        const hue=j%2===0?0xab9a84:0xe6d6c5
        col(x,.1,z,.018+rand()*.028,.003,hue,.021,4)
      }
      for(const [x,z] of [[-13.172,-2.093],[3.964,1.263],[-8.094,-13.962]]){
        local(x,z,.183,()=>{
          block(0,.11,0,.643,.014,.327,zinc)
          for(let j=0;j<10;j++)block((j-4.5)*.056,.121,0,.025,.009,.268,black)
        })
      }
      tree(-5.71,-13.33,2.431,.284,true)
      tree(-11.153,-6.27,5.476,.216)
      tree(-1.249,-8.05,2.951,.303,true)
      tree(-4.34,-2.346,4.941,.219)
      tree(6.061,-.481,4.332,.217)
      tree(-8.976,-10.645,3.54,.122)
      tree(-.597,.036,3.351,.121)
      light(-12.117,-2.164,.106)
      light(1.98,-1.982,.121)
      bench(-9.091,-2.146,pi+.135)
      bench(-3.913,-11.771,-.814)
      bench(2.967,-4.961,-.771)
      bench(-13.712,-5.921,1.516)
      bin(-12.621,-2.159);bin(2.507,-2.153)
      for(const [x,z,r,h] of [[-13.897,-7.322,.751,1.23],[-7.397,-12.331,.959,1.616],[-3.632,-1.146,.754,1.11],[-1.972,-1.194,.671,.96],[5.87,-2.477,.931,1.279],[4.231,-2.729,.983,1.676],[6.991,.894,.791,1.632],[7.872,-.988,1.198,2.756],[8.779,-.633,.883,1.399]]){
        clipped(x,z,r,h,x>7)
      }
      // Pair of wheeled recycling banks on the tapered end of the island.
      for(let j=0;j<2;j++)local(9.114-.339*j,-1.607+j*1.49,-1.831,()=>{
        const color=j?0x21533a:0xd9a936
        block(0,.669,0,1.364,.871,.871,color)
        block(0,1.162,0,1.451,.127,.919,color)
        block(0,1.286,0,1.241,.131,.748,color)
        block(0,1.146,.469,.934,.101,.027,black)
        for(const k of [-1,1]) {
          block(k*.585,.716,.445,.069,.84,.042,color)
          for(const d of [-1,1])col(k*.521,.124,d*.364,.078,.147,black)
        }
      })
      // Painted parking bays along the kerbs and a pedestrian link to the theatre.
      for(const [x,z,a,count] of [[-8.166,1.546,-.194,5],[8.266,-8.694,-.766,5],[-14.93,-13.763,.728,3]])local(x,z,a,()=>{
        for(let j=0;j<=count;j++) {
          const u=(j-count/2)*2.354
          // A parking apron beside the north-east kerb meets the narrower lane.
          if(x>0)block(u,.002,0,2.354,.03,2.088,0x555559)
          stripe(u,.034,0,.089,1.672,cream)
          stripe(u,.035,-.817,.357,.052,cream)
        }
      })
      crossing(-.112,-14.24,-.798,2.658,4)
      crossing(30.46,18.66,-.707,2.961,6)
    }
    function parasolBay(x:number,z:number) {
      // Timber frame above the two sets of seats visible in the orthophoto.
      local(x,z,.098,()=>{
        for(const i of [-1,1])for(const j of [-1,1]){
          block(i*2.087,1.382,j*1.938,.168,2.692,.151,oak)
          block(i*2.087,.185,j*1.938,.217,.227,.221,zinc)
          link([i*2.087,2.069,j*1.938],[i*1.352,2.649,j*1.938],.071,oak)
        }
        for(const j of [-1,1]){
          block(0,2.692,j*1.941,4.726,.183,.141,oak)
          bench(0,j*1.281,j>0?pi:0)
        }
        for(let i=0;i<18;i++)block((i-8.5)*.25,2.829,0,.124,.153,4.597,i%2?oak:0xa67249)
      })
    }
    function juanCarlos() {
      const outer:Pair[]=[[-19.42,-9.45],[-18.02,-11.674],[15.136,-14.713],[17.885,-13.615],[18.88,-11.878],
        [20.73,8.52],[19.631,10.223],[18.33,10.901],[-14.26,14.346],[-16.35,13.09],[-17.63,11.741]]
      floor(outer,.087,0xcbbfac,true)
      between(outer[1],outer[2],width=>{
        for(let i=0;i<37;i++) {
          const x=(i-18)*.889
          block(x,.09,12.167,.013,.003,23.689,0xab9f90)
        }
        for(let i=0;i<23;i++)block(0,.091,.958+i*.978,width-.3,.003,.013,0xb3a99b)
      })
      // The central octagonal paving is offset from the perimeter kerb.
      local(-1.4,-.697,.102,()=>{
        for(const [r,h,tone] of [[9.043,.101,0xad8069],[8.737,.107,0xe3d3b6],[6.533,.111,0xc5aea3],[6.074,.119,0xbc8e7a],[1.112,.129,0xe1cfad]]){
          col(0,.093,0,r,h-.093,tone,r,8,body,pi/8)
        }
        for(let i=0;i<8;i++)local(0,0,i*pi/4,()=>{
          block(0,.122,3.418,.062,.005,4.783,0xcfa88c)
          block(0,.124,5.623,4.642,.006,.052,cream)
          for(let j=0;j<15;j++)block((j-7)*.426,.113,6.859,.014,.003,1.599,0xbcaa93)
        })
      })
      tree(8.9,4.876,4.043,.267,true)
      tree(-13.581,2.371,5.313,.236)
      tree(-5.65,-10.65,3.987,.162)
      tree(16.555,2.873,4.312,.188)
      tree(-8.26,10.994,3.934,.177)
      light(-1.4,-.697,.102)
      light(-1.923,-6.652,.102)
      light(-.559,4.623,.102)
      light(-.133,10.245,.102)
      parasolBay(-11.862,-1.668)
      parasolBay(12.412,-1.581)
      for(const [x,z,r,h] of [[-9.599,-6.62,.793,1.472],[-7.721,6.952,.811,1.419],[7.793,-7.938,.783,1.331],[.12,10.899,.849,1.172],[-5.372,8.831,.746,1.04],[4.371,8.286,.778,1.212]]){
        col(x,.089,z,r+.343,.173,stone,r+.343,12)
        clipped(x,z,r,h)
      }
      for(const [x,z,a] of [[-14.359,-6.771,1.671],[14.701,-8.563,-1.467],[4.982,-11.412,.104],[3.234,9.428,pi+.096],[-12.82,7.387,1.672]])bench(x,z,a)
      bin(-13.121,-5.53);bin(13.266,-8.204)
      for(const [x,z,a] of [[-15.807,-14.659,.103],[12.861,-17.207,.103],[-13.06,16.543,.103],[15.595,13.859,.103],[-20.431,10.809,pi/2+.103],[21.28,-10.024,pi/2+.103]]){
        crossing(x,z,a,3.018,6)
      }
    }
    if(id===0)playPark()
    else if(id===1)cervantes()
    else juanCarlos()
    const common={vertexColors:true,side:T.DoubleSide}
    const luminous=new T.MeshStandardMaterial({...common,emissive:0xffb371,emissiveIntensity:0})
    const pavingMaterial=new T.MeshStandardMaterial({...common,roughness:.807})
    pavingMaterial.userData.vegaPaving=true
    const paving=body.attach(group,pavingMaterial,'Pavimento y mobiliario',true)
    if(marks.length) {
      const flags=new Uint8Array(paving.getAttribute('position').count)
      for(const index of marks)flags.fill(1,index,index+4)
      paving.setAttribute('paintMask',new T.BufferAttribute(flags,1))
      pavingMaterial.customProgramCacheKey=()=>'plazoletas-paint-1'
      pavingMaterial.onBeforeCompile=shader=>{
        const link='varying vec3 plazaInk;\n'
        shader.vertexShader=link+'attribute float paintMask;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\nplazaInk=vec3(position.xz,paintMask);')
        shader.fragmentShader=link+roadWear+shader.fragmentShader.replace(
          '#include <color_fragment>', '#include <color_fragment>\nif(plazaInk.z>.5)diffuseColor.rgb=trafficPaint(diffuseColor.rgb,plazaInk.xy);')
      }
    }
    leaves.attach(group,new T.MeshLambertMaterial({...common,map:foliage,alphaTest:.313}),'Arbolado',true)
    lamps.attach(group,luminous,'Faroles',false)
    group.userData.tick=(elapsed:number,dusk:number)=>{
      luminous.emissiveIntensity=.1+dusk*3.28
      for(let j=0;j<seats.length;j++)seats[j].rotation.x=.057*sin(elapsed*(2.225-j*.114)+j*.864)
    }
    return group
  })
}
