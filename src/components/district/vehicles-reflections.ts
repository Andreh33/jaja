import { type MeshPhysicalMaterial, NoColorSpace, RepeatWrapping } from 'three';
import type { Workshop } from './studio';

// A row of upper floors across the road. It is seen exclusively in the
// reflections. A single shared parallax-corrected material avoids an extra
// six render passes per moving car and still supports the day/night dial.
function oppositePavement(s: Workshop) {
  return s.texture('veh/frontage', 1024, 384, (ctx) => {
    const glow = ctx.createLinearGradient(0, 0, 0, 384);
    glow.addColorStop(0, '#578cd3');
    glow.addColorStop(0.63, '#bddfff');
    glow.addColorStop(0.83, '#e1eef5');
    glow.addColorStop(1, '#66768c');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 384);
    const block = (x: number, y: number, w: number, h: number, tone: string) => {
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, w, h);
    };
    const colours = ['#605e60', '#3c4248', '#534648', '#616676', '#3c4140', '#777672'];
    const tops = [171, 138, 182, 154, 119, 164, 132, 169];
    for (let i = 0; i < 8; i++) {
      const x = i * 128,
        y = tops[i];
      block(x, y, 128, 368 - y, colours[i % 6]);
      block(x - 1, y, 130, 6, '#a5a4a8');
      block(x + 4, y + 6, 121, 4, '#282e33');
      block(x + 6, 317, 116, 48, '#182431');
      block(x + 8, 302, 112, 11, i % 2 ? '#bb9c71' : '#92abbb');
      for (let j = 0; j < 4; j++) block(x + 7 + j * 36, 318, 31, 42, j % 2 ? '#424951' : '#222c35');
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 2; k++) {
          const wx = x + j * 39 + 12,
            wy = y + 28 + k * 54;
          block(wx - 2, wy - 3, 27, 42, '#797879');
          block(wx, wy, 23, 36, (i * 2 + j * 3 + k) % 7 === 0 ? '#ffbf6a' : '#202832');
          block(wx + 10, wy, 2, 36, '#43474c');
          block(wx - 4, wy + 33, 31, 4, '#393c41');
        }
      block(x, 367, 128, 17, '#41474c');
    }
    for (const x of [132, 316, 645, 812]) {
      block(x, 214, 3, 155, '#151c22');
      block(x - 7, 211, 17, 7, '#ede7d3');
      for (let i = 0; i < 49; i++) {
        const a = i * 2.39,
          r = 3.56 * Math.sqrt(i);
        ctx.beginPath();
        ctx.ellipse(x + 37 + r * Math.cos(a), 287 + 1.36 * r * Math.sin(a), 11, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? '#34483f' : '#2f4240';
        ctx.fill();
      }
      block(x + 35, 304, 5, 64, '#3a3430');
    }
  });
}

// Two independent channels for the pigment and the facets buried under
// the clear coat. The hardware mip chain averages them to their base
// albedo at a distance, avoiding noisy pixels as the platform rotates.
function metallicGrain(s: Workshop) {
  const map = s.texture('veh/alloy', 256, 256, (ctx) => {
    const pixels = ctx.createImageData(256, 256);
    let state = 983;
    for (let i = 0; i < pixels.data.length; i++) {
      state = (state * 16807) % 2147483647;
      pixels.data[i] = i % 4 === 3 ? 255 : Math.floor((256 * state) / 2147483647);
    }
    ctx.putImageData(pixels, 0, 0);
  });
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 2;
  return map;
}

type Finish = 'pearl' | 'obsidian' | 'glass' | 'smoke' | 'piano';

export function showroomReflections(s: Workshop, mat: MeshPhysicalMaterial, name: Finish) {
  const special = name !== 'piano';
  const etched = name === 'glass' || name === 'smoke';
  const pearl = name === 'pearl';
  const block = special ? oppositePavement(s) : null;
  const black = name === 'obsidian';
  const grain = black ? metallicGrain(s) : null;
  mat.onBeforeCompile = (shader) => {
    if (black) shader.uniforms.alloy = { value: grain };
    shader.uniforms.streetLights = s.exposure;
    if (special) shader.uniforms.fronts = { value: block };
    const flakeUV = black ? 'varying vec3 vFlakes; varying vec3 vBodyNormal;' : '';
    const project = black ? ' vFlakes=position;vBodyNormal=normal;' : '';
    shader.vertexShader =
      flakeUV +
      'varying vec3 vVehicle;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vVehicle=mat3(modelMatrix)*position;' + project,
      );
    if (black)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      vec3 weight=abs(vBodyNormal*vBodyNormal*vBodyNormal);
      weight/=max(dot(weight,vec3(1.)),.001);
      vec3 flakes=texture2D(alloy,vFlakes.xy*1.637).rgb*weight.z
        +texture2D(alloy,vFlakes.yz*1.637).rgb*weight.x
        +texture2D(alloy,vFlakes.zx*1.637).rgb*weight.y;
      vec3 flecks=texture2D(alloy,(vFlakes.xz+vec2(.967,-.816)*vFlakes.y)*.676).rgb;
      roughnessFactor+=.044*(flakes.g-.5)+.021*(flecks.b-.5);
    `,
      );
    shader.fragmentShader =
      `
      ${black ? 'varying vec3 vFlakes; varying vec3 vBodyNormal; uniform sampler2D alloy;' : ''}
      varying vec3 vVehicle;
      uniform float streetLights;
      ${special ? 'uniform sampler2D fronts;' : ''}
      float ribbon(float x,float width,float blur){
        return 1.-smoothstep(width,width+max(blur,fwidth(x)),abs(x));
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 R = inverseTransformDirection(reflect(-normalize(vViewPosition),normal), viewMatrix);
      float fresnel = pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      float night = smoothstep(.5,.99,streetLights);
      ${
        pearl
          ? `
        // White base coat and coloured inks have different highlights.
        float white = smoothstep(.22,.62,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
        outgoingLight = mix(outgoingLight*.831 + .371*diffuseColor.rgb,
          .826*outgoingLight/(1.+.719*outgoingLight)+vec3(.256,.257,.266),white);
      `
          : name === 'obsidian'
            ? `
        // The large room HDR sources still contribute to the clear coat.
        // Leave headroom for the reflected fluorescent ceiling panels.
        outgoingLight = .342*outgoingLight/(1.+outgoingLight*2.689);
        outgoingLight += vec3(.003,.003,.004);
      `
            : etched
              ? `
        outgoingLight *= .354;
        outgoingLight += vec3(.019,.032,.031) * (1.-.24*night);
      `
              : 'outgoingLight*=.57;'
      }
      ${
        special
          ? `
        // Intersect the reflected ray with the plane of the opposite
        // houses or with the polished showroom floor, whichever comes first.
        float reach = (14.2 - vVehicle.z) / max(.015,R.z);
        vec2 facade = vVehicle.xy + reach*R.xy;
        vec2 uvFront = vec2(.5+facade.x/93.,(facade.y+1.)/23.);
        vec3 building = texture2D(fronts,clamp(uvFront,0.,1.)).rgb;
        float window = smoothstep(.085,.225,R.z) * smoothstep(0.,.086,uvFront.y);
        float sky = smoothstep(.53,.73,uvFront.y);
        building *= mix(vec3(1.),vec3(.23,.275,.468),night*sky);
        building.r += night*.139*smoothstep(.72,.925,building.r)*(1.-sky);
        vec3 street = window * building;
        float glassLight = .089+.23*fresnel;
        outgoingLight += street * ${pearl ? '(.032+.037*fresnel)*white' : etched ? '(.352+.517*fresnel)' : 'glassLight'};
        float floorLight = ribbon(R.y+.58,.19,.31)*smoothstep(.15,.55,vVehicle.y);
        outgoingLight += vec3(.137,.139,.166)*floorLight * ${pearl ? '.061' : etched ? '.112' : '.081'};
        // Independent ceiling strips in showroom coordinates. Their
        // reflected positions follow the camera, not the turntable.
        float up = (3.396-vVehicle.y)/max(.01,R.y);
        vec2 roof = vVehicle.xz+up*R.xz;
        float inside = smoothstep(.07,.22,R.y)*ribbon(roof.x,4.07,.221)*ribbon(roof.y,3.54,.236);
        float strip = ribbon(abs(roof.y)-1.374,.046,.023);
        float tube = ribbon(abs(roof.x)-1.186,.066,.029)*ribbon(roof.y-.072,1.135,.19);
        float marks = ribbon(fract((roof.y+.075)*7.)-.5,.273,.075);
        vec3 N = inverseTransformDirection(normal,viewMatrix);
        float horizontal=smoothstep(.67,.894,N.y);
        float insideGlass=step(.16,diffuseColor.a);
        float edgeLight=ribbon(R.y-.428,.023,.049);
        float glazing=ribbon(R.y-.69,.069,.15);
        float softBox=ribbon(R.y-.181,.021,.047)*ribbon(R.x+.076,.763,.11);
        ${
          etched
            ? `
          // A direct reflection of the soft light outside the window.
          // Keep the older driver view clear where the cabin is active.
          float box=ribbon(R.y+.06*R.x-.491,.021,.018)*ribbon(R.x+.121,.871,.251);
          outgoingLight += vec3(.507,.614,.691)*box*insideGlass;
        `
            : ''
        }
        vec3 studio = vec3(.899,.94,1.)*(edgeLight*.201+softBox*.399+glazing*.269);
        outgoingLight += studio * ${pearl ? 'white*horizontal*.712' : etched ? '(.586+fresnel)*insideGlass' : '.151'};
        ${
          black
            ? `
        // A separate reflection plane beneath the bonnet and doors.
        // The studio floor is visible through the clear coat on the
        // lower panels, with a soft horizon and blurred grout lines.
        float down=max(.094,-R.y);
        vec2 floorAt=vVehicle.xz+R.xz*vVehicle.y/down;
        vec2 tile=fract((floorAt+vec2(.376,.115))*.861)-.5;
        float seam=ribbon(tile.x,.002,.013)+ribbon(tile.y,.002,.013);
        seam*=1.-smoothstep(.056,.179,length(fwidth(floorAt)));
        float pad=1.-smoothstep(2.42,2.69,length(floorAt));
        float angleLight=.096+.418*abs(R.x);
        float floorMask=smoothstep(.03,.257,-R.y)*ribbon(length(floorAt),5.98,2.819);
        vec3 tileTint=mix(vec3(.068,.063,.056),vec3(.049,.052,.059),pad);
        outgoingLight+=floorMask*angleLight*tileTint*(1.-.224*seam);
        // Long, separately spaced luminaires and a slender shop wall.
        // Anti-aliased reflections track the ceiling at oblique angles.
        float stripMask=ribbon(roof.y,.99,.14)*ribbon(abs(roof.x)-1.174,.055,.015);
        float fixture=ribbon(roof.y,.96,.08)*ribbon(abs(roof.x)-1.174,.04,.013);
        float grille= .5 + .5*cos(150.*roof.x)*cos(32.*roof.y);
        grille=mix(grille,.5,smoothstep(.003,.031,fwidth(roof.x)+fwidth(roof.y)));
        float panelEdge=ribbon(abs(R.x)-.759,.021,.02)*ribbon(R.y-.415,.103,.057);
        outgoingLight+=inside*vec3(.221,.248,.251)*(stripMask*.611+fixture*grille);
        outgoingLight+=vec3(.078,.076,.073)*panelEdge;
        // Aluminium flakes change brightness with the lens angle. The
        // pigment stays locked to the shaped body, never to the screen.
        float lit=smoothstep(.012,.28,dot(outgoingLight,vec3(.27,.58,.15)));
        float glint=smoothstep(.647,.974,flakes.r+.175*(flecks.g-.5));
        float shimmer=smoothstep(.009,.354,abs(sin(R.y*4.86+6.283*flakes.b)));
        float pigment=.026*(flakes.g-.5)+.01*(flecks.b-.5);
        outgoingLight+=vec3(pigment)*(.46+1.37*lit);
        outgoingLight+=mix(vec3(.93,.862,.766),vec3(.76,.863,.97),flakes.b)*glint*shimmer*(.031+.187*lit);
        `
            : ''
        }
        vec3 lamps = vec3(.86,.95,1.)*inside*(strip*.489+tube*(.479+.434*marks));
        outgoingLight += lamps * ${pearl ? 'white*(.294+.371*horizontal)' : etched ? '(1.281+fresnel)*insideGlass' : '.375'};
      `
          : 'outgoingLight+=vec3(.027,.03,.036)*fresnel;'
      }
      vec3 excess = max(outgoingLight - vec3(.64), vec3(0.));
      outgoingLight += .36 * excess / (.36 + excess) - excess;
      ${pearl || name === 'obsidian' ? 'if(!gl_FrontFacing)outgoingLight=vec3(.007,.009,.012);' : ''}
      #include <opaque_fragment>
    `,
      );
  };
  mat.customProgramCacheKey = () => 'vehicle-finish-' + name;
}
