import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial, type Group, type Object3D,
} from 'three';
import { Workshop, amber, steel } from './studio';
import { randomSequence, type Season } from './street';
import { finish } from './surfaces';

// Branches on individual transparent cutouts. Each card is pitched independently around its stem.
const leafGroups={
  invierno: ['#335338','#547452','#54705c','#667d4f'],
  primavera: ['#719338','#7c9f42','#6a9848','#798d4f'],
  verano: ['#38652e','#718d3e','#44723c','#4f7d38'],
  otoño: ['#ca962f','#806239','#a46c27','#9b4b28'],
};

function spray(s:Workshop,kind:'spruce'|'plane'|'bay') {
  const pine=kind==='spruce';
  const map=s.texture('leaf-blade/'+kind,256,256,ctx=>{
    const random=randomSequence(983);
    const branch=(x:number,y:number,otherX:number,otherY:number,radius:number,paint:string)=>{
      ctx.strokeStyle=paint;
      ctx.lineWidth=radius;
      ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(otherX,otherY);ctx.stroke();
    };
    function leaf(x:number,y:number,a:number,size:number){
      const half=size*(kind==='bay'?.293:.42);
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      const grey=171+Math.floor(random()*84);
      const fill=ctx.createLinearGradient(-half,0,half,0);
      fill.addColorStop(0,'rgb('+grey+','+grey+','+grey+')');
      fill.addColorStop(.49,'#fcfff5');fill.addColorStop(.501,'#bbbdb1');fill.addColorStop(1,'#e1e9d8');
      ctx.fillStyle=fill;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.bezierCurveTo(-half,-size*.19,-half,-size*.617,0,-size);
      ctx.bezierCurveTo(half,-size*.662,half,-size*.26,0,0);ctx.fill();
      branch(0,0,0,-size*.89,.93,'#aaa99d');
      ctx.restore();
    }
    function twig(x:number,y:number,dx:number,dy:number,n:number){
      const a=Math.atan2(dx,-dy);
      branch(x,y,x+dx,y+dy,pine?2.16:2.72,'#938c6b');
      for(let j=0;j<n;j++){
        const t=(.17+.814*j/n),u=x+t*dx,v=y+t*dy;
        const sign=j%2===0?1:-1;
        const tilt=a+sign*(.36+random()*.83);
        if(pine) {
          const length=(1.34-t)*15.67+random()*11.784;
          const g=152+Math.floor(103*random());
          branch(u,v,u+Math.sin(tilt)*length,v-Math.cos(tilt)*length,2.01+random()*.68,'rgb('+g+','+g+','+g+')');
        }else leaf(u,v,tilt,22+random()*18);
      }
    }
    branch(128,244,126,37,4,'#8e805e');
    for(let i=0;i<11;i++){
      const t=i/11;
      const x=128+random()*5, y=225-t*172;
      const amount=(i%2===0?-1:1);
      const reach=(1.31-t)*(47+random()*23)*amount;
      twig(x,y,reach,-18-random()*39,pine?44:7);
    }
    twig(127,99,-3,-84,pine?51:8);
  });
  const mat=s.material('spray/'+kind,()=>{
    const material=new MeshStandardMaterial({
      map,vertexColors:true,side:DoubleSide,alphaTest:.415,roughness:.844,
      emissive:'#040a03',alphaToCoverage:true,
    });
    material.customProgramCacheKey=()=>'foliage';
    material.onBeforeCompile=program=>{
      program.uniforms.breeze=s.time;
      program.vertexShader='uniform float breeze;\n'+program.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.x+=.028*uv.y*sin(breeze*1.52+position.y*1.86+position.z);
        transformed.z+=.033*uv.y*cos(breeze*1.27+position.x*1.27+position.y);
      `);
    };
    return material;
  });
  s.animatedPaint.add(mat);
  return mat;
}

type Plant='spruce'|'plane'|'bay';
function crown(s:Workshop,owner:Object3D,kind:Plant,season:Season,index:number,x:number,y:number,z:number){
  const tree=kind!=='bay',fir=kind==='spruce';
  const random=randomSequence(190+index*423);
  const distant=index>=67;
  const geom=s.geometry('leaves/'+kind+'/'+season+index%3+distant,()=>{
    const pos:number[]=[],tints:number[]=[],normal:number[]=[],uv:number[]=[],ix:number[]=[];
    const count=distant?193:fir?1283:tree?1486:152;
    const palette=fir?['#1f3a30','#1f4c38','#284f3b','#285033']:tree?leafGroups[season]:leafGroups.verano;
    const tint=new Color();
    for(let i=0;i<count;i++){
      const angle=Math.PI*2*random();
      const direction=Math.cos(angle),side=Math.sin(angle),r=Math.sqrt(random());
      const t=fir?random():random()*2-1;
      const length=fir?(.841-.783*t)*r:Math.sqrt(1-t*t)*r*(tree?1.426:.28);
      const h=fir?3.311*t:t*(tree?1.896:.38);
      const drop= Math.sin(angle*5.58)*.122+random()*.171;
      const cx=direction*length,cy=h+(tree?drop:drop*.266),cz=side*length;
      const tilt=angle+random()*1.8-.9;
      const tx=Math.cos(tilt),tz=Math.sin(tilt);
      const reach=(.525+random()*.611)*(fir?.534:tree?.813:.644);
      const pitch=fir?-.613+random()*.53:random()*1.91-.745;
      const run=reach*Math.cos(pitch),rise=reach*Math.sin(pitch);
      const half=reach*(.34+random()*.239);
      const skew=random()-.5;
      tint.set(palette[Math.floor(random()*4)]).multiplyScalar((.632+random()*.512)*(.523+r*.796));
      if(tree&&!fir&&season==='primavera'&&i%13===0)tint.set('#faddd4');
      const begin=pos.length/3;
      for(let j=0;j<4;j++){
        const sign=j%2===0?-1:1;
        const end=j>=2?1:0;
        pos.push(cx+tx*run*end-tz*half*sign,cy+rise*end+sign*half*skew,cz+tz*run*end+tx*half*sign);
        normal.push(-tx*Math.sin(pitch),Math.cos(pitch),-tz*Math.sin(pitch));
        tints.push(tint.r*(.642+end*.47),tint.g*(.642+end*.47),tint.b*(.642+end*.47));
        uv.push(j%2,end);
      }
      ix.push(begin,begin+1,begin+2,begin+2,begin+1,begin+3);
    }
    const mesh=new BufferGeometry();
    mesh.setAttribute('position',new Float32BufferAttribute(pos,3));
    mesh.setAttribute('normal',new Float32BufferAttribute(normal,3));
    mesh.setAttribute('color',new Float32BufferAttribute(tints,3));
    mesh.setAttribute('uv',new Float32BufferAttribute(uv,2));
    mesh.setIndex(ix);
    return mesh;
  });
  return s.mesh(owner,geom,spray(s,kind),x,y,z);
}

export function hedge(s:Workshop,p:Group,x:number,y:number,z:number,r=.41){
  s.tube(p,x,y+r*.49,z,r*.65,r*.97,'#995334',1.22);
  s.tube(p,x,y+r*.929,z,r*.83,.067,'#af643d');
  s.tube(p,x,y+r*.963,z,r*.734,.052,'#473023');
  const plant=crown(s,p,'bay','verano',0,x,y+r*1.972,z);
  plant.scale.setScalar(r*1.187);
}

export function tree(s:Workshop,p:Group,x:number,z:number,season:Season,index:number,holidays:boolean) {
  const fir=holidays && index%3===0;
  const r=randomSequence(1134+index);
  const bark=finish(s,'timber','#614637');
  s.box(p,x,.286,z,1.076,.042,1.127,'#243444');
  for(let a=-4;a<=4;a++) s.box(p,x+a*.116,.313,z,.027,.019,1.076,steel);
  for(const d of [-1,1])s.box(p,x,.31,z+.466*d,1.047,.031,.034,steel);
  s.shadow(p,x,.326,z,3.126,2.737);
  const base=fir?.977:6.242;
  s.tube(p,x,base*.468+.282,z,.134,base*.923,bark,.454,12);
  if(fir){
    s.tube(p,x,base+1.633,z,.093,3.398,bark,.236);
    crown(s,p,'spruce',season,index,x,base,z);
    for(let n=0;n<6;n++) {
      const row=n*.483;
      const radius=.841-row*.18;
      for(let i=0;i<9;i++){
        const a=i/8*Math.PI+.138*n;
        const xx=x+radius*Math.cos(a),yy=base+row-.112*Math.sin(a),zz=z+radius*Math.sin(a);
        s.ball(p,xx,yy,zz,.023,s.lamp(i%3===0?'#ffb647':'#fff0c7',2),true);
        if(i%3===0)s.light(p,xx,yy,zz+.016,.293,.311,amber,.564);
      }
    }
    s.light(p,x,base+3.446,z,.407,.407,'#ffc586',.528);
  } else {
    for(let i=0;i<12;i++){
      const angle=i*2.39,dx=Math.sin(angle),dz=Math.cos(angle);
      const height=base-.748+r()*1.477;
      const start=[x,base-3.381+r()*1.341,z];
      const joint=[x+dx*.53,base-1.715+r()*.735,z+dz*.54];
      const end=[x+dx*1.33,height,z+dz*1.24];
      s.pole(p,start,joint,.054,bark);
      s.pole(p,joint,end,.034,bark);
      for(let n=-1;n<=1;n+=2){
        const ax=dx*1.075+dz*n*.442,az=dz*1.125-dx*n*.441;
        s.pole(p,joint,[x+ax,height+1.388*r(),z+az],.018,bark,6);
      }
    }
    crown(s,p,'plane',season,index,x,base,z);
  }
  s.light(p,x,.326,z+.463,2.323,1.761,'#ef9849',.123,'floor');
}


// Lighter, layered crowns on the second street only appear between buildings or in the drone view.
export function parkTrees(s:Workshop,p:Group,season:Season) {
  for(let i=-16;i<=16;i++){
    const x=i*4.227,z=i%2?-16.343:-19.408;
    s.tube(p,x,1.766,z,.163,3.174,'#63534c');
    const tree=crown(s,p,'plane',season,67+(i+16)%3,x,4.412,z);
    tree.scale.set(.847,1.323,.849);
    tree.castShadow=false;
    tree.rotation.y=i*1.173;
  }
}
