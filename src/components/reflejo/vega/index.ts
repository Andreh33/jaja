import { railNotice, railPlatform, regional } from './rail-service';
import { floatSignal } from './canchales';
import type { instrument } from '../sound';
import type { GraphicsLevel } from '../graphics';
import type {TrafficSound} from '../road-audio';
type ValleyAudio = TrafficSound & Pick<ReturnType<typeof instrument>, 'emit'>;
import { contours } from './contours';
import { streetVisibility } from './visibility';
import { distantTown } from './distant';
import { townShade } from './town-shade';
import { dwellings } from './dwellings';
import { avenidas } from './avenidas';
import { carmenAmigo, carmenSections } from './carmen-amigo';
import { avenidaColon } from './colon';
import { bazar } from './bazar';
import { bazarFront } from './bazar-entrada';
import { rush, type Horses } from './rush';
import type { Player } from '../network/types';
import { roomFor, portals, containsShop } from './access';
import { retail } from './retail';
import { cauces } from './cauces';
import { barbano, plazaBarbano } from './barbano';
import { isBarbano } from './atlas';
import { masking } from './masking';
import { demolition } from './demolition';
import { ruins, type Dust, type Scar } from './remains';
import { FIRST_HOUSE, HOUSE_LIMIT } from '../network/wire';
import { windowPrints } from './window-prints';
import { showWindows } from './dealership';
import { paving } from './paving';
import { streetLead } from './streaming';
import { linkStreet } from '../vehicles/street-reflection';
import { stops } from './rail-corridor';
import { canopy } from './canopy';
import { fachadaOficina, oficinaDe } from './oficinas-modelos';
import { mercados } from './oficinas';
import { mercadillo } from './mercadillo';
import { furniture } from './furniture';
import type { Part } from '../city';
import { detailFront } from './carrasco';
import { glorietas } from './glorietas';
import { mercadona } from './mercadona';
import { onMarket, market, marketPlot } from './data';
import { almagroId, linderos } from './linderos';
import { mercoguadiana } from './mercoguadiana';
import { gasolinera } from './gasolinera';
import { salud } from './salud';
import { eurospar } from './eurospar';
import { parques } from './parques';
import { centers as parkSites } from './parques-plano';
import { ex209 } from './ex209';
import { colegios } from './colegios';
import { fresno, fresnoFront } from './fresno';
import { crucesPuebla, pueblaFront } from './cruces-puebla';
import { porches, porcheFront } from './porches';
import { romana } from './romana';
import { madrono } from './madrono';
import { interiorCultura } from './cultura';
import { ribera } from './ribera';
import { civicHalls as halls, insideHall, approach, civicLevel, councilSolids, threshold, type Hall } from './council';
import { interiorPuebla } from './consistorio-puebla';
import { interiorMontijo } from './consistorio-montijo';
import { afterRain } from './after-rain';
import * as T from 'three';
import { crown } from '../orchard';
import type { Ground } from '../ground';
import type { Place } from '../city';
import { addresses, cellSize, field, getValley, valleyReady, sector, towns, type Valley } from './data';
import { fabric, finish, frontage, type Textures } from './geometry';
import { foundations } from './solid';
import { facades } from './facades';
import { pass } from './pass';
import { montijo } from './montijo';
import { plazoletas } from './plazoletas';
import { puebla } from './puebla';
import { sanPedro } from './san-pedro';

function release(group: T.Group, common?: T.Texture) {
  group.removeFromParent();
  const materials = new Set<T.Material>(),
    images = new Set<T.Texture>();
  group.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite || o instanceof T.Line || o instanceof T.Points) {
      if (!(o instanceof T.Sprite)) o.geometry.dispose();
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        if (materials.has(mat)) continue;
        materials.add(mat);
        for (const value of Object.values(mat))
          if (value instanceof T.Texture && value !== common) images.add(value);
      }
    }
  });
  for (const texture of images) texture.dispose();
  for (const mat of materials) mat.dispose();
  group.userData.dispose?.();
}
type Patch = { body: T.Mesh; trees?: T.InstancedMesh; foliageInRange?: boolean; detail?: T.Group; shops?: T.Group[]; dist: number; staged?: boolean };

// Tile distances are measured from the centre of an 80 m square. Even the
// shortest range covers the corners, shop entrances and the 6 m update step.
function visualRanges(mobile: boolean, level: GraphicsLevel, cinema = false) {
  if (level === 'performance') return {
    fronts: mobile ? 82 : 94, streets: mobile ? 204 : 235, trees: mobile ? 160 : 190,
    shops: 36, river: 0.5,
  };
  if (level === 'balanced') return {
    fronts: mobile ? 94 : 120, streets: mobile ? 257 : 298, trees: mobile ? 228 : 260,
    shops: 65, river: 0.75,
  };
  return {
    fronts: cinema ? (mobile ? 128 : 184) : (mobile ? 105 : 145),
    streets: mobile ? 311 : 360, trees: Infinity,
    shops: Infinity, river: cinema ? (mobile ? 1.12 : 1.26) : 1,
  };
}

function district(
  scene: T.Scene,
  ground: Ground,
  mobile: boolean,
  textures: Textures,
  data: Valley,
  level: GraphicsLevel,
  cinema: boolean,
  sound: ValleyAudio | undefined,
  renderer: T.WebGLRenderer | undefined,
  light: boolean,
  apple: boolean,
) {
  const masks = masking();
  const fixtures = foundations(data, ground, masks);
  const cars = rush(scene, ground, data, mobile, sound);
  const props = furniture(scene, ground, data, mobile);
  const pavingMaps = paving({parallel:apple?1:mobile?2:4,renderer:mobile?renderer:undefined,compact:apple});
  pavingMaps.graphics(cinema);
  const clock = { value: 0 };
  textures = { ...textures, paving: pavingMaps, clock };
  const shade = !light && !apple && !mobile ? townShade(data,masks) : undefined;
  const main = finish(textures, shade);
  const rain = afterRain(data, mobile, textures, props, masks);
  if (rain && textures.probe) linkStreet(textures.probe,rain.skyline);
  rain?.bind(main, true);
  const root = new T.Group();
  root.name = 'Vegas Bajas';
  const banks = ribera(scene, mobile, textures.canopy);
  const water = cauces(root, () => 0, mobile, textures.wet, textures.canopy, masks, floatSignal(scene), textures.sunset);
  const stores = portals(data);
  let horizon: ReturnType<typeof distantTown> | undefined;
  const houses = demolition(
    data,
    fixtures,
    masks,
    ruins(root, main, data, textures, mobile, rain?.skyline, release),
    (id, scar) => {
      rain?.skyline.damage(id, scar);
      horizon?.damage(id, scar, houses.index.tiles[id]);
      if (shade) shade.damage(scar?.plan.row ?? houses.index.rows[id], !!scar);
    },
  );
  const homes = dwellings(root, ground, data, main, mobile, fixtures, houses.index, masks);
  const trains = regional(root, ground, main, mobile, textures.sunset, release, sound, textures.wet);
  const relief = contours(scene, mobile);
  if (ground.extension) ground.extension.relativeRise = relief.relativeRise;
  const port = pass(main);
  root.add(port.ground);
  scene.add(root);
  const streets: T.Group[] = [];
  const fitted = new Set([almagroId, 6619, 18548, 18547, 18543, 4061, 4062, 17684, 17685, 17321, 17322]);
  const avenue = [
    { z: 416, build: mercoguadiana }, { z: 327, build: gasolinera },
    { z: 276, build: eurospar }, { z: 151, build: salud },
  ];
  // Distances only order loading. Visibility and detail still come from the
  // original groups. A visit to one park needn't build the other town's park.
  const streetBuilders: { sites:number[][]; build:()=>T.Group[] }[] = [
    { sites:[[3449,-761],[3308,-771],[2976,689]], build:()=>plazoletas(mobile, textures.canopy) },
    { sites:[[3167,-130],[2506,1222]], build:()=>avenidas(data, mobile, textures.canopy) },
    { sites:[[3173,-110]], build:()=>avenidaColon(mobile, textures.canopy, masks) },
    { sites:[[3292,-399]], build:()=>bazar(data,mobile,textures.canopy) },
    { sites:[], build:()=>linderos(data, mobile, textures.canopy, masks) },
    ...parkSites.map(([x,z],i)=>({sites:[[x,z]], build:()=>parques(data, mobile, textures.canopy,i,masks)})),
    { sites:[[3114,598]], build:()=>[madrono(mobile, textures.canopy)] },
    { sites:[[3247,803]], build:()=>fresno(data,mobile,textures.canopy) },
    { sites:[[2953,471],[2099,1251]], build:()=>crucesPuebla(data,mobile,textures.canopy) },
    { sites:[[2677,-648]], build:()=>porches(data,mobile,textures.canopy) },
    { sites:[[2910,1251]], build:()=>romana(mobile, textures.canopy) },
    { sites:[[3010,1264]], build:()=>colegios(data, mobile, textures.canopy) },
    { sites:[[3124,115]], build:()=>ex209(mobile, textures.canopy) },
    ...avenue.map(({z,build})=>({sites:[[3080,z]], build:()=>build(data,mobile,textures.canopy,masks)})),
    ...carmenSections.map(x=>({sites:[[x,1260]], build:()=>carmenAmigo(data,x,mobile,textures.canopy)})),
  ];
  let ringsLoaded = false;
  // Count completed geometry, not frames or requests. A low-memory device
  // may need separate frames for a street, its frontages and a landmark.
  let builtUnits = 0;
  function install(groups: T.Group[]) {
    builtUnits++;
    for (const g of groups) {
      rain?.group(g);
      streets.push(g);
      root.add(g);
    }
  }
  const list = addresses(data);
  const stations = list.filter((p) => p.id.startsWith('vega-tren-'));
  let trainEpoch: number | undefined;
  const named = list.filter((p) => !p.id.startsWith('vega-calle-') && !p.id.startsWith('vega-parque-'));
  const chambers = new Map<Hall, { group: T.Group; clear: () => void }>();
  function focus(x: number, z: number, y = 0) {
    fixtures.focus(x, z);
    props.focus(x, z);
    homes.update(x, z);
    // The base atlas already covers these surfaces in recovery mode.
    if (!light && x > 210) pavingMaps.load();
    const h = insideHall(x, z, y);
    if (!h || chambers.has(h)) return;
    const group = h === halls[0] ? interiorMontijo(mobile) : h === halls[1] ? interiorPuebla(mobile) : interiorCultura(mobile, h === halls[3]);
    group.position.set(h.center.x, civicLevel, h.center.z);
    group.rotation.y = h.yaw;
    group.visible = false;
    scene.add(group);
    chambers.set(h, { group, clear: ground.fixtures(councilSolids(h, group.userData.solids)) });
  }
  function access(body: { x: number; y: number; z: number }, yaw: number) {
    const room = insideHall(body.x, body.z, body.y);
    const hall = room ?? approach(body, yaw);
    const place = hall && list.find((p) => p.name === hall.name && Math.hypot(p.x - hall.x, p.z - hall.z) < 60);
    if (!hall || !place) return;
    return { place, inside: !!room, destination: threshold(hall, place, !room) };
  }
  const church = list.find((p) => p.name === 'San Pedro Apóstol')!;
  const places = [() => montijo(mobile, textures.canopy, masks, textures.wet), puebla, sanPedro, mercadona, barbano].map((fn, i) => {
    const [x, z] = i === 4 ? plazaBarbano.at : i === 3 ? marketPlot.at : data.plazas[i].at;
    return {
      x,
      z,
      create: () => {
        const group = fn(mobile, textures.canopy, textures);
        if (mercados[i]) group.add(mercadillo(mercados[i], mobile, x, z));
        group.position.set(x, 0, z);
        rain?.group(group);
        root.add(group);
        return group;
      },
      group: undefined as T.Group | undefined,
    };
  });
  const grove = new T.MeshStandardMaterial({
    map: textures.canopy,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.72,
    alphaTest: 0.32,
  });
  rain?.grove(grove);
  let crowns: ReturnType<typeof canopy> | undefined;
  function windEnabled() {
    return cinema || (!light && !apple && level !== 'performance' && (!mobile || level === 'ultra'));
  }
  function applyGrove(trees: T.InstancedMesh) {
    const wind=windEnabled();
    if (wind && !crowns) {
      crowns = canopy(grove, clock, textures.wet, textures.sunset);
      rain?.grove(crowns.material);
    }
    trees.material = wind && crowns ? crowns.material : grove;
    trees.customDepthMaterial = wind ? crowns?.depth : undefined;
  }
  const leaves = crown(
    { x: 1, y: 0, z: 0, w: 1, d: 1, h: 1, foliage: 'orange', surface: 'plant', color: '#838543' },
    mobile,
  );
  const matrix = new T.Matrix4(),
    scale = new T.Vector3();
  const visible = new Map<number, Patch>();
  if (!light) horizon = distantTown(root, data, mobile, visible, places);
  const cull = streetVisibility(data, visible, masks, relief.relativeRise, relief.range, horizon?.profiles);
  let lens:T.PerspectiveCamera|undefined;
  function occlusion(camera:T.PerspectiveCamera) {
    lens=camera;
    cull(camera);
  }
  let shadeBudget = level !== 'performance';
  let streetRevision = 0;
  scene.userData.vegaHorizon = 0;
  function remove(patch: Patch) {
    patch.body.removeFromParent();
    patch.body.geometry.dispose();
    if (patch.trees) {
      patch.trees.removeFromParent();
      patch.trees.dispose();
    }
    if (patch.detail) release(patch.detail);
  }
  let lastX = Infinity,
    lastZ = Infinity,
    streetsReady = false,
    settled = false;
  // Keep the original tile lifetime for terrain, destruction and restoration.
  // Retain already built detail within its original eviction margin when a
  // player switches quality, so returning to Ultra can reuse the same meshes.
  const ultra = visualRanges(mobile, 'ultra');
  const far = ultra.streets;
  let ranges = visualRanges(mobile, level, cinema);
  function applyDetail(patch: Patch, x: number, z: number) {
    if (patch.trees) patch.foliageInRange = patch.trees.visible = patch.dist <= ranges.trees;
    if (!patch.detail) return;
    // A prepared facade stays hidden until its normal visibility threshold.
    if (patch.staged && patch.dist < ranges.fronts) patch.staged = false;
    patch.detail.visible = !patch.staged && (ranges.fronts >= ultra.fronts || patch.dist < ranges.fronts);
    if (patch.shops) for (const shop of patch.shops) {
      shop.visible = Math.hypot(shop.position.x - x, shop.position.z - z) < ranges.shops;
    }
  }
  function buildDetail(id:number, patch:Patch, x:number, z:number, staged=false) {
    patch.staged=staged;
    const offices: T.Group[] = [];
    const fronts = frontage(data.tiles[id][0], data).filter(f => {
      if (detailFront(f.shellId,f.edgeId) ||
          fitted.has(f.shellId ?? -1) || bazarFront(f.shellId,f.edgeId) ||
          fresnoFront(f.shellId,f.edgeId) || pueblaFront(f.shellId,f.edgeId) ||
          porcheFront(f.shellId,f.edgeId)) return false;
      const unit = oficinaDe(f.shellId);
      if (!unit || f.edgeId !== unit.face) return true;
      const shell = fachadaOficina(f, unit, mobile);
      shell.traverse(m => { if (m instanceof T.Mesh) masks.object(m, f.shellId); });
      offices.push(shell);
      return false;
    });
    patch.detail = fronts.length
      ? facades(fronts, mobile, textures, rain?.skyline, masks)
      : new T.Group();
    for (const office of offices) patch.detail.add(office);
    if (fronts.some((f) => f.project === 'autos-rs-montijo'))
      patch.detail.add(showWindows(fronts, mobile, masks));
    if (fronts.some((f) => f.project)) {
      const panels = windowPrints(fronts, mobile, textures.sunset, masks);
      if (panels) patch.detail.add(panels);
      for (const f of fronts) {
        const room = roomFor(f);
        if (!room) continue;
        const shop = retail(f, ...room, mobile);
        shop.traverse((m) => {
          if (m instanceof T.Mesh) masks.object(m, f.shellId);
        });
        patch.detail.add(shop);
        (patch.shops ??= []).push(shop);
      }
    }
    root.add(patch.detail);
    builtUnits++;
    applyDetail(patch, x, z);
  }
  let lastBuildX = Infinity, lastBuildZ = Infinity;
  const forecast = streetLead(mobile,stops);
  const reserved = light ? 0 : mobile || apple ? 1 : 2;
  let upcoming:{id:number;x:number;z:number;score:number}|undefined;
  function preload(x:number,z:number){
    if(!upcoming)return false;
    const next=upcoming;
    upcoming=undefined;
    const patch=visible.get(next.id);
    if(!patch||patch.detail||!forecast.approaching(next.x-x,next.z-z,ranges.fronts))return false;
    buildDetail(next.id,patch,x,z,true);
    return true;
  }
  let firstStreet=false;
  function update(
    x: number,
    z: number,
    elapsed: number,
    y = 0,
    epoch = Date.now(),
    peers: readonly Player[] = [],
    onboard = false,
    combat = false,
    watch?: Horses,
  ) {
    const frameStart=performance.now();
    focus(x, z, y);
    pavingMaps.stepFilter();
    props.update(x, z, elapsed, textures.sunset.value);
    clock.value = elapsed;
    houses.update(elapsed);
    trainEpoch = y >= -0.6 && y < 6 ? epoch : undefined;
    trains.update(x, z, epoch, onboard);
    relief.update(x, z, elapsed, y);
    port.update(x, z);
    water.update(x, z, elapsed, y);
    banks.update(x, z, elapsed, textures.sunset.value, ranges.river);
    cars.update(x, z, epoch, textures.sunset.value, peers, y, watch);
    const inside = insideHall(x, z, y);
    for (const [h, item] of chambers) item.group.visible = inside === h;
    root.visible = (x > 0 || x < -460 || Math.abs(z) > 800) && !inside;
    if (inside) { streetsReady = true; scene.userData.vegaHorizon = 0; return; }
    rain?.update(x, z);
    if (shade && (settled || shade.origin.z)) shade.update(x, z, shadeBudget);
    const start = performance.now(), budget = mobile ? 2.3 : 3.1;
    const current = sector(field(x), field(z));
    const arriving = !!data.tiles[current] && !visible.has(current);
    let built = false, deferred = false;
    let closest = Infinity, place:typeof places[number] | undefined;
    for (const entry of places) {
      const distance = Math.hypot(entry.x - x, entry.z - z);
      const show = distance < (entry.x === plazaBarbano.at[0] ? 623 : far);
      if (show && !entry.group && distance < closest) {
        closest = distance;
        place = entry;
      }
      if (entry.group) {
        entry.group.visible = show;
        if (show) entry.group.userData.tick?.(elapsed, textures.sunset.value);
      }
    }
    // A failed search for nearby landmarks stays valid until the player moves.
    // Always check the nearest unbuilt place, including after a map jump.
    if (!arriving && (place || !streetsReady || Math.abs(x-lastBuildX)+Math.abs(z-lastBuildZ)>3)) {
      lastBuildX=x; lastBuildZ=z;
      let next = -1;
      if (x > 1630 && x < 4100 && Math.abs(z) < 1900) {
        for (let i=0; i<streetBuilders.length; i++) {
          const sites = streetBuilders[i].sites;
          let distance = sites.length ? Infinity : far;
          for (const [a,b] of sites) distance = Math.min(distance, Math.hypot(x-a,z-b));
          if (distance < closest && distance < far + 190) { next = i; closest = distance; }
        }
      }
      // Ground, nearby doors and the arrival landmark take precedence
      // over parks and intersections several streets away.
      if (!firstStreet && closest > 100 && (next >= 0 || place || (!ringsLoaded && x > 1170))) {
        deferred = true;
      } else if (next >= 0) {
        install(streetBuilders.splice(next,1)[0].build());
        built = true;
      } else if (place) {
        place.group = place.create();
        builtUnits++;
        place.group.userData.tick?.(elapsed, textures.sunset.value);
        built = true;
      } else if (!ringsLoaded && x > 1170) {
        install(glorietas(mobile, textures.canopy, masks));
        ringsLoaded = built = true;
      }
    }
    streetsReady = !arriving && !built && !deferred;
    for (const g of streets) {
      if (g.userData.familias) g.userData.familias.visible = !combat;
      const shell = g.userData.shellId;
      const dx=g.position.x-x, dz=g.position.z-z;
      const silhouette = g.userData.silhouette;
      // A sector is culled from its centre, at most half a diagonal from
      // this fitted building. Keep the simplified roof through that margin.
      const limit=silhouette ? far+cellSize*Math.SQRT1_2 : Math.min(g.userData.carmenRange ?? far, ranges.streets);
      g.visible = dx*dx+dz*dz < limit*limit &&
        (shell === undefined || !masks.has(shell));
      if (g.visible && silhouette) silhouette(dx*dx+dz*dz < ranges.fronts*ranges.fronts);
      if (g.visible) g.userData.tick?.(elapsed, textures.sunset.value);
    }
    const moved = Math.hypot(x - lastX, z - lastZ);
    const lead = forecast.sample(x,z,elapsed,onboard,lens);
    const landmarkReady = !place || !!place.group || closest>100;
    if (settled && moved < 6) {
      // The final arrival landmark may finish after the tile queue. Allow
      // deferred parks to resume even when the player is still stationary.
      if (!arriving && landmarkReady) firstStreet=true;
      scene.userData.vegaHorizon = horizon?.update(x, z, level, streetRevision, start + budget) ?? 0;
      // A missed speculative slot can use the next quiet frame instead
      // of waiting another six metres. Never delay readiness for it.
      if (upcoming && !built && performance.now()-frameStart < budget) preload(x,z);
      return;
    }
    const near = ranges.fronts;
    const essential = Math.min(near,90);
    firstStreet=false;
    upcoming=undefined;
    let staged=0;
    lastX = x;
    lastZ = z;
    settled = true;
    const queue: { id: number; dist: number; band: number; score: number }[] = [];
    for (const p of visible.values()) p.dist = Infinity;
    if (x > 35 || x < -460 || Math.abs(z) > 800) {
      for (let i = field(x - far); i <= field(x + far); i++)
        for (let j = field(z - far); j <= field(z + far); j++) {
          const id = sector(i, j);
          if (!data.tiles[id]) continue;
          const dx=(i+0.5)*cellSize-x, dz=(j+0.5)*cellSize-z;
          const dist = Math.sqrt(dx*dx+dz*dz);
          if (dist > far) continue;
          const p = visible.get(id);
          if (p) p.dist = dist;
          if (p?.detail) continue;
          const ahead = reserved && dist>=near && forecast.approaching(dx,dz,near);
          if (!p || dist < near) {
            const band = id===current || (x<=400 && dist<=89) ? 0 :
              dist<essential ? 1 : dist<near ? 2 : ahead ? 3 : 4;
            queue.push({id,dist,band,score:forecast.priority(dx,dz,dist)});
          }
          if (ahead) {
            const score=(dx-lead.x)**2+(dz-lead.z)**2;
            if (!upcoming || score<upcoming.score) upcoming={id,x:x+dx,z:z+dz,score};
          }
        }
    }
    for (const [id, p] of visible) {
      if (p.dist === Infinity) {
        houses.unload(id);
        remove(p);
        visible.delete(id);
        streetRevision++;
      } else {
        p.body.castShadow = p.dist < 120;
        if (p.trees) p.trees.castShadow = p.dist < 110;
        if (p.detail && p.dist > Math.max(ultra.fronts+24, ranges.fronts+forecast.max+8)) {
          release(p.detail);
          p.detail = undefined;
          p.shops = undefined;
        }
        applyDetail(p, x, z);
        if (p.detail && p.staged) staged++;
      }
    }
    if (staged>=reserved) upcoming=undefined;
    queue.sort((a,b)=>a.band-b.band || a.score-b.score);
    if (upcoming && !built && queue.length && queue[0].band===4 && performance.now()-frameStart < budget)
      built=preload(x,z);
    for (const { id, dist } of queue) {
      // The short bridge from the main district must be continuous from the
      // first frame. Elsewhere always mount the tile underfoot, then budget
      // facades separately so a teleport cannot request several whole blocks.
      const immediate = x <= 400 && dist <= 89;
      if (!immediate && built && performance.now() - start > budget) {
        settled = false;
        break;
      }
      const block = data.tiles[id];
      let patch = visible.get(id);
      if (!patch) {
        const { body, trees } = fabric(block, main, data.places, masks);
        patch = { body, dist };
        body.castShadow = dist < 120;
        root.add(body);
        if (trees.length) {
          const mesh = new T.InstancedMesh(leaves, grove, trees.length);
          if (windEnabled()) applyGrove(mesh);
          for (let j = 0; j < trees.length; j++) {
            const [tx, tz, w, y = 3.54, h = w * 0.92, d = w, angle = 0] = trees[j];
            mesh.setMatrixAt(
              j,
              matrix
                .makeRotationY(angle)
                .scale(scale.set(w, h, d))
                .setPosition(tx, y, tz),
            );
          }
          mesh.castShadow = dist < 110;
          patch.foliageInRange = mesh.visible = dist <= ranges.trees;
          mesh.receiveShadow = true;
          root.add(mesh);
          patch.trees = mesh;
        }
        visible.set(id, patch);
        builtUnits++;
        streetRevision++;
        houses.mount(id);
        built = true;
        if (!immediate && dist < near && performance.now() - start > budget) {
          settled = false;
          break;
        }
      }
      if (dist < near && !patch.detail) {
        buildDetail(id,patch,x,z);
        built = true;
      }
    }
    // On slow devices the outer edge of the district can take far longer
    // than the playable area. Verify the current tile, the adjoining
    // facades and the nearest landmark independently from the outer ring.
    firstStreet = (!data.tiles[current] || visible.has(current)) &&
      landmarkReady &&
      !queue.some(q=>q.dist<essential && !visible.get(q.id)?.detail);
    if (settled || scene.userData.vegaHorizon)
      scene.userData.vegaHorizon = horizon?.update(x, z, level, streetRevision, start + budget) ?? 0;
  }
  const doors = data.places.flatMap((loc, i) => {
    const branch = loc[6],
      p = list[i + 2];
    return branch && p.project
      ? [
          {
            ...branch,
            place: { ...p, project: p.project },
            sin: Math.sin(p.yaw),
            cos: Math.cos(p.yaw),
            reach: Math.hypot(branch.x - p.x, branch.z - p.z) + 1.5,
          },
        ]
      : [];
  });
  function facing({ x, y, z }: { x: number; y: number; z: number }, yaw: number) {
    if (x < 350 || y > 4 || y < -0.5) return;
    const interior = stores.find((p) => containsShop(p, x, z));
    if (interior && !masks.has(interior.id))
      return doors.find((p) => p.place.project === interior.project && Math.hypot(p.x - x, p.z - z) < 18)
        ?.place;
    let best = Infinity,
      store: (typeof doors)[number]['place'] | undefined;
    for (const door of doors) {
      const a = door.place.yaw - yaw;
      if (Math.cos(a) < 0.46) continue;
      const dx = x - door.x,
        dz = z - door.z;
      const depth = dx * door.sin + dz * door.cos;
      const side = dx * door.cos - dz * door.sin;
      if (depth < 0 || depth > door.reach || Math.abs(side) > door.span * 0.5 + 1.6) continue;
      if (Math.abs(side + depth * Math.tan(a)) > door.span * 0.5 + 0.75) continue;
      const score = Math.abs(side) + depth * 0.44;
      if (score < best) {
        best = score;
        store = door.place;
      }
    }
    return store;
  }
  function street(x: number, z: number): Place {
    if (onMarket(x, z)) return market;
    if (trainEpoch !== undefined) {
      const stop = railPlatform(x, z);
      if (stop) {
        const place = stations.find((p) => p.id === 'vega-tren-' + stop.id);
        if (place) return { ...place, railTime: railNotice(stop.id, trainEpoch) };
      }
    }
    let closest = 9.5,
      point: Place | undefined;
    for (const place of named) {
      const d = Math.hypot(x - place.x, z - place.z);
      if (d < closest) {
        closest = d;
        point = place;
      }
    }
    if (point) return point;
    for (const [i, p] of data.plazas.entries())
      if (Math.hypot(x - p.at[0], z - p.at[1]) < 35) return i < 2 ? list[i] : church;
    let best = Infinity,
      name = 'Vega del Guadiana',
      zone = 'Vegas Bajas';
    for (let i = field(x) - 1; i <= field(x) + 1; i++)
      for (let j = field(z) - 1; j <= field(z) + 1; j++) {
        const lanes = data.tiles[sector(i, j)]?.[1];
        if (!lanes) continue;
        for (const [ax, az, bx, bz, , , n, t] of lanes) {
          const dx = bx - ax,
            dz = bz - az;
          const f = T.MathUtils.clamp(
            ((100 * x - ax) * dx + (100 * z - az) * dz) / (dx * dx + dz * dz),
            0,
            1,
          );
          const d = Math.hypot((ax + dx * f) * 0.01 - x, (az + dz * f) * 0.01 - z) + (n < 0 ? 5 : 0);
          if (d < best) {
            best = d;
            name = n < 0 ? (t === 2 ? 'Puente de Levante' : 'Vegas Bajas') : data.names[n];
            zone = towns[t];
          }
        }
      }
    if (isBarbano(x, z)) {
      zone = 'Barbaño';
      name = name.replace(/ \(Barbaño\)$/, '');
    }
    return { x, z, yaw: 0, id: 'vega-aqui', zone, name, hint: 'Montijo, Puebla de la Calzada y Barbaño' };
  }
  return {
    props,
    occlusion,
    roadside: fixtures.roadside,
    houses,
    cars,
    headlights: rain?.lights,
    clubOpen:()=>!masks.has(7150),
    access,
    focus,
    builtUnits: () => builtUnits,
    prepared: (x: number, z: number, y: number, essential=false) => !!insideHall(x,z,y) ||
      (Math.hypot(x-lastX,z-lastZ)<6 && (essential ? firstStreet || (settled && streetsReady) :
        settled && streetsReady && (x<350 || cars.ready()) && pavingMaps.ready())),
    street,
    facing,
    update,
    graphics(next: GraphicsLevel, high: boolean) {
      const previousWind=windEnabled();
      level=next;
      ranges = visualRanges(mobile, level, high);
      shadeBudget = level !== 'performance';
      if (cinema !== high) {
        cinema = high;
        pavingMaps.graphics(high);
      }
      if(previousWind!==windEnabled())
        for (const patch of visible.values()) if (patch.trees) applyGrove(patch.trees);
      settled = false;
    },
    dispose() {
      for (const { group, clear } of chambers.values()) {
        clear();
        release(group);
      }
      chambers.clear();
      horizon?.dispose();
      shade?.dispose();
      delete scene.userData.vegaHorizon;
      homes.dispose();
      houses.dispose();
      trains.dispose();
      banks.dispose();
      water.dispose();
      cars.dispose();
      masks.clear();
      props.dispose();
      pavingMaps.dispose();
      fixtures.dispose();
      for (const p of visible.values()) remove(p);
      for (const e of places) if (e.group) release(e.group, textures.canopy);
      for (const g of streets) release(g, textures.canopy);
      relief.dispose();
      port.dispose();
      leaves.dispose();
      grove.dispose();
      crowns?.material.dispose();
      crowns?.depth.dispose();
      rain?.dispose();
      main.dispose();
      root.removeFromParent();
    },
  };
}
export function extension(
  scene: T.Scene,
  ground: Ground,
  mobile: boolean,
  textures: Textures,
  sound?: ValleyAudio,
  renderer?: T.WebGLRenderer,
  light = false,
  apple = false,
) {
  let local: ReturnType<typeof district> | undefined,
    disposed = false,
    loading = false,
    next = 0;
  let damage = new Set<number>();
  let level: GraphicsLevel = 'ultra';
  let cinema = false;
  let effects: Dust | undefined;
  let horses: Horses | undefined;
  const load = (data: Valley) => {
    if (disposed || local) return;
    local = district(scene, ground, mobile, textures, data, level, cinema, sound, renderer, light, apple);
    local.cars.bind(() => damage);
    local.props.sync(damage);
    local.roadside.sync(damage);
    local.houses.sync(damage, true);
    if (effects) local.houses.listen(effects);
  };
  function request() {
    if (loading || disposed || local || performance.now() < next) return;
    loading = true;
    void getValley()
      .then((data) => {
        load(data);
      })
      .catch(() => {
        next = performance.now() + 3500;
      })
      .finally(() => {
        loading = false;
      });
  }
  request();
  return {
    occlusion(camera: T.PerspectiveCamera) { local?.occlusion(camera); },
    graphics(next: GraphicsLevel, high = false) {
      const enabled = next === 'ultra' && high;
      if (disposed || (next === level && cinema === enabled)) return;
      level = next;
      cinema = enabled;
      local?.graphics(level, cinema);
    },
    ambient: () => local?.cars.targets() ?? [],
    watchHorses(watch: Horses) { horses = watch; },
    withdrawAmbient: (id:number) => local?.cars.withdraw(id),
    sites: (x:number,z:number,radius:number) => local?.houses.sites(x,z,radius) ?? [],
    workPending: (scar:Scar) => local?.houses.current(scar) ?? false,
    reconstruct(scar:Scar) {
      if(!local?.houses.rebuild(scar))return false;
      for(const key of scar.hits)damage.delete(key);
      return true;
    },
    motorDamage: () => damage,
    clubOpen:()=>local?.clubOpen()??false,
    headlights(
      cars: Iterable<{ car: import('../network/types').VehiclePose; half: number }>,
      x: number,
      z: number,
    ) {
      local?.headlights?.(cars, x, z);
    },
    listen(fn: Dust) {
      effects = fn;
      local?.houses.listen(fn);
    },
    impact(point: T.Vector3, radius: number, energy: number, collision = false) {
      const ids = local?.houses.damage(point, radius, energy, collision) ?? [];
      for (const id of ids) damage.add(id);
      return ids;
    },
    strike(part: Part, point: T.Vector3, radius: number, energy: number) {
      const ids = local?.houses.strike(part, point, radius, energy) ?? [];
      for (const id of ids) damage.add(id);
      return ids;
    },
    mend(from: T.Vector3, dir: T.Vector3, limit?: number, radius?: number) {
      const ids = local?.houses.restore(from, dir, limit, radius) ?? [];
      for (const id of ids) damage.delete(id);
      return ids;
    },
    crash(part: Part, point: T.Vector3, radius: number, energy: number) {
      const ids =
        part.breakaway
          ? (local?.roadside.crash(part) ?? [])
          : part.group === 'vega-casa'
          ? (local?.houses.damage(point, radius, energy, true) ?? [])
          : (local?.props.crash(part, point, radius, energy) ?? []);
      for (const id of ids) damage.add(id);
      return ids;
    },
    get damage() {
      return damage;
    },
    sync(ids: Iterable<number>, quiet = true) {
      damage = new Set(
        Array.from(ids).filter(
          (id) => (id >= 25000 && id < 32768) || (id >= FIRST_HOUSE && id < HOUSE_LIMIT),
        ),
      );
      local?.props.sync(damage);
      local?.roadside.sync(damage);
      local?.houses.sync(damage, quiet);
    },
    facing(at: { x: number; y: number; z: number }, yaw: number) {
      return local?.facing(at, yaw);
    },
    access(body: { x: number; y: number; z: number }, yaw: number) {
      return local?.access(body, yaw);
    },
    focus(x: number, z: number, y = 0) {
      const data = valleyReady();
      if (data) load(data);
      local?.focus(x, z, y);
    },
    builtUnits: () => local?.builtUnits() ?? 0,
    prepared: (x: number, z: number, y: number, essential=false) =>
      local?.prepared(x,z,y,essential) ?? (essential && x<210 && x>=-460 && Math.abs(z)<800),
    street(x: number, z: number) {
      return x > 222 || x < -460 || Math.abs(z) > 800 ? local?.street(x, z) : undefined;
    },
    update(x: number, z: number, time: number, y = 0, epoch = Date.now(), peers: readonly Player[] = [], onboard = false, combat = false) {
      if (!local) {
        if (x > 130) request();
        return;
      }
      local.update(x, z, time, y, epoch, peers, onboard, combat, horses);
    },
    dispose() {
      disposed = true;
      local?.dispose();
    },
  };
}
