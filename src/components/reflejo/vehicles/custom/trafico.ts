import * as T from 'three';

// Three projections in one atlas, in metres relative to the stock SUV.
// Painting in object coordinates keeps the lettering attached to the hinge and both LODs.
let art:HTMLCanvasElement|undefined;
function makeAtlas(){
  const atlas=document.createElement('canvas');
  atlas.width=2048;atlas.height=1024;
  const c=atlas.getContext('2d')!;
  const green='#00513f',yellow='#e6ff35',white='#fafbf6';
  function rect(x:number,y:number,w:number,h:number,fill:string){
    c.fillStyle=fill;c.fillRect(x,y,w,h);
  }
  function type(text:string,x:number,y:number,size:number,width:number,color=white){
    c.fillStyle=color;c.textAlign='center';c.font='900 '+size+'px Arial, sans-serif';
    c.fillText(text,x,y,width);
  }
  function checks(x:number,y:number,w:number,unit:number){
    rect(x,y,w,unit*2,green);
    for(let i=0;i<w/unit;i++)rect(x+i*unit,y+(i%2)*unit,unit,unit,yellow);
  }
  function flag(x:number,y:number,w:number){
    rect(x,y,w,w*.56,'#da2422');rect(x,y+w*.14,w,w*.28,'#ffcb13');
  }
  function badge(x:number,y:number){
    c.save();c.translate(x,y);
    c.fillStyle='#ffce61';
    for(const dir of [-1,1]){
      c.save();c.rotate(dir*.64);
      c.fillRect(-4,-41,8,90);
      if(dir===1){c.fillRect(-10,-40,20,65);for(let n=-37;n<22;n+=12)rect(-11,n,22,3,green)}
      else {rect(-19,22,38,5,'#ffce61');rect(-6,45,12,6,'#ffce61')}
      c.restore();
    }
    c.beginPath();c.moveTo(-26,-47);c.lineTo(-34,-72);c.lineTo(-13,-61);
    c.lineTo(0,-80);c.lineTo(13,-61);c.lineTo(34,-72);c.lineTo(26,-47);
    c.fillStyle='#ffce61';c.fill();c.restore();
  }
  rect(0,0,2048,1024,white);
  // Side, covering y=0…1.2 m and z=±2.24 m.
  rect(0,52,2048,460,green);
  rect(0,372,2048,140,white);
  checks(0,57,2048,48);
  rect(0,158,2048,4,white);
  rect(0,342,2048,9,yellow);
  rect(0,359,2048,6,white);
  badge(750,256);
  type('GUARDIA CIVIL',1098,251,81,563);
  type('T R Á F I C O',1098,318,54,478,yellow);
  flag(1405,198,70);
  type('062',1438,285,45,75);
  // Tailgate and bonnet.
  rect(0,512,1024,512,green);
  checks(0,518,1024,64);
  type('GUARDIA CIVIL',512,870,55,472);
  type('TRÁFICO',225,829,49,212,yellow);
  type('062',807,832,80,171);
  checks(0,887,1024,64);
  rect(1024,512,1024,512,green);
  flag(1468,573,136);
  type('GUARDIA CIVIL',1536,793,98,642);
  type('T R Á F I C O',1536,906,75,525,yellow);
  return atlas;
}

export function trafficWrap(){
  const texture=new T.CanvasTexture(art??=makeAtlas());
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return {texture,mirror:{value:1}};
}

export const trafficPaint=`
#ifdef TRAFFIC_WRAP
 if(body){
   vec3 p=vTrimPanel.xyz;
   float x=p.x*wrapMirror;
   vec2 atlasUV;
   float activeWrap=1.;
   if(p.z < -1.92 && abs(x)<.88 && p.y<1.17){
     atlasUV=vec2(.25-x*.25,clamp((p.y-.34)*.59,.003,.496));
   }else if(p.z>1.10 && p.y>.83 && abs(x)<.70){
     atlasUV=vec2(.75-x*.25,clamp((2.26-p.z)*.43,.004,.496));
   }else{
     atlasUV=vec2(clamp(.5-sign(x)*p.z/4.48,.002,.998),clamp(.5+p.y/2.4,.503,.996));
     activeWrap=smoothstep(.71,.81,abs(x))*(1.-smoothstep(1.08,1.12,p.y));
   }
   vec3 film=texture2D(trafficAtlas,atlasUV).rgb;
   diffuseColor.rgb=mix(diffuseColor.rgb,film*.91,activeWrap);
   metalnessFactor=mix(metalnessFactor,.15,activeWrap);
   totalEmissiveRadiance+=film*activeWrap*(.035+.13*step(.77,film.g)*step(film.b,.18));
 }
#endif
`;
