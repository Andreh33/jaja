import { Box3, BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';

export type Pattern='dress'|'gown'|'coat'|'revers'|'bell'|'globe'|'vessel'|'pod'|'drop'|'flute'|'seat'|'pleat'|'basin';
type Ring=readonly [
  height:number,radiusX:number,radiusZ:number,
  pleatAmplitude?:number, front?:number,side?:number,
];

function fitted(geo:BufferGeometry){
  const box=new Box3().setFromBufferAttribute(geo.getAttribute('position') as Float32BufferAttribute);
  const c=box.getCenter(new Vector3()),size=box.getSize(new Vector3());
  geo.translate(-c.x,-c.y,-c.z);
  geo.scale(1/size.x,1/size.y,1/size.z);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Each closed ring is an actual section through the garment or turned part.
 * Fabric pleats grow toward a hem, turn by a fraction of a fold at the waist,
 * then fade at the neckline. The profile keeps its silhouette from every angle.
 */
function lathe(rings:readonly Ring[],segments=24,folds=0){
  const verts:number[]=[],triangles:number[]=[],uv:number[]=[];
  for(const [j,row] of rings.entries()){
    const [y,rx,rz,a=0,z=0,x=0]=row;
    const t=j/(rings.length-1);
    for(let i=0;i<segments;i++){
      const angle=Math.PI*2*i/segments;
      const wave=angle*folds+.933*t;
      const radius=1+a*(Math.sin(wave)+.34*Math.sin(2*wave+.241));
      verts.push(x+radius*rx*Math.sin(angle),y,z+radius*rz*Math.cos(angle));
      uv.push(i/segments,t);
      if(!j)continue;
      const lo=(j-1)*segments+i,hi=lo+segments,l1=(j-1)*segments+(i+1)%segments;
      triangles.push(lo,l1,hi,l1,l1+segments,hi);
    }
  }
  for(const i of [0,1]){
    const index=verts.length/3,first=i*(rings.length-1)*segments;
    verts.push(...verts.slice(3*first,3*first+3*segments));uv.push(...uv.slice(2*first,2*first+2*segments));
    const [y,,,,z=0,x=0]=rings[(rings.length-1)*i];
    const center=verts.length/3;
    verts.push(x,y,z);uv.push(.5,.5);
    for(let k=0;k<segments;k++){
      const a=index+k,b=index+(k+1)%segments;
      triangles.push(center,i?a:b,i?b:a);
    }
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setIndex(triangles);
  return fitted(geo);
}

function skirt(train:boolean){
  return lathe([
    [0,train?.478:.338,train?.452:.267,.119,train?-.132:0],
    [.061,train?.472:.331,train?.437:.263,.106,train?-.117:0],
    [.379,train?.358:.291,train?.296:.232,.091,train?-.061:0],
    [.781,train?.257:.236,.213,.071,-.023,.014],
    [1.029,.221,.168,.034,-.01,.012],
    [1.156,.193,.139,.014,.002,.001],
    [1.237,.164,.125,.008,.01,-.007],
    [1.349,.187,.134,.009,.023,-.01],
    [1.43,.222,.153,.008,.034,-.007],
    [1.511,.226,.139,.004,.015,-.004],
    [1.557,.229,.113,.002,.007,0],
    [1.586,.117,.091,.002,.003,.001],
  ],36,9);
}

export function fittings(name:string):BufferGeometry|undefined{
  switch(name){
    case 'dress':return skirt(false);
    case 'gown':return skirt(true);
    case 'coat':return lathe([
      [0,.241,.15,.021],[.079,.238,.151,.019],[.193,.213,.141,.017],
      [.317,.189,.134,.009],[.431,.194,.154,.009],[.584,.235,.159,.008],
      [.653,.261,.142,.004],[.699,.247,.131,.002],[.735,.195,.103],[.779,.117,.09],
    ],24,6);
    case 'revers':return lathe([
      [0,.063,.071,.016,-.024],[.228,.066,.074,.013,-.009],[.31,.064,.071,.011,.007],
      [.42,.089,.086,.011,.025],[.622,.095,.089,.004,.012],[.671,.085,.078],[.713,.044,.049],
    ],16,4);
    case 'bell':return lathe([
      [0,.48,.48],[.011,.499,.499],[.033,.498,.498],[.056,.463,.463],
      [.105,.427,.427],[.243,.334,.334],[.434,.241,.241],[.781,.167,.167],[.858,.132,.132],[.965,.083,.083],[1,.071,.071],
    ]);
    case 'globe':return lathe([
      [0,.21,.21],[.039,.245,.245],[.12,.336,.336],[.349,.473,.473],
      [.482,.498,.498],[.719,.461,.461],[.881,.367,.367],[1,.229,.229],
    ]);
    case 'vessel':return lathe([
      [0,.288,.288],[.085,.319,.319],[.294,.456,.456],[.483,.499,.499],[.729,.415,.415],
      [.834,.269,.269],[.932,.219,.219],[.973,.286,.286],[1,.291,.291],
    ]);
    case 'pod':return lathe([
      [0,.346,.347],[.087,.41,.432],[.202,.497,.5],[.746,.481,.485],[.921,.398,.398],[1,.28,.282],
    ],20);
    case 'drop':return lathe([
      [0,.066,.066],[.084,.337,.337],[.25,.499,.499],[.397,.45,.45],[.733,.166,.166],[1,.061,.061],
    ],8);
    case 'flute':return lathe([[0,.433,.433,.073],[.041,.439,.439,.073],[.911,.354,.354,.06],[1,.349,.349,.06]],40,10);
    case 'seat':return lathe([
      [0,.258,.28],[.079,.356,.38],[.288,.491,.477],[.697,.496,.483],[.912,.444,.421],[1,.263,.268],
    ],24);
    case 'basin':return lathe([
      [0,.241,.229],[.088,.316,.311],[.226,.386,.397],[.457,.461,.422],[.788,.498,.479],
      [.963,.5,.5],[1,.491,.496],[.979,.462,.461],[.787,.457,.441],[.565,.39,.373],[.307,.223,.201],
      [.274,.088,.093],
    ]);
    case 'pleat':return lathe([[0,.457,.451,.15],[.027,.466,.458,.14],[.981,.377,.377,.12],[1,.361,.371,.12]],36,9);
  }
}
