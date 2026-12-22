import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { survey, type Valley } from '../src/components/reflejo/vega/data';
import { supplement } from '../src/components/reflejo/vega/supplement';
import { foundations } from '../src/components/reflejo/vega/solid';
import { furniture } from '../src/components/reflejo/vega/furniture';
import { streamZ } from '../src/components/reflejo/vega/cabrillas-lecho';
import { westSpine } from '../src/components/reflejo/vega/pozoquebrao';

function read(file:string){
  return JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'));
}

test('Cabrillas • pass under the skewed bridge both ways, jump and climb a bank',()=>{
  const data:Valley=read('valle');
  survey(data,read('alturas-v1'));
  supplement(data);
  const g=new Ground([]);
  const objects=foundations(data,g);
  const props=furniture(new T.Scene(),g,data,true);
  objects.focus(3065,388);
  try {
    props.focus(2960,420);
    for (const [x,z] of [[2954.5,418.5],[2966.8,422.9],[2991.6,420.7],[3005.5,400.2]]){
      assert.ok(g.safe(bodyAt(x,z,g.floor(x,z)),true),'street furniture at '+x+','+z);
    }
    const walk=(start:number,end:number,route:(t:number)=>[number,number])=>{
      const [x,z]=route(start),p=bodyAt(x,z,g.floor(x,z));
      const n=Math.ceil(Math.abs(end-start)*10);
      let low=p.y;
      for(let j=1;j<=n;j++){
        const [u,v]=route(start+(end-start)*j/n);
        p.vx=(u-p.x)*30;
        p.vz=(v-p.z)*30;
        g.advance(p,1/30);
        assert.ok(g.safe(p,true) && Math.hypot(u-p.x,v-p.z)<.02,'blocked at '+u+','+v);
        low=Math.min(low,p.y);
      }
      return low;
    };
    for(const [a,b] of [[2734.5,3129],[3129,2734.5]])assert.ok(walk(a,b,x=>[x,streamZ(x)])< -3);
    assert.ok(walk(393.5,376,z=>[3079,z])< -3);
    assert.ok(walk(3043,3059,x=>[x,384.21-.238*(x-3056)])>=0);
    const yaw=Math.atan2(3.16,8.52),c=Math.cos(yaw),s=Math.sin(yaw);
    for(const lane of [-5.64,-3.65,-2.5,-1.2,0,1.2,2.5,3.65]){
      assert.ok(walk(-5.3,6.7,d=>[3065.75+c*lane-s*d,388.16+s*lane+c*d])>=0);
    }
    const p=bodyAt(3065,streamZ(3065),-3.1);
    p.vy=12;
    let top=-10;
    for(let i=0;i<60;i++){
      g.advance(p,1/60);
      top=Math.max(top,p.y);
    }
    assert.ok(top> -2.25 && top< -1.9);
    assert.ok(p.grounded && p.y< -3);
    assert.ok(!g.safe(bodyAt(2733.5,475.85,-2.22),true));

    // The cycleway has two clear lines through the bench, bin and rail.
    const path=new T.CatmullRomCurve3([...westSpine,[2967,414.9],[2992,412.7],[3029.8,409.25],[3033,408.3],
      [3052.1,399.7],[3055.1,398.3],[3058.72,395.8],[3060,393.07],[3060.67,391.29],
      [3061.96,387.91],[3063.51,383.79],[3064.31,381.44],[3064.32,380.22],
      [3064.291,376.047],[3064.987,371.324],[3066.244,368.366]].map(([x,z])=>new T.Vector3(x,0,z)));
    const stations=path.getSpacedPoints(1700);
    for(let i=1;i<stations.length;i++){
      const here=stations[i],prev=stations[i-1];
      const yaw=Math.atan2(here.z-prev.z,here.x-prev.x);
      for(const lane of [-.25,.25]){
        const x=here.x-Math.sin(yaw)*lane,z=here.z+Math.cos(yaw)*lane;
        const y=g.floor(x,z);
        assert.ok(y>=0 && g.safe(bodyAt(x,z,y),true),'cycle lane at '+x+','+z);
      }
    }
    assert.ok(g.floor(2933.94,422.99)>.16);
    assert.ok(g.floor(2951.37,421.467)>.16);
  } finally {props.dispose();objects.dispose();}
});
