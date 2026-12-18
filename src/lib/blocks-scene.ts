import * as THREE from 'three';
import { BLOCK_SIZE, BLOCK_WATER, getBlock, surface, type BlockWorld, type Builder } from './blocks-engine';

function box(w:number,h:number,d:number,color:string,x=0,y=0,z=0) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z);return mesh;
}
export function createBuilderAvatar(slot:number) {
  const group=new THREE.Group(),shirt=slot?'#d97832':'#248fbd';
  const body=box(.5,.65,.32,shirt,0,1.04);group.add(body);
  group.add(box(.51,.09,.33,'#26384a',0,.72),box(.13,.07,.035,'#d5b16c',0,.72,-.18));
  const head=new THREE.Group();head.position.y=1.6;head.add(box(.42,.42,.42,'#e8bc92'));
  head.add(box(.44,.12,.44,slot?'#714b2d':'#303035',0,.19),box(.43,.25,.09,slot?'#714b2d':'#303035',0,.045,.18));
  // Faces look along local -Z, in the same direction as the camera.
  for(const x of[-.105,.105]){head.add(box(.075,.075,.016,'#f3f8f0',x,.015,-.217));head.add(box(.036,.06,.02,'#283547',x,-.002,-.23));head.add(box(.085,.024,.02,'#553c30',x,.086,-.23));}
  head.add(box(.06,.06,.04,'#d29d78',0,-.055,-.228),box(.095,.022,.018,'#8c5846',0,-.126,-.219));group.add(head);
  const limbs:THREE.Group[]=[];
  for(const side of[-1,1]){
    const arm=new THREE.Group();arm.position.set(side*.34,1.3,0);arm.add(box(.19,.44,.25,shirt,0,-.2),box(.17,.2,.23,'#e8bc92',0,-.5));group.add(arm);limbs.push(arm);
    const leg=new THREE.Group();leg.position.set(side*.145,.72,0);leg.add(box(.22,.56,.28,'#2d465c',0,-.28),box(.24,.17,.35,'#313434',0,-.61,-.025));group.add(leg);limbs.push(leg);
  }
  group.add(box(.34,.4,.17,'#886644',0,1.04,.25));
  let previousSteps=0,stride=0;
  return {group,update(p:Builder,time:number){const walking=Math.abs(p.steps-previousSteps)>.0001;previousSteps=p.steps;stride+=(Number(walking)-stride)*.18;group.position.set(p.x,p.y,p.z);group.rotation.y=p.yaw;head.rotation.x=-p.pitch*.55;head.position.y=1.6+Math.sin(time*2.8+slot)*.01;limbs.forEach((limb,i)=>{limb.rotation.x=Math.sin(p.steps+(i===0||i===3?0:Math.PI))*(i%2?.5:.4)*stride+(i%2?0:Math.sin(time*2+slot)*.018);});}};
}

// The sky follows each camera. Use world directions for a fixed sunset and
// stars, with just the high northern lights moving between the two views.
function blockSky() {
  const gradient = new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, toneMapped:false,
    uniforms:{night:{value:0}, time:{value:0}},
    vertexShader:`
      varying vec3 vDirection;
      void main() {
        vDirection = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vDirection;
      uniform float night;
      uniform float time;
      float star(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx) * vec3(.1031,.1030,.0973));
        p += dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      void main() {
        vec3 dir = normalize(vDirection);
        float skyHeight = pow(max(dir.y,0.),.65);
        vec3 sky = mix(vec3(.61,.77,.82),vec3(.018,.28,.62),smoothstep(.0,.8,skyHeight));
        vec3 lowLight = mix(vec3(.18,.115,.22),vec3(.001,.006,.043),smoothstep(.0,.65,skyHeight));
        vec3 ember = normalize(vec3(.34,.32,-1.));
        float nearSun = max(dot(dir,ember),0.);
        sky += vec3(.55,.22,.07) * pow(nearSun,12.);
        lowLight += vec3(.49,.12,.05) * pow(nearSun,14.)*pow(1.-clamp(dir.y,0.,1.),6.);
        vec3 color = mix(sky,lowLight,night);
        if(night>.001 && dir.y>.0) {
          vec2 uv = dir.xz / (dir.y+1.);
          vec2 cell = uv * 138.;
          float seed = star(floor(cell));
          float pixel = length(fract(cell)-.5);
          float blink = .55+.35*sin(time*(.6+seed)+seed*152.);
          color += vec3(.87,.97,1.)*night*step(.978,seed)*blink*(1.-smoothstep(.01,.17,pixel))*smoothstep(.0,.28,dir.y);
          float curve = .46 + .12*sin(uv.x*6.+time*.27) + .05*sin(uv.x*14.+uv.y*8.-time*.17);
          float ribbon = max(0.,dir.y-curve);
          float light = smoothstep(-.05,.08,dir.y-curve)*exp(-ribbon*8.);
          float strand = .73+.17*sin(uv.x*160.+uv.y*72.+time*.6)+.09*sin(uv.y*209.-time);
          color += night*light*strand*mix(vec3(.015,.39,.29),vec3(.19,.12,.42),smoothstep(.0,.28,ribbon));
        }
        vec2 celestial = vec2(dot(dir,normalize(vec3(1.,.0,.34))),dot(dir,normalize(cross(ember,vec3(1.,.0,.34)))));
        float square = max(abs(celestial.x),abs(celestial.y));
        color += mix(vec3(.37,.26,.18),vec3(.16,.22,.44),night)*pow(nearSun,66.);
        color = mix(color,mix(vec3(1.,.95,.68),vec3(.82,.93,1.),night),(1.-smoothstep(.042,.044,square))*step(.99,nearSun));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(189,32,20),gradient);
  sky.frustumCulled=false;
  sky.renderOrder=-10;
  return sky;
}

export function createBlockAtmosphere(scene:THREE.Scene,world:BlockWorld) {
  const sky=blockSky();
  const haze=new THREE.FogExp2('#c9dfed',.0158);
  scene.fog=haze;scene.add(sky);
  const hemi=new THREE.HemisphereLight('#e4f2ff','#b4a57f',1.72);scene.add(hemi);
  const light=new THREE.DirectionalLight('#ffdf9a',2.4);
  light.position.set(98,92,-36);
  light.target.position.set(BLOCK_SIZE/2,12,BLOCK_SIZE/2);
  light.castShadow=true;
  const cam=light.shadow.camera;
  cam.left=-84;cam.right=84;cam.top=72;cam.bottom=-72;cam.near=8;cam.far=282;
  cam.updateProjectionMatrix();
  light.shadow.mapSize.set(1536,1536);
  light.shadow.bias=-.00015;light.shadow.normalBias=.046;
  light.shadow.autoUpdate=false;
  light.shadow.needsUpdate=true;
  scene.add(light,light.target);
  const waterMaterial=new THREE.MeshPhongMaterial({color:'#4ab9cf',transparent:true,opacity:.76,shininess:80,depthWrite:false});
  const water=new THREE.Mesh(new THREE.PlaneGeometry(230,230,1,1),waterMaterial);water.rotation.x=-Math.PI/2;water.position.set(BLOCK_SIZE/2,BLOCK_WATER+.1,BLOCK_SIZE/2);scene.add(water);
  const ripples=new THREE.Group();for(let n=0;n<22;n++){const line=new THREE.Mesh(new THREE.PlaneGeometry(2+n%4,.055),new THREE.MeshBasicMaterial({color:'#d7f8ef',transparent:true,opacity:.25,depthWrite:false}));line.rotation.x=-Math.PI/2;line.position.set(n*17%160-14,BLOCK_WATER+.13,n*37%160-14);ripples.add(line);}scene.add(ripples);
  const clouds=new THREE.Group();const cloudMaterial=new THREE.MeshLambertMaterial({color:'#fffdf3'});
  for(let n=0;n<20;n++){const cloud=new THREE.Group();for(let part=0;part<4;part++){const m=new THREE.Mesh(new THREE.BoxGeometry(5+part%3*2,1.8+part%2,4),cloudMaterial);m.position.set(part*3,part%2*.7,(part%3)*1.5);cloud.add(m);}cloud.position.set((n*47)%180-25,52+n%4*3,(n*61)%180-25);clouds.add(cloud);}scene.add(clouds);
  // Instanced wildflowers and grass, only on exposed grass blocks.
  const plants:THREE.Vector3[]=[];for(let z=10;z<118;z+=4)for(let x=10;x<118;x+=4){const y=surface(world,x,z);if(getBlock(world,x,y-1,z)===1)plants.push(new THREE.Vector3(x+.3,y,z+.4));}
  const flowers=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.22,.22),new THREE.MeshLambertMaterial({color:'#fff0a2'}),plants.length);
  const stems=new THREE.InstancedMesh(new THREE.BoxGeometry(.07,.42,.07),new THREE.MeshLambertMaterial({color:'#56863c'}),plants.length);const dummy=new THREE.Object3D();
  plants.forEach((p,n)=>{dummy.position.set(p.x,p.y+.24,p.z);dummy.updateMatrix();stems.setMatrixAt(n,dummy.matrix);dummy.position.y=p.y+.5;dummy.updateMatrix();flowers.setMatrixAt(n,dummy.matrix);flowers.setColorAt(n,new THREE.Color(n%3?'#ffdb7d':'#ef9ca2'));});scene.add(stems,flowers);
  const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(.13,.22),new THREE.MeshBasicMaterial({color:'#c4d669',side:THREE.DoubleSide}),24);scene.add(leaves);
  const birds=new THREE.Group();for(let n=0;n<7;n++){const bird=box(.2,.08,.8,'#304b5e');bird.position.set(45+n*3,42+n%3,40+n*2);birds.add(bird);}scene.add(birds);
  let last=0,night=0;
  const horizon=new THREE.Color('#d7ebef'), dusk=new THREE.Color('#494a86');
  const daylight=new THREE.Color('#ffe2ae'), moonlight=new THREE.Color('#a7ccff');
  const ambient=new THREE.Color('#e6f4ff'), twilight=new THREE.Color('#819edd');
  return {
    markTerrainChanged(){light.shadow.needsUpdate=true;},
    follow(camera:THREE.Camera){sky.position.copy(camera.position);},
    dispose(){light.shadow.dispose();stems.dispose();flowers.dispose();leaves.dispose();},
    update(t:number,evening:boolean){
    const dt=Math.max(0,Math.min(.1,t-last));last=t;
    night+=((evening?1:0)-night)*(1-Math.exp(-dt*1.52));
    sky.material.uniforms.night.value=night;
    sky.material.uniforms.time.value=t;
    haze.color.copy(horizon).lerp(dusk,night);haze.density=.013+night*.0055;
    light.color.copy(daylight).lerp(moonlight,night);light.intensity=2.3-night*1.42;
    hemi.color.copy(ambient).lerp(twilight,night);hemi.intensity=1.95-night*1.10;
    waterMaterial.shininess=60+night*46;
    clouds.position.x=Math.sin(t*.016)*6;water.position.y=BLOCK_WATER+.1+Math.sin(t*.6)*.028;ripples.position.x=Math.sin(t*.15)*.35;
    birds.position.set(Math.sin(t*.045)*20,Math.sin(t*.3)*.7,Math.cos(t*.045)*12);birds.rotation.y=t*.018;
    for(let n=0;n<24;n++){dummy.position.set(52+n*3%24+Math.sin(t*.45+n),21+((n*1.7-t*.6)%9+9)%9,60+n*7%32);dummy.rotation.set(t*.3+n,n,0);dummy.updateMatrix();leaves.setMatrixAt(n,dummy.matrix);}leaves.instanceMatrix.needsUpdate=true;
    return night;
  }};
}
