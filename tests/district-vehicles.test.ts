import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group, Mesh, MeshStandardMaterial, Texture, Vector3, type BufferGeometry, type BufferAttribute } from 'three';
import { Workshop } from '../src/components/district/studio';
import { createShowcaseCar, drivingTest } from '../src/components/district/vehicles';
import { dimensions } from '../src/components/district/vehicles-body';
import { manoeuvre, poseAt, tyreAt } from '../src/components/district/vehicles-drive';

function close(a:number,b:number,tolerance=1e-6) {
  assert.ok(Math.abs(a-b)<tolerance,`${a} does not match ${b}`);
}

// Keep real Three.js buffers and matrices. Substitute only the two texture
// sources that require a browser (canvas lettering and local shop photos).
class Garage extends Workshop {
  texture(key:string) {
    if(!this.maps.has(key))this.maps.set(key,new Texture());
    return this.maps.get(key)!;
  }
  photo(url:string){return this.texture(url);}
}

test('showroom cars and the lighter road variant have valid, bounded geometry',()=>{
  const garage=new Garage();
  try{
    let spin=0;
    for(const shop of ['agora','autosrs','street'] as const) {
      const street=shop==='street';
      const car=createShowcaseCar(street?'autosrs':shop,garage,street?()=>spin:undefined);
      let calls=0,faces=0;
      car.traverse(o=>{
        if(!(o instanceof Mesh))return;
        calls++;
        const {index,attributes}=o.geometry as BufferGeometry;
        assert.ok(index);
        faces+=index.count/3;
        for(const a of Object.values(attributes) as BufferAttribute[]) {
          assert.equal(a.count,attributes.position.count);
          assert.ok(a.array.every(Number.isFinite));
        }
        const vertices=attributes.position.count;
        assert.ok(index.array.every((i:number)=>i<vertices));
        assert.ok(garage.shapes.get(o.name)===o.geometry,'uncached mesh '+o.name);
      });
      assert.ok(calls<=(street?25:50),shop+': draw budget');
      assert.ok(faces<=(street?26000:98000),shop+': triangle budget');
      assert.ok(garage.external.has(car),'moving wheels must survive automatic batching');
      const bounds=new Box3().setFromObject(car,true);
      assert.ok(bounds.min.x>=-2.565&&bounds.max.x<=2.565);
      assert.ok(bounds.max.z<=1.285&&bounds.min.z>=-1.285);
      close(bounds.min.y,0,.001);
      assert.ok(bounds.max.y<=2.06&&bounds.max.y>=1.69);
      if(street){
        spin=-4.25;
        garage.turns.forEach(t=>t(1));
        const hubs=car.children.filter(o=>o instanceof Group&&Math.abs(o.position.x)>1);
        assert.equal(hubs.length,4);
        for(const hub of hubs)close(hub.rotation.z,spin);
        close(car.rotation.z,0);
      }
    }
    for(const name of ['autoescuela-agora','autos-rs-montijo']){
      assert.ok(garage.maps.has('/district/brands/'+name+'.webp'));
    }
  }finally{garage.dispose();}
});

test('each tyre rolls its own arc and steers tangent to its trajectory',()=>{
  const m=dimensions('agora');
  const centre=.874;
  const initial=poseAt(.45,m.axle);
  assert.ok(initial.steering>0);
  assert.equal(initial.turn,0);
  const mid=poseAt(1.84,m.axle);
  const inside=tyreAt(m,centre,1,1,mid.turn,mid.steering);
  const outside=tyreAt(m,centre,1,-1,mid.turn,mid.steering);
  assert.ok(inside.angle>outside.angle);
  assert.ok(inside.spin<outside.spin);
  for(const end of [-1,1]) for(const d of [-1,1]) {
    const sample=(t:number)=>{
      const p=poseAt(t,m.axle);
      const wheel=tyreAt(m,centre,end,d,p.turn,p.steering);
      const c=Math.cos(p.angle),s=Math.sin(p.angle);
      const dx=end*m.axle,dz=d*centre;
      return {
        x:p.x+c*dx-s*dz,z:p.z+s*dx+c*dz,
        facing:p.angle+wheel.angle,spin:wheel.spin,
      };
    };
    for(let i=1;i<370;i++){
      const t=i*.01;
      const a=sample(t-.0001),b=sample(t+.0001);
      const dx=b.x-a.x,dz=b.z-a.z;
      close(Math.hypot(dx,dz),m.radius*(b.spin-a.spin),1e-9);
      if(dx>1e-7)close(Math.atan2(dz,dx),sample(t).facing);
    }
  }
});

test('the driving arc clears the glass, side walls, desk, bookcase, cones and signs',()=>{
  const m=dimensions('agora');
  // Conservative rectangles for the body, including number plates,
  // and a second wider box for the two mirrors.
  const sections=[[0,2.545,1.052],[.693,.17,1.28]];
  const obstacles=[
    [-3.48,1.461,.295],[3.584,1.251,.481],[-2.69,1.72,.307],
    [-2.37,2.15,.307],[2.12,2.16,.307],
  ];
  for(let i=0;i<=200;i++){
    const p=poseAt(manoeuvre.duration*i/200,m.axle);
    const c=Math.cos(p.angle),s=Math.sin(p.angle);
    for(const [offset,w,d] of sections){
      const x=p.x+c*offset,z=p.z+s*offset;
      const local=(X:number,Z:number)=>[(X-x)*c+(Z-z)*s,-(X-x)*s+(Z-z)*c];
      for(const [X,Z,r] of obstacles) {
        const [u,v]=local(X,Z);
        const separation=Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-d));
        assert.ok(separation-r>.04,`near ${X},${Z} at ${i}`);
      }
      for(const side of [-d,d])for(const end of [-w,w]){
        const X=x+c*end-s*side,Z=z+s*end+c*side;
        assert.ok(Math.abs(X)<4.46&&Z<2.63&&Z>-2.73);
      }
      // The countertop extends rightwards and backwards from this corner.
      const [,v]=local(.246,-2.023);
      assert.ok(-v-d>.04);
    }
  }
});

test('the learner car indicates first, reverses mid-arc, and returns to the parked transform',()=>{
  const garage=new Garage();
  try{
    drivingTest(garage,garage.root);
    const car=garage.root.children[0];
    assert.equal(garage.tracking.get('autoescuela-agora'),car);
    const start=car.position.clone(),rotation=car.rotation.clone();
    const hubs=car.children.filter(o=>o instanceof Group&&Math.abs(o.position.x)>1);
    const lights=car.children.find(o=>o instanceof Group&&o.name==='Intermitente derecho');
    assert.equal(hubs.length,4);
    assert.ok(lights&&!lights.visible);
    const brake=car.getObjectByName('Luces de freno');
    assert.ok(brake&&!brake.visible);
    const highStop=garage.paint.get('vehicle/school-stop');
    assert.ok(highStop instanceof MeshStandardMaterial);
    const parked=highStop.emissiveIntensity;
    let elapsed=0;
    function tick(active:boolean,frames:number){
      garage.displays.set('autoescuela-agora',active?1:0);
      for(let i=0;i<frames;i++){
        elapsed+=1/60;
        garage.turns.forEach(f=>f(elapsed));
      }
    }
    tick(true,14);
    assert.ok(lights.visible);
    close(start.distanceTo(car.position),0);
    tick(true,93);
    assert.ok(start.distanceTo(car.position)>.35);
    for(const hub of hubs){
      const stator=hub.getObjectByName('Pinza de freno');
      assert.ok(stator);
      const vertical=new Vector3(0,1,0);
      const localUp=vertical.clone().applyQuaternion(stator.quaternion).applyQuaternion(hub.quaternion);
      close(localUp.distanceTo(vertical),0);
      assert.ok(Math.abs(hub.rotation.z)>.22);
      if(hub.position.x>0)assert.ok(hub.rotation.y<-.3);
    }
    tick(true,31);
    assert.ok(brake.visible);
    assert.ok(highStop.emissiveIntensity>parked);
    const intermediate=car.position.x;
    tick(false,27);
    assert.ok(car.position.x<intermediate);
    tick(true,230);
    assert.ok(car.position.x>intermediate);
    assert.equal(lights.visible,false);
    tick(false,270);
    close(car.position.distanceTo(start),0);
    close(car.rotation.y,rotation.y);
    close(highStop.emissiveIntensity,parked);
    assert.equal(brake.visible,false);
    assert.equal(lights.visible,false);
    for(const hub of hubs) {
      close(hub.rotation.y,0);
      close(hub.rotation.z,0);
    }
  }finally{garage.dispose();}
});

test('switching the Kuga projector modules does not change traffic or learner lamps',()=>{
  const garage=new Garage();
  try{
    const traffic=createShowcaseCar('autosrs',garage,()=>0);
    const main=createShowcaseCar('autosrs',garage);
    const learner=createShowcaseCar('agora',garage);
    const drl=garage.paint.get('vehicle/drl'), led=garage.paint.get('vehicle/show-beam');
    assert.ok(led instanceof MeshStandardMaterial&&drl instanceof MeshStandardMaterial);
    const day=drl.emissiveIntensity,power=led.emissiveIntensity;
    let modules=0;
    main.traverse(node=>{if(node instanceof Mesh&&node.material===led)modules++;});
    assert.equal(modules,1,'beam projector modules share one material batch');
    for(const vehicle of [traffic,learner])vehicle.traverse(node=>{
      if(node instanceof Mesh)assert.notEqual(node.material,led);
    });
    let last=0;
    for(const intensity of [0,.5,1]){
      garage.displays.set('autos-rs-montijo',intensity);
      garage.turns.forEach(f=>f(intensity));
      assert.ok(led.emissiveIntensity>last);
      close(drl.emissiveIntensity,day);
      last=led.emissiveIntensity;
    }
    garage.displays.set('autos-rs-montijo',0);
    garage.turns.forEach(f=>f(2));
    close(led.emissiveIntensity,power);
  }finally{garage.dispose();}
});
