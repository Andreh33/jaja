import * as T from 'three';
import type { Layout } from './layout';

// Match the local coordinates used by the stock bumper. The panel follows
// suspension and ride-height changes because both plates live under body.
export function numberPlates(body:T.Group,l:Layout,plate:string){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=108;
  const c=canvas.getContext('2d')!;
  c.fillStyle='#efece6';c.fillRect(0,0,512,108);
  c.fillStyle='#112956';c.fillRect(0,0,43,108);
  c.textAlign='center';c.fillStyle='#f7f7ff';c.font='bold 31px Arial';c.fillText('E',21,85);
  c.fillStyle='#eed15c';
  for(let i=0;i<12;i++){
    const angle=Math.PI*i/6;
    c.fillRect(20+13*Math.cos(angle),28+13*Math.sin(angle),3,3);
  }
  c.fillStyle='#11161c';c.font='bold 91px Arial';c.fillText(plate,276,88,436);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map:texture,roughness:.48,metalness:.16,emissiveMap:texture,emissive:0x303030});
  const geo=new T.PlaneGeometry(.486,.102);
  const labels=[-1,1].map(side=>{
    const mesh=new T.Mesh(geo,mat);
    mesh.name='Matrícula · '+plate;
    const y=side>0?l.bottom+.142:l.beltline(-l.L)-.214;
    mesh.position.fromArray(l.ends(side,0,y,.075));
    mesh.rotation.y=side<0?Math.PI:0;
    body.add(mesh);
    return mesh;
  });
  return {dispose(){labels.forEach(item=>item.removeFromParent());mat.dispose();geo.dispose();texture.dispose()}};
}

// One windscreen projection, attached to the curved glass UVs. Water beads
// accumulate in the unswept corners. Each blade clears its own circular arc.
export const windscreen=`
 if(weatherYard.y>0. && vTrimPanel.w>21.5 && vTrimPanel.w<22.5){
   float wetClock=weatherYard.y;
   float reach=clamp(.5-.5*cos(wetClock*5.2),0.,1.);
   float angle=.091+1.47*reach;
   vec2 rim=vec2(cos(angle),sin(angle));
   float swept=0.,blade=0.;
   for(int arm=0;arm<2;arm++){
     vec2 q=(panelUV-vec2(.073+.409*float(arm),.035))*vec2(1.95,1.);
     float span=length(q);
     float phase=atan(q.y,q.x);
     float track=smoothstep(.096,.119,phase)*(1.-smoothstep(1.52,1.58,phase))*
       smoothstep(.10,.12,span)*(1.-smoothstep(.774,.79,span));
     swept=max(swept,track*max(.68,1.-abs(phase-angle)*.28));
     float radial=dot(q,rim);
     float thick=mix(.006,.011,smoothstep(.089,.12,radial));
     float line=abs(dot(q,vec2(-rim.y,rim.x)));
     blade=max(blade,(1.-smoothstep(thick,thick+.003+fwidth(line),line))*step(.0,radial)*step(radial,.78));
   }
   vec2 cells=panelUV*vec2(83.,42.);
   cells.y+=wetClock*.55;
   vec2 seed=fract(floor(cells)*vec2(.103,.163));
   seed+=dot(seed,seed.yx+19.21);
   vec2 point=fract(cells)-.25-.5*fract(seed*14.);
   float bead=length(point*vec2(1.2,.89));
   float edgeBead=max(.025,min(.14,fwidth(bead)));
   float wetFilm=(1.-smoothstep(.108,.11+edgeBead,bead))*(1.-swept);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.48,.58),wetFilm*.7);
   diffuseColor.a=max(diffuseColor.a,wetFilm*.53);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.013,.017),blade);
   totalEmissiveRadiance*=1.-blade;
   diffuseColor.a=mix(diffuseColor.a,1.,blade);
 }
`;

export const roadDirt=`
 if(weatherYard.x>0. && body){
   vec3 mudPoint=vTrimPanel.xyz;
   float stripeY=mudPoint.y+.055*sin(mudPoint.z*8.6)+.02*sin(mudPoint.x*29.);
   float along=abs(mudPoint.z);
   float lift=.185*smoothstep(.62,1.4,along);
   float spray=1.-smoothstep(.182,.246+.408*weatherYard.x+lift,stripeY);
   vec3 mark=fract(floor(mudPoint*83.)*.107);
   mark+=dot(mark,mark.zxy+27.78);
   float grit=fract((mark.y+mark.z)*mark.x);
   float clump=sin(52.*mudPoint.x+17.*mudPoint.z)*cos(34.*mudPoint.y-13.*mudPoint.z);
   float splash=smoothstep(.49,.86,spray+.3*grit+.18*clump)*weatherYard.x;
   float cover=max(spray*weatherYard.x*.31,splash*.87);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.142,.075,.034)*(.57+.65*grit),cover);
   roughnessFactor=mix(roughnessFactor,.88,cover);
   metalnessFactor*=1.-cover;
   clearDepth*=1.-cover;
 }
`;
