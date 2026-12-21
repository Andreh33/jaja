import { Frame, Q, p, sides, type Paint } from './kit';

const ash:Paint=['stone','#4d4942'];
const granite:Paint=['stone','#aaa198'];
const dry:Paint=['cloth','#ead6a9'];
const moss:Paint=['plant','#736b32'];
const neutral:Paint=['stone','#a99d87'];

export function fissure(f:Frame,x:number,y:number,z:number,angle:number,scale:number,paint:Paint=ash){
  f.box(x,y+.002,z,.231*scale,.0031,.934*scale,paint,{ry:angle,detail:'near',shape:'fissure',map:'losa'});
}

export function seasonal(f:Frame,x:number,y:number,z:number,scale=1){
  f.box(x,y+.009,z,.805*scale,.023,.967*scale,dry,{shape:'leafLitter',map:'tela',ry:Math.sin(x+z),detail:'near'});
}

export function wetjoint(f:Frame,x:number,y:number,z:number){
  const u=f.at(x,y,z);
  for(let i=-1;i<2;i++){
    u.box(.033*i,.006,.134*i,.019,.016,.166,moss,{shape:'seat',ry:.661*i,detail:'near'});
    for(const j of sides)u.box(.041*i,.037,.119*i,.029,.099,.009,i===1?p.olive:p.leaf,
      {shape:'wedge',ry:.527*j,rz:j*(.613+.327*i),detail:'near'});
  }
}

export function drainage(f:Frame,top:number,w:number,d:number){
  f.box(0,top-.008,0,w,.017,d,p.soot,{map:'acero',detail:'near'});
  f.box(0,top-.003,0,w*.951,.022,d*.963,p.lead,{map:'acero',shape:'gully',detail:'near'});
  for(const s of sides)for(const t of sides){
    f.pole(w*.432*s,top+.004,d*.454*t,.026,.011,p.zinc,{detail:'near'});
  }
}

export function utilityCover(f:Frame,top:number,r:number){
  f.pole(0,top-.006,0,r*2.108,.019,neutral,{map:'losa',detail:'near'});
  f.pole(0,top-.005,0,r*2,.031,['steel','#61625e'],{shape:'castCover',detail:'near',map:'acero'});
  if(r>.27)fissure(f,.076,top,.49,.79,.77);
}

/** Short sculpted granite runs break at changes in grade. The chamfer stones
 * extend into the existing straight kerbs. The road strip below stays visible
 * at distance, even when decorative seams are culled. */
export function kerb(f:Frame,s:number,length:number,top:number,index:number){
  const axis=f.at(.136*s,0,0);
  axis.pave(0,0,.273,length,p.stone,.082).map='losa';
  const courses=Math.max(1,Math.round(length/7.683));
  const size=length/courses;
  for(let i=0;i<courses;i++){
    const z=(i+.5-courses*.5)*size;
    axis.box(0,.055,z,.279,.133,size,granite,{shape:'kerb',map:'losa',detail:'near',ry:i%2?2*Q:0});
    if(length<11||i===0||i===courses-1)continue;
    const u=f.at(0,0,z);
    if((i+index)%2===0)seasonal(u,.709*s,top,z*.113,.743);
    if((i+index)%3===0)fissure(u,-.927*s,top+.006,.663,-.717*s,1.163,['slate','#272926']);
    if((i+index)%4===0){
      wetjoint(u,.284*s,.046,-.571);
      for(let j=0;j<4;j++){
        u.box(-.099*s,.073+j*.003,.681+.108*j,.116,.017,.127,j%2?p.curb:p.stone,
          {shape:'weatheredPaver',ry:1.829*j,detail:'near',map:'losa'});
      }
    }
  }
}

export function radius(f:Frame,w:number,d:number){
  const r=1.106;
  for(const sx of sides)for(const sz of sides){
    // Local +X,+Z point towards the junction. The triangular fill is a
    // different height from both intersecting strips, preventing z fights.
    const orient=sx>0?sz>0?2:-1:sz>0?1:0;
    const q=f.at(sx*(w*.5+r*.5),0,sz*(d*.5+r*.5),orient);
    q.pave(0,0,r+.003,r+.003,p.asphalt,.043).map='calzada';
    q.box(0,.081,0,r,.083,r,granite,{shape:'cornerStone',detail:'medium',map:'losa',fixed:true,solid:false});
    q.box(-.316,.088,-.316,.472,.066,.468,p.paving,{shape:'weatheredPaver',detail:'near',map:'plaza',fixed:true,solid:false});
  }
}

export function doorway(f:Frame,width:number,opening:number,metal:boolean){
  const bed=f.pave(0,.686,width-.072,1.307,p.salt,.091);
  bed.map='plaza';
  const joints=f.trimOn(bed,'near');
  joints.pave(0,1.352,width-.201,.11,p.dust,.099).map='losa';
  const threshold=metal?p.lead:p.limestone;
  joints.pave(0,.132,opening-.154,.644,threshold,.116).map=metal?'acero':'losa';
  for(let j=0;j<3;j++)joints.pave(0,.242+.064*j,opening-.272,.021,p.slate,.119).map='acero';
  for(const s of sides){
    const x=(width+opening)*.25*s;
    const size=(width-opening)*.5-.094;
    const t=joints.at(x,0,0);
    t.pave(0,.339,size,.209,p.dust,.112).map='losa';
    t.pave(0,.413,size,.04,p.slate,.116).map='losa';
    const count=Math.floor(size/.843);
    for(let j=0;j<count;j++){
      const dz=(j+.5-count*.5)*size/count;
      t.box(dz,.098,.872,size/count-.014,.034,.826,j%3?granite:p.paving,
        {shape:'weatheredPaver',map:'plaza',ry:s===1?0:Math.PI});
    }
    if(s===1){
      fissure(t,.139,.118,.837,-1.19,.762);
      seasonal(t,size*.353,.117,.966,.572);
    }else{
      drainage(t.at(.183,0,.859,1),.115,.143,1.053);
      wetjoint(t,-.826,.117,.526);
    }
    t.pave(s*(size*.5-.274),.517,.438,.27,p.stone,.123).map='losa';
  }
}
