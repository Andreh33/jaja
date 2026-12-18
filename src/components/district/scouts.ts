import type { Group } from 'three';
import { Joinery } from './interiors-shared';
import { profile,type XYZ } from './vehicles-kit';
import { type Workshop } from './studio';

const {PI,sin,cos}=Math;
const ivory='#fff4dd';
const fur=[
  {coat:'#d98c4c',tabby:'#955122',scarf:'#195977',eyes:'#bed38a'},
  {coat:'#8e969c',tabby:'#3b464d',scarf:'#be3033',eyes:'#d7d875'},
  {coat:'#f3ede5',tabby:'#a36342',scarf:'#167564',eyes:'#72c9de'},
];

/** Three neighbourhood cats. The body is a single continuous profile from the haunches to the shoulders. */
function body(s:Workshop,p:Group,n:number){
  const c=new Joinery(s,'cat/body'+n);
  const {coat,tabby,scarf}=fur[n];
  const extent=profile([[0,.067],[.067,.142],[.159,.158],[.25,.126],[.348,.098],[.445,.081],[.518,.085]]);
  const centre=profile([[0,-.071],[.127,-.052],[.258,-.036],[.321,0],[.44,.023],[.518,.05]]);
  const ySize=.518;
  const silhouette=(u:number,v:number):XYZ=>{
    const a=PI*2*u,y=ySize*v,r=extent(y);
    return [r*cos(a),y,centre(y)+r*(1.042+.354*(1-v))*sin(a)];
  };
  c.patch(c.matte,22,18,silhouette,true,coat);
  c.patch(c.matte,9,10,(u,v)=>{
    const y=.215+.21*v;
    const a=(u-.5)*1.671;
    const r=extent(y);
    return [r*sin(a),y,centre(y)+r*(1.48-.7*y)*cos(a)+.002];
  },false,ivory);
  for(const d of [-1,1]){
    c.bead([.127*d,.132,-.016],[.075,.127,.106],coat,c.matte,[.283,0,.113*d]);
    c.bead([.145*d,.038,.071],[.056,.04,.113],ivory);
    c.bead([.053*d,.187,.134],[.044,.176,.044],coat,c.matte,[-.114,0,.026*d]);
    c.bead([.053*d,.043,.161],[.049,.042,.087],ivory);
    for(let i=0;i<3;i++){
      const delta=(i-1)*.025;
      c.bead([.053*d+delta,.033,.221],[.014,.021,.022],ivory);
      const h=.248+.044*i;
      const side=extent(h);
      c.line(c.matte,[[side*.492*d,h+.051,-.169+.026*i],[side*d,h+.021,centre(h)],[side*.911*d,h,centre(h)+side*.571]],.008,6,false,tabby);
    }
    for(let i=0;i<2;i++)c.line(c.matte,[[d*.022,.202+i*.041,.152],[d*.068,.184+i*.041,.17],[d*.092,.183+i*.042,.139]],.008,7,false,tabby);
  }
  c.pipe([0,.447,.031],.095,.043,scarf,c.matte,[.08,0,0],.953,18);
  c.trim([0,.425,.124],.021,.005,'#e5b34a');
  c.bead([0,.392,.136],[.023,.022,.021],'#ffe19f',c.lit);
  c.attach(p,true);
}

function muzzle(s:Workshop,p:Group,n:number){
  const c=new Joinery(s,'cat/face'+n);
  const {coat,tabby,eyes}=fur[n];
  const black='#19171b',pink='#bf765e';
  c.bead([0,0,0],[.143,.127,.126],coat);
  c.bead([0,-.068,.083],[.088,.055,.052],ivory);
  c.bead([0,.027,.093],[.032,.065,.028],ivory);
  c.bead([0,-.027,.158],[.019,.011,.013],pink);
  c.line(c.matte,[[0,-.036,.153],[0,-.058,.151]],.002,1,false,black);
  c.line(c.matte,[[0,.121,.026],[0,.108,.069],[0,.079,.098]],.009,6,false,tabby);
  for(const d of [-1,1]){
    c.bead([.044*d,-.042,.118],[.054,.041,.039],ivory);
    c.line(c.matte,[[0,-.059,.15],[.026*d,-.072,.141],[.044*d,-.063,.139]],.002,7,false,black);
    for (let i=0;i<4;i++){
      const y=-.034-i*.01;
      c.line(c.matte,[[.068*d,y,.155],[.13*d,y+.012-i*.008,.158],[.214*d,y+.018-i*.017,.158]],.0018,6,false,ivory);
    }
    const a=(u:number,v:number,depth:number):XYZ=>{
      const t=1-v;
      return [(d*(.102+.032*v)+(u-.5)*.117*t),.078+.144*v-.019*cos(u*PI),.063-depth+.018*t*sin(PI*u)-v*.039];
    };
    c.patch(c.matte,7,5,(u,v)=>a(u,v,.008),false,coat);
    c.patch(c.matte,7,5,(u,v)=>a(u,v,.098*(1-v)+.008),true,tabby);
    c.patch(c.matte,6,5,(u,v)=>a(.139+.711*u,.178+.663*v,.0),false,pink);
    for(let j=0;j<2;j++)c.patch(c.matte,4,4,(u,v)=>a(j,v,.008+.098*u*(1-v)),!!j,coat);
    c.bead([.063*d,.019,.113],[.033,.031,.023],black);
    c.bead([.063*d,.018,.118],[.028,.028,.022],eyes,c.lit);
    c.bead([.061*d,.018,.131],[.016,.028,.013],black);
    c.bead([.055*d,.029,.141],[.008,.009,.006],ivory,c.lit);
    c.line(c.matte,[[.039*d,.109,.014],[.049*d,.095,.07],[.04*d,.059,.096]],.008,9,false,tabby);
    for(const j of [0,1])c.line(c.matte,[[.127*d,.044-j*.037,.025],[.118*d,.024-j*.036,.07],[.094*d,.014-j*.047,.087]],.007,5,false,tabby);
  }
  const g=c.attach(p,true);
  g.position.set(0,.554,.061);
  return g;
}

export function kitten(s:Workshop,n:number){
  const cat=s.group(s.root);
  body(s,cat,n);
  const head=muzzle(s,cat,n);
  const c=new Joinery(s,'cat/tail'+n);
  const strip:XYZ[]=[[0,0,0],[-.157,-.025,-.04],[-.23,-.032,.054],[-.293,-.016,.118],[-.382,.024,.111],[-.39,.082,.135]];
  c.line(c.matte,strip,.038,18,false,fur[n].coat);
  c.line(c.matte,strip.slice(3),.039,11,false,fur[n].tabby);
  c.bead([-.386,.089,.139],[.037,.041,.036],ivory);
  const tail=c.attach(cat,true);
  tail.position.set(-.095,.091,-.151);
  s.shadow(cat,-.041,.011,.058,1.067,.822,.946);
  s.shadow(cat,-.028,.013,.012,.637,.568,.863);
  const bell=s.group(cat,0,.398,.129);
  s.light(bell,0,0,.016,.336,.257,'#ffd57a',.431);
  s.turns.push(t=>{
    if(!cat.visible)return;
    const age=t+n*1.737;
    head.rotation.y=.118+.393*sin(age*.913)+.124*sin(age*1.529);
    head.rotation.z=.129*sin(age*.842);
    head.rotation.x=-.114+.19*cos(age*1.749);
    head.position.y=.558+.007*sin(age*3.186);
    tail.rotation.x=.098*sin(age*3.264);
    tail.rotation.z=-.131-.151*cos(age*1.628);
    bell.scale.setScalar(.621+.217*sin(age*2.813));
  });
  return cat;
}

export function placeKitten(cat:Group,index:number,x:number) {
  const d=index%2===0?-1:1;
  cat.position.set(x+d*1.967,.283,3.271);
  cat.rotation.y=-d*.443;
  cat.scale.setScalar(1.133);
}
