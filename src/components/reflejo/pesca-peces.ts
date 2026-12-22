import * as T from 'three';
import { assembly } from './pistas-formas';

// Coordinates in fractions of a specimen's final length. The hook stays at
// the origin, the spine follows -Y and the dorsal edge faces +X.
type Ring = [along: number, width: number, depth: number, centre?: number];
type Shape = { name: string; rings: Ring[]; back: number; flank: number; belly: number;
  fin: number; eye: [number, number, number, number]; tail: number; fork: number };
const species: Shape[] = [
  { name: 'Carpa', back: 0x56493a, flank: 0xb49052, belly: 0xf8e3b2, fin: 0xc36b38,
    eye: [.118,.037,.058,.022], tail: .137, fork: .084,
    rings: [[0,.018,.024,-.032],[.074,.049,.079,-.014],[.15,.069,.119],[.26,.092,.158,.014],
      [.376,.1,.169,.018],[.5,.088,.148,.019],[.64,.064,.11,.015],[.766,.04,.063],[.84,.027,.046]] },
  { name: 'Barbo', back: 0x37423b, flank: 0x92905b, belly: 0xf4eccf, fin: 0xb05932,
    eye: [.126,.025,.048,.015], tail: .117, fork: .092,
    rings: [[0,.015,.022,-.016],[.055,.035,.045,-.012],[.165,.058,.082],[.28,.071,.103,.005],
      [.42,.067,.1,.008],[.536,.062,.088],[.68,.041,.067],[.772,.033,.046],[.841,.026,.032]] },
  { name: 'Lucio', back: 0x354637, flank: 0x667447, belly: 0xe7dcb0, fin: 0x947342,
    eye: [.138,.037,.044,.017], tail: .105, fork: .054,
    rings: [[0,.027,.018,-.015],[.048,.037,.024,-.013],[.099,.028,.03,-.007],[.159,.053,.063],
      [.251,.059,.079],[.377,.054,.084],[.548,.046,.069],[.69,.035,.06],[.77,.028,.048],[.85,.022,.031]] },
  { name: 'Siluro', back: 0x1e2926, flank: 0x555f4a, belly: 0xdad7b9, fin: 0x4c513f,
    eye: [.078,.029,.085,.009], tail: .066, fork: -.013,
    rings: [[0,.054,.018,-.024],[.043,.089,.047,-.011],[.11,.095,.07],[.202,.09,.092],
      [.32,.074,.09],[.43,.052,.082],[.544,.039,.068,.004],[.695,.024,.053,.008],
      [.822,.015,.044,.007],[.915,.012,.034]] },
  { name: 'Black bass', back: 0x243b2c, flank: 0x7d9953, belly: 0xeee7c2, fin: 0x737443,
    eye: [.11,.048,.06,.023], tail: .127, fork: .038,
    rings: [[0,.035,.039,.008],[.055,.05,.074,.003],[.16,.076,.121],[.27,.086,.142,.004],
      [.38,.081,.139,.009],[.521,.072,.126,.012],[.663,.051,.096,.008],[.754,.031,.064],[.838,.023,.042]] },
];

type Point = [number, number, number];
type Builder = ReturnType<typeof assembly>;

// Folded fins have a thin membrane and individual raised rays. The shallow
// V in the catfish's rounded tail is inverted relative to the cyprinids.
function fan(f: Builder, base: Point, edge: Point[], color: number) {
  const vertices: number[] = [];
  for (let i = 0; i < edge.length; i++) {
    const tip = edge[i];
    if (i) vertices.push(...base, ...edge[i-1], ...tip);
    f.bar(base, tip, .0028, color, 4, .0007);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  f.put(g, 0, 0, 0, new T.Color(color).multiplyScalar(.71).getHex());
}

function details(kind: number, shape: Shape, mobile: boolean) {
  const { fin, rings, tail, fork, eye } = shape;
  const f = assembly(), n = mobile ? 8 : 13;
  const carp = kind === 0, barbel = kind === 1, pike = kind === 2, cat = kind === 3, bass = kind === 4;
  const [offset, height, width, size] = eye;
  const [, lipWidth, lipDepth, lip = 0] = rings[0];
  const [end, , peduncle] = rings[rings.length - 1];
  const fins: Point[] = [[peduncle, -end + .024, 0]];
  for (let j = -6; j <= 6; j++) {
    const t = j / 6, curve = cat ? .039 * t*t : fork * (1 - Math.abs(t)) ** 1.4;
    fins.push([-tail*t, -1 + curve, .005 * Math.cos(j)]);
  }
  fins.push([-peduncle, -end + .024, 0]);
  fan(f, [0, -end + .023, 0], fins, fin);
  // Lucio carries its dorsal and anal fins aft. Black bass has a conspicuous
  // spiny dorsal followed by a much softer scalloped lobe.
  const crest = (forward:number, back:number, base:number, peak:number, spines=false) => {
    const edge: Point[] = [];
    for (let j=0; j<=12; j++) {
      const t = j / 12;
      const h = Math.sin(Math.PI * t ** .62) * (spines && j%2 === 0 ? .61 : 1);
      edge.push([base + (peak-base)*h, -forward - (back-forward)*t, .004*Math.sin(11*t)]);
    }
    fan(f, [base*.78, -(forward+back)*.5, 0], edge, fin);
  };
  if (carp) crest(.292, .692, .105, .229);
  if (barbel) crest(.35, .543, .08, .166);
  if (pike) crest(.643, .82, .038, .121);
  if (cat) crest(.251, .343, .082, .122);
  if (bass) { crest(.24, .497, .131, .211, true); crest(.47, .721, .098, .18); }
  if (cat) {
    fan(f, [-.04,-.597,0], [[-.068,-.376,0],[-.118,-.47,.007],[-.103,-.568,0],
      [-.085,-.686,-.006],[-.07,-.778,.004],[-.046,-.916,0],[-.022,-.895,0]], fin);
  } else {
    const start = pike ? .637 : .541;
    crest(start, start + .177, pike ? -.035 : -.073, pike ? -.114 : -.155);
  }
  f.put(new T.SphereGeometry(1,n,6).scale(lipDepth,.009,lipWidth),lip,-.003,0,0x966948);
  f.put(new T.SphereGeometry(1,n,5).scale(.006,.006,lipWidth*.94),lip,.002,0,0x352223);
  for (const s of [-1,1]) {
    f.put(new T.SphereGeometry(size,n,6), height, -offset, s*width, pike ? 0xf2a333 : 0xf5c873);
    f.put(new T.SphereGeometry(.73*size,n,6), height, -offset, s*(width+.56*size), 0x0d1315);
    f.put(new T.SphereGeometry(.19*size,6,4), height+size*.28, -offset+size*.16, s*(width+1.18*size), 0xffffff);
    const w = rings[3][1];
    fan(f, [-.025,-.219,s*w*.86], [[-.019,-.281,s*w],[-.055,-.353,s*w*1.41],
      [-.081,-.366,s*w*1.52],[-.101,-.33,s*w*1.49],[-.093,-.28,s*w*1.28],[-.061,-.237,s*w*.79]], fin);
    if (bass || pike || cat) {
      f.bar([lip,-.004,s*lipWidth*.95],[lip-.018,-.061,s*rings[1][1]],.004,0x423629,5);
      f.bar([lip-.018,-.061,s*rings[1][1]],[lip-.031,bass?-.154:-.102,s*width],.003,0x534135,5,.001);
    } else {
      f.bar([lip,-.009,s*lipWidth], [lip-.017,-.051,s*.038], .0034, 0xad7e54, 5,.001);
      f.bar([lip-.014,-.027,s*lipWidth],[lip-.041,barbel?-.105:-.077,s*.034],.003,0xc9986e,5,.0009);
    }
    if (cat) {
      for (let j=0; j<3; j++) {
        let last: Point = [lip-j*.008,-.018,s*(j===0?.077:.052-.017*j)];
        for (let k=1; k<=7; k++) {
          const t = k/7;
          const tip: Point = [lip+(j===0?.053:-.107)*Math.sin(2.37*t)-.045*t,
            -.018-(j===0?.326:.163-.037*j)*t, s*(j===0?.077+.13*Math.sin(2*t):.052-.017*j+.04*t)];
          f.bar(last, tip, .0043-.003*t, j ? 0xbeb08b : 0x4a4b39, 5,.0039-.003*t);
          last = tip;
        }
      }
    }
  }
  return f.mesh('Aletas y cabeza');
}

function specimen(kind: number, mobile: boolean) {
  const shape = species[kind], { rings } = shape;
  const mesh = details(kind, shape, mobile), g = mesh.geometry;
  const position = Array.from(g.attributes.position.array), color = Array.from(g.attributes.color.array);
  const indices = Array.from(g.index!.array);
  const tag = new Array<number>(position.length / 3).fill(0);
  const tint = new T.Color(), flank = new T.Color(shape.flank);
  const belly = new T.Color(shape.belly), back = new T.Color(shape.back);
  const n = mobile ? 12 : 20;
  for (let j=0; j<rings.length; j++) {
    const [along, width, depth, centre=0] = rings[j];
    const start = position.length / 3;
    for (let i=0; i<n; i++) {
      const angle = 2*Math.PI*i/n, side = Math.cos(angle);
      position.push(centre + side*depth, -along, width*Math.sin(angle));
      tint.copy(flank).lerp(side<0 ? belly : back, Math.abs(side)**1.37);
      tint.multiplyScalar(1+.058*Math.sin(97*j + 83*i));
      color.push(tint.r,tint.g,tint.b);
      tag.push(1);
      if (j) {
        const a = start + i, b = start + (i+1)%n;
        indices.push(a-n,b-n,a,b-n,b,a);
      }
      if (i>=2 && (j===0 || j===rings.length-1)) {
        if (j===0) indices.push(start,start+i,start+i-1);
        else indices.push(start,start+i-1,start+i);
      }
    }
  }
  g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setAttribute('flank',new T.Float32BufferAttribute(tag,1));
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  mesh.name = 'Captura · ' + shape.name;
  mesh.material.side = T.DoubleSide;
  mesh.material.roughness = .33;
  mesh.material.metalness = .2;
  return mesh;
}

// Each species shares one program. The travelling wave starts behind the
// gills and bends the body, fins and ray tips together around the line.
export function fish(mobile: boolean) {
  const body = new T.Group();
  body.name = 'Captura · flancos irisados';
  const stock: ReturnType<typeof specimen>[] = [];
  const phase = { value: 0 }, code = { value: 0 }, rare = { value: 0 };
  function choose(kind: number, legendary = false) {
    if (!species[kind]) kind = 0;
    if (stock[code.value]) stock[code.value].visible = false;
    code.value = kind;
    rare.value = legendary ? 1 : 0;
    if (!stock[kind]) {
      const mesh = specimen(kind, mobile);
      stock[kind] = mesh;
      body.add(mesh);
      mesh.material.customProgramCacheKey = () => 'ribera-peces-2';
      mesh.material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, { uFishPhase: phase, uFishSpecies: code, uFishRare: rare });
        shader.vertexShader = 'attribute float flank; varying vec3 vFish; uniform float uFishPhase;\n' +
          shader.vertexShader.replace('#include <beginnormal_vertex>', `
          #include <beginnormal_vertex>
          float distanceTail = clamp((-position.y-.16)/.84,0.,1.);
          float beat = uFishPhase - 3.1*distanceTail;
          float tailTurn = -.14*distanceTail*(2.*sin(beat)-3.1*distanceTail*cos(beat))/.84;
          vec2 bend = normalize(vec2(1., tailTurn));
          mat2 ripple = mat2(bend.x,bend.y,-bend.y,bend.x);
          objectNormal.yz = ripple*objectNormal.yz;`).replace('#include <begin_vertex>', `
          #include <begin_vertex>
          vFish = vec3(-position.y,position.x,flank);
          transformed.yz += ripple*vec2(0.,position.z)-vec2(0.,position.z);
          transformed.z += .14*distanceTail*distanceTail*sin(beat);
          transformed.y += .034*distanceTail*distanceTail*distanceTail;`);
        shader.fragmentShader = 'varying vec3 vFish; uniform float uFishSpecies; uniform float uFishRare;\n' +
          shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec2 uvFish = vFish.xy;
          vec2 row = uvFish * (uFishSpecies < .5 ? vec2(30.,27.) : vec2(44.,39.));
          float scales = 1.-smoothstep(.26,.65,length(fwidth(row)));
          scales *= smoothstep(.16,.255,uvFish.x)*(1.-smoothstep(.69,.806,uvFish.x));
          vec2 cell = fract(row+vec2(.5*mod(floor(row.y),2.),0.))-.5;
          float rim = cell.x+.74*cell.y*cell.y;
          float edge = 1.-smoothstep(.018,.126,abs(rim-.242));
          float shine = 1.-smoothstep(.052,.198,abs(rim-.09));
          float gill = 1.-smoothstep(.003,.011,abs(uvFish.x+1.83*uvFish.y*uvFish.y-.176));
          float speckle = sin(uvFish.x*91.+sin(uvFish.y*173.))*cos(uvFish.y*171.-sin(uvFish.x*113.));
          if (vFish.z>.5) {
            if (uFishSpecies>2.5 && uFishSpecies<3.5) {
              diffuseColor.rgb *= 1.+.27*speckle+.18*sin(uvFish.x*36.+sin(uvFish.y*64.));
            } else {
              diffuseColor.rgb *= (1.-gill*.23)+scales*(shine*.28-edge*.34);
            }
            if (uFishSpecies>1.5 && uFishSpecies<2.5) {
              float spots = smoothstep(.35,.8,speckle)*smoothstep(.17,.3,uvFish.x);
              diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.78,.68,.26),.8*spots);
            }
            if (uFishSpecies>3.5) {
              float stripe = 1.-smoothstep(.012,.035,abs(uvFish.y+.006*sin(uvFish.x*42.)));
              diffuseColor.rgb *= 1.-stripe*(.64+.24*speckle);
            }
          }
          if (uFishRare>.5) {
            float glint = .5+.5*cos(uvFish.x*28.-uvFish.y*14.);
            vec3 gold = vec3(1.,.51,.074);
            vec3 amber = vec3(.51,.136,.021);
            if (vFish.z>.5) {
              float frost = smoothstep(.016,.14,uvFish.y);
              vec3 metal = mix(gold*1.25,vec3(.035,.18,.186),frost);
              diffuseColor.rgb = diffuseColor.rgb*.56 + metal*(.41+.38*glint+.35*shine*scales);
            } else if (uvFish.x>.19) {
              diffuseColor.rgb = mix(amber,gold,glint)*.82 + diffuseColor.rgb*.3;
            }
          }`);
      };
    }
    stock[kind].visible = true;
  }
  return { body, choose, flex(angle: number) { phase.value = angle; } };
}
