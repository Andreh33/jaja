import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { reliefBudget } from '../src/components/reflejo/parallax';
import { lowTide } from '../src/components/reflejo/pools';
import { portals } from '../src/components/reflejo/vega/access';
import { afterRain } from '../src/components/reflejo/vega/after-rain';
import { closures, closureSolid, paintClosure } from '../src/components/reflejo/vega/cierres';
import { roofIndices, roofPoints } from '../src/components/reflejo/vega/cubiertas';
import { edge, survey, type Shell, type Valley } from '../src/components/reflejo/vega/data';
import { facades, type Front } from '../src/components/reflejo/vega/facades';
import { failure, partition } from '../src/components/reflejo/vega/fracture';
import { Batch, building, finish, frontage, wallPaint } from '../src/components/reflejo/vega/geometry';
import { montijo } from '../src/components/reflejo/vega/montijo';
import { puebla } from '../src/components/reflejo/vega/puebla';
import { ruins } from '../src/components/reflejo/vega/remains';
import { alignStreets } from '../src/components/reflejo/vega/replanteo';
import { retained, streetCoat } from '../src/components/reflejo/vega/revestimiento';
import { supplement } from '../src/components/reflejo/vega/supplement';

const empty: Valley = {
  tiles: {}, plazas: [], names: [], places: [], streets: [], squares: [], network: [],
};
const front: Front = {
  x: 3437, z: -630, w: 10, h: 6, yaw: .67, shellId: 66, edgeId: 0,
  kind: 0, floors: 2, town: 0, seed: 42,
};

function weather(mobile: boolean) {
  const canopy = new T.Texture<HTMLImageElement>();
  const slot = {value: canopy}, active = {value: 1};
  const reliefSteps = {value: reliefBudget('balanced', mobile, false)};
  return {
    canopy, sunset: {value: 0}, wet: {value: 0},
    atlasSet: {albedo: slot, normalSheet: slot, active, heightActive: active, reliefSteps, dispose() {canopy.dispose()}},
  };
}

function shaderFor(material: T.Material) {
  const shader = {...T.ShaderLib.standard, defines: {}, uniforms: {}} as T.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  assert.doesNotMatch(shader.fragmentShader, /NaN|undefined/);
  return shader;
}

function dispose(root: T.Group) {
  root.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    node.geometry.dispose();
    node.material.map?.dispose();
    node.material.dispose();
  });
}

function district() {
  const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
  survey(data, JSON.parse(readFileSync('public/district/reflejo/vega/alturas-v1.json','utf8')));
  supplement(data);
  alignStreets(data);
  portals(data);
  return data;
}

test('Las fincas de muestra conservan pintura y zócalo al abrir una puerta y romper el paño', () => {
  const data = district();
  const rows = Object.values(data.tiles).flatMap(([build]) => build);
  const samples = [
    [9634, 2, 'wash', 1], [10360, 2, 'mosaic', 45], [12382, 3, 'mosaic', 45],
    [17296, 7, 'checker', 44], [17589, 6, 'brick', 3], [17587, 2, 'ceramic', 43],
    [18198, 4, 'rubble', 42], [17469, 5, 'granite', 2],
  ] as const;
  for (const [id, edge, skirt, code] of samples) {
    const row = rows.find(r => r[4]===id)!;
    const f = frontage([row],data).find(f => f.edgeId===edge)!;
    const coat = streetCoat(f.town,id,f.floors);
    assert.equal(coat.skirt,skirt);
    assert.deepEqual(wallPaint(row),{col:coat.col,brick:!!coat.brick});
    const holes = [{left:-2.06, right:-1.55, bottom:0, top:1.55}];
    for (const mobile of [false,true]) {
      const group = facades([{...f,threshold:.65}], mobile, undefined, undefined, undefined,
        (_,x,y,w,h,_roof,split)=>retained(holes,x,y,w,h,split));
      try {
        const colour = new T.Color();
        let walls = 0, feet = 0;
        group.traverse(mesh=>{
          if (!(mesh instanceof T.InstancedMesh)) return;
          const finishes = mesh.geometry.getAttribute('finish');
          for(let i=0;i<mesh.count;i++){
            mesh.getColorAt(i,colour);
            if (finishes.getX(i)===1 && colour.getHex()===coat.col) walls++;
            if (finishes.getX(i)===code && colour.getHex()===coat.base) feet++;
          }
        });
        assert.ok(walls>=2 && feet>=2,`Finca ${id} · paños ${walls} · zócalos ${feet}`);
      } finally {
        dispose(group);
      }
    }
  }
});

test('Rosario conserva la puerta central y los seis cristales en el frente norte del banco', () => {
  const data = district();
  const row = Object.values(data.tiles).flatMap(([build])=>build).find(r=>r[4]===17018)!;
  const f = frontage([row],data).find(f=>f.edgeId===8)!;
  assert.equal(f.threshold,.71);
  assert.ok(Math.hypot(f.x-2795.375,f.z-904.21)<.01 && Math.cos(f.yaw)<-.99);
  const placement = new T.Matrix4().makeRotationY(f.yaw).setPosition(f.x,0,f.z).invert();
  function panes(mobile: boolean, cut: boolean) {
    const hole = [{left:1.75,right:2.55,bottom:0,top:2.86}];
    const group = facades([f],mobile,undefined,undefined,undefined,cut?
      (_,x,y,w,h,_roof,split)=>retained(hole,x,y,w,h,split):undefined);
    const pieces:{x:number;w:number;offset:number;sourceWidth:number}[] = [];
    try {
      group.traverse(mesh=>{
        if (!(mesh instanceof T.InstancedMesh)) return;
        const code = mesh.geometry.getAttribute('finish');
        const uv = mesh.geometry.getAttribute('intactPanel');
        const matrix = new T.Matrix4(), centre = new T.Vector3(), span = new T.Vector3();
        for(let i=0;i<mesh.count;i++) {
          mesh.getMatrixAt(i,matrix);
          matrix.premultiply(placement);
          centre.setFromMatrixPosition(matrix);
          span.setFromMatrixScale(matrix);
          // Exclude the rotated door, folded inside the open jamb.
          if (centre.z<-.25 || centre.y-span.y*.5>2.12 || centre.y+span.y*.5<.06) continue;
          assert.ok(Math.abs(centre.x)-span.x*.5>.615);
          if (code.getX(i)!==48) continue;
          pieces.push({x:centre.x,w:span.x,offset:uv?.getX(i)??0,sourceWidth:uv?.getZ(i)??0});
        }
      });
      return pieces.sort((a,b)=>a.x-b.x);
    } finally { dispose(group) }
  }
  const desktop = panes(false,false);
  assert.equal(desktop.length,6);
  assert.deepEqual(panes(true,false),desktop);
  const pane = desktop[3];
  for (const mobile of [false,true]) {
    const cut = panes(mobile,true);
    assert.equal(cut.length,7);
    const halves = cut.filter(p=>p.sourceWidth>0);
    assert.equal(halves.length,2);
    for (const p of halves) {
      assert.ok(Math.abs(p.sourceWidth-pane.w)<.001);
      assert.ok(Math.abs(p.x-p.w*.5-p.offset-(pane.x-pane.w*.5))<.001);
    }
  }
});

test('La elección del acabado no consume el azar de los huecos', () => {
  function panes(id: number, mobile: boolean){
    const group = facades([{...front,shellId:id,threshold:.71}],mobile);
    const matrices:number[][] = [];
    try {
      group.traverse(mesh=>{
        if (!(mesh instanceof T.InstancedMesh)) return;
        const finish = mesh.geometry.getAttribute('finish');
        const panel = new T.Matrix4();
        for(let i=0;i<mesh.count;i++)if(finish.getX(i)===6){
          mesh.getMatrixAt(i,panel);
          matrices.push(panel.toArray());
        }
      });
      return matrices;
    } finally {
      dispose(group);
    }
  }
  const reference = panes(9634,false);
  assert.ok(reference.length>2);
  for (const id of [10360,9964,8062,8101]) {
    assert.deepEqual(panes(id,true),reference);
    assert.deepEqual(panes(id,false),reference);
  }
});

test('El esmalte y las tapias cambian de acabado sin desplazar muretes ni barrotes', () => {
  const used = new Set<number>();
  for (const kind of ['wall','garden','yard'] as const) {
    for(let i=0;i<12;i++){
      const a = {x:2731+i,z:639,dx:.8,dz:.6,length:6,kind,side:1,ink:0x354138,height:1.94};
      const b = {...a,ink:0x294346};
      const m = new Batch(), p = new Batch();
      paintClosure(m,a);
      paintClosure(p,b);
      assert.deepEqual(closureSolid(a),closureSolid(b));
      assert.deepEqual(m.pts,p.pts);
      assert.deepEqual(m.ids,p.ids);
      assert.deepEqual(m.uv,p.uv);
      for (let j=2;j<m.uv.length;j+=3)used.add(m.uv[j]);
      if (kind!=='wall') assert.notDeepEqual(m.tint,p.tint);
    }
  }
  assert.ok(used.has(30.75) && used.has(31) && used.has(31.25));
  assert.ok([...used].every(code=>Math.round(code)<32));
});

test('Las tapias a ambos lados de los accesos comparten acabado en las calles replanteadas', () => {
  const data = district();
  const runs = Object.values(data.tiles).flatMap(([,lanes]) => lanes.flatMap(closures));
  for (const [left,right,top,foot] of [
    [256119,256682,0xf7f5ee,0x87847e],
    [274037,273999,0xecd7af,0xa89381],
    [228132,228842,0xf7f5ee,0xf7f5ee],
  ]) {
    for (const cm of [left,right]) {
      const piece = runs.find(r=>r.kind==='wall' && Math.round(r.x*100)===cm && r.z>0);
      assert.ok(piece, String(cm));
      const b = new Batch(), shades = new Set<number>();
      paintClosure(b,piece);
      for (let i=0;i<b.uv.length;i+=3) {
        if (b.uv[i+2]===31) shades.add(new T.Color().fromArray(b.tint,i).getHex());
      }
      assert.ok(shades.has(top) && shades.has(foot));
    }
  }
});

test('Las medianeras conservan el registro de bloque y portón en el corte y al reconstruir', () => {
  const data = district();
  const rows = Object.values(data.tiles).flatMap(([build]) => build);
  const root = new T.Group(), scene = weather(true), main = finish(scene);
  const view = ruins(root,main,data,scene,true,undefined,dispose);
  try {
    // On a two-sided wall only the depth query should use the viewer-facing
    // normal. The material still needs the actual winding to light the inside.
    const vertex = shaderFor(main).vertexShader;
    const bias = vertex.indexOf('dot(transformedNormal,mvPosition.xyz)');
    assert.ok(vertex.indexOf('#include <normal_vertex>') < bias);
    assert.ok(bias > 0 && bias < vertex.indexOf('#include <shadowmap_vertex>'));
    for (const [id,i,detail,x,z] of [
      [9027,0,1,3513.7,-606.94], [12687,1,2,4154.27,-1065.96],
      [12686,1,3,4141.68,-1069.02], [15464,0,4,2650.62,950.79],
      [15442,2,5,2666.98,963.1],
      [12687,0,6,4147.79,-1071.10], [12686,0,6,4140.99,-1064.92],
      [9586,3,7,3701.14,-339.76], [9586,2,6.5,3699.83,-337.54],
      [9588,0,6.5,3701.55,-331.39], [9585,3,6.5,3703.24,-325.36],
    ]) {
      const row = rows.find(r=>r[4]===id)!;
      const f = edge(row,i,(i+1)%row[5][0]);
      assert.ok(Math.hypot(f.x-x,f.z-z)<.02);
      assert.ok(!frontage([row],data).some(face=>face.edgeId===i));
      const code = 32+detail/16;
      const whole = new Batch();
      building(whole,row);
      assert.equal(whole.uv.filter((n,j)=>j%3===2 && n===code).length,4);
      const plan = partition(row,100);
      const bays = plan.base.filter(c=>c.face===i);
      const cut = bays[Math.floor(bays.length/2)];
      assert.ok(bays.length>1);
      const states = [[cut.key],[]];
      for (const keys of states) {
        const hits = new Set(keys);
        const state = failure(plan,hits);
        view.render({plan,state,hits});
        const group = root.getObjectByName('Mampostería · '+id)!;
        let count = 0;
        for(const mesh of group.children) {
          if(!(mesh instanceof T.Mesh)||mesh.material!==main)continue;
          const pos = mesh.geometry.getAttribute('position');
          const uv = mesh.geometry.getAttribute('surfaceRef');
          for(let j=0;j<uv.count;j++) {
            if(uv.getZ(j)!==code)continue;
            const u=(f.x-pos.getX(j))*Math.cos(f.yaw)+(pos.getZ(j)-f.z)*Math.sin(f.yaw);
            assert.ok(Math.abs(uv.getX(j)*2.2-u)<.001);
            assert.ok(Math.abs(uv.getY(j)*2+f.h-pos.getY(j))<.001);
            count++;
          }
        }
        if(keys.length)assert.ok(count>0 && (bays.length<=2 || count>4));
        else assert.equal(count,4);
        view.remove(id);
      }
    }
  } finally {
    view.dispose();
    main.dispose();
    scene.atlasSet.dispose();
  }
});

test('Cubierta suelta e intacta comparten UV sin estirar la teja sobre los hastiales oblicuos', () => {
  const row: Shell = [388,0,1,1,17296,[4],[135,93,751,208,502,1454,-173,1306],[2,3,0,2,0,1],[]];
  const points = roofPoints(row)!;
  const whole = new Batch(), moving = new Batch();
  building(whole,row);
  building(moving,row,true);
  assert.deepEqual(whole.uv.slice(-moving.uv.length),moving.uv);
  assert.deepEqual(whole.tint.slice(-moving.tint.length),moving.tint);
  const ends = moving.ids.slice(row[7].length);
  assert.equal(ends.length,roofIndices.length);
  for(let i=0;i<ends.length;i++){
    const vertex = new T.Vector3().fromArray(moving.pts,3*ends[i]);
    assert.ok(vertex.equals(points[roofIndices[i]]));
    const gable = i<3 || (i>=9 && i<12);
    assert.equal(moving.uv[3*ends[i]+2],gable?0:7);
    if(!gable && roofIndices[i]>=4) assert.ok(Math.abs(moving.uv[3*ends[i]+1])<1e-8);
  }
  for(let i=0;i<ends.length;i+=3){
    const [a,b,c] = ends.slice(i,i+3).map(index=>new T.Vector2().fromArray(moving.uv,3*index));
    assert.ok(Math.abs(b.sub(a).cross(c.sub(a)))>.1);
  }
});

test('El giro de una cubierta desprendida mantiene los hastiales sobre el mismo pivote', () => {
  const data = district();
  const row = Object.values(data.tiles).flatMap(([build])=>build).find(r=>r[4]===16239)!;
  assert.ok(roofPoints(row));
  const plan = partition(row,100);
  const hits = new Set(plan.base.map(cell=>cell.key));
  const state = failure(plan,hits);
  assert.ok(state.roof);
  const roof = new Batch();
  building(roof,row,true);
  const root = new T.Group(), scene = weather(true), main = finish(scene);
  const view = ruins(root,main,data,scene,true,undefined,dispose);
  try {
    view.render({plan,state,hits},failure(plan,new Set()),new T.Vector3(plan.cx+1,1,plan.cz));
    const slab = root.getObjectByName('Cubierta · remates en caída')?.parent;
    assert.ok(slab instanceof T.Mesh);
    const uv = slab.geometry.getAttribute('surfaceRef');
    const pos = slab.geometry.getAttribute('position');
    for (const t of [0,.38]) {
      view.update(t);
      slab.updateMatrixWorld(true);
      if(t>0) {
        assert.ok(slab.position.y<row[0]*.01);
        assert.ok(slab.quaternion.angleTo(new T.Quaternion())>.001);
      }
      for (const id of roof.ids) {
        const local = new T.Vector3().fromBufferAttribute(pos,id);
        const source = new T.Vector3().fromArray(roof.pts,3*id);
        const pivot = new T.Vector3(plan.cx,row[0]*.01,plan.cz);
        const rotated = source.sub(pivot).applyQuaternion(slab.quaternion).add(slab.position);
        assert.ok(local.applyMatrix4(slab.matrixWorld).distanceTo(rotated)<.001);
        const texel = new T.Vector3().fromBufferAttribute(uv,id);
        assert.ok(texel.distanceTo(new T.Vector3().fromArray(roof.uv,3*id))<.001);
      }
    }
    view.update(5);
    assert.equal(slab.parent,null);
  } finally {
    view.dispose();
    main.dispose();
    scene.atlasSet.dispose();
  }
});

for (const mobile of [false, true]) {
  const mode = mobile ? 'móvil' : 'escritorio';
  test('El surco y el charco comparten cota y cambian de calidad en la misma pasada · ' + mode, () => {
    const scene = weather(mobile);
    const water = lowTide(new Ground([]), mobile, scene.wet);
    const noise = new T.DataTexture();
    const rain = afterRain(empty, mobile, {...scene, rainSurface: {noise, uniforms: water.uniforms}})!;
    const street = finish(scene);
    const plazas = [puebla(mobile), montijo(mobile)];
    try {
      rain.bind(street, true);
      const surfaces = [shaderFor(street)];
      for (const plaza of plazas) {
        const floor = plaza.children.find(n => n instanceof T.Mesh && n.material.userData.vegaPaving);
        assert.ok(floor instanceof T.Mesh);
        const material = floor.material;
        const before = plaza.children.length;
        rain.group(plaza);
        rain.group(plaza);
        assert.equal(plaza.children.length, before);
        assert.equal(floor.material, material);
        const shader = shaderFor(material);
        const src = shader.fragmentShader;
        const lift = src.indexOf('normal=dressedStone(');
        const wetting = src.indexOf('stoneCut=stoneRecess');
        assert.ok(lift > 0 && lift < wetting && wetting < src.indexOf('#include <lights_physical_fragment>'));
        surfaces.push(shader);
      }
      for (const s of surfaces) {
        assert.equal(s.uniforms.basins, water.uniforms.basins);
        assert.equal(s.uniforms.uNoise.value, noise);
        assert.equal(s.uniforms.streetProfile.value, rain.skyline.profile);
        assert.equal(s.uniforms.valleyRelief, scene.atlasSet.reliefSteps);
        assert.equal(s.defines?.VEGA_STEPS, mobile ? 5 : 9);
        assert.equal(s.fragmentShader.split('uniform sampler2D basins;').length, 2);
      }
      scene.atlasSet.reliefSteps.value = reliefBudget('performance', mobile, false);
      assert.ok(surfaces.every(s => s.uniforms.valleyRelief.value === 0));
    } finally {
      plazas.forEach(dispose);
      street.dispose();
      rain.dispose();
      water.dispose();
      noise.dispose();
      scene.atlasSet.dispose();
    }
  });

  test('Un corte oblicuo conserva la orientación del brillo y el relieve del paño · ' + mode, () => {
    const scene = weather(mobile);
    const skyline = {profile: new T.Texture(), origin: new T.Vector2()};
    const hole = [{left: -1, right: 1, bottom: 0, top: 2.55}];
    const intact = facades([front], mobile, scene, skyline);
    const broken = facades([front], mobile, scene, skyline, undefined, (_, x, y, w, h, _roof, split) =>
      retained(hole, x, y, w, h, split));
    try {
      const whole = intact.getObjectByName('Recercados y forja');
      const cut = broken.getObjectByName('Recercados y forja');
      assert.ok(whole instanceof T.InstancedMesh && cut instanceof T.InstancedMesh);
      const a = shaderFor(whole.material), b = shaderFor(cut.material);
      assert.equal(cut.material.defines?.PRESERVE_PANEL, 1);
      assert.equal(a.fragmentShader, b.fragmentShader);
      assert.equal(a.uniforms.glassProfile.value, b.uniforms.glassProfile.value);
      assert.equal(a.uniforms.uReliefSteps, b.uniforms.uReliefSteps);
      assert.equal(a.uniforms.facadeRelief, b.uniforms.facadeRelief);
      assert.match(b.fragmentShader, /viewRay=normalize\(-vViewPosition\)/);
      const source = cut.geometry.getAttribute('intactPanel');
      const m = new T.Matrix4(), axis = new T.Vector3(), right = new T.Vector3(Math.cos(front.yaw), 0, -Math.sin(front.yaw));
      let slices = 0;
      for (let i=0; i<cut.count; i++) {
        if (source.getZ(i)<9 || source.getW(i)<5.9) continue;
        cut.getMatrixAt(i, m);
        axis.setFromMatrixColumn(m, 0).normalize();
        assert.ok(axis.distanceTo(right)<1e-6);
        slices++;
      }
      assert.ok(slices>=3);
    } finally {
      dispose(intact);
      dispose(broken);
      skyline.profile.dispose();
      scene.atlasSet.dispose();
    }
  });
}
