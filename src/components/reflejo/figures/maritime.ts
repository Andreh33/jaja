// The colour changes with incidence in the laminated interference layer.
// Evaluate it in the scene's actual light, including the dusk transition.
export const visorFinish=`
      if(visor>.5){
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float sky=smoothstep(-.07,.08,ray.y);
        float skyline=1.-smoothstep(.015,.09,abs(ray.y-.025));
        float glare=0.;
        vec3 energy=vec3(.082);
        #if NUM_DIR_LIGHTS > 0
         vec3 beam=directionalLights[0].direction;
         float disk=max(dot(reflect(-eye,normal),beam),0.);
         glare=pow(disk,160.)+pow(disk,42.)*.197;
         energy+=directionalLights[0].color*.216;
        #endif
        #if NUM_HEMI_LIGHTS > 0
         energy+=hemisphereLights[0].skyColor*.129;
        #endif
        // Warehouses, sunwarmed quay and pale sky form the three broad
        // bands that wrap around the curved lower edge of the shield.
        float heading=atan(ray.x,ray.z)*3.8197186342;
        float block=fract(heading);
        float width=clamp(pixel*.12,.008,.084);
        float roof=.056+.087*grain(vec3(floor(heading),2.3,.19));
        float bar=(1.-smoothstep(roof-.016,roof+.008,ray.y))*smoothstep(-.02,.024,ray.y);
        float glass=bar*(1.-smoothstep(.043,.061+width,abs(block-.43)))*
         smoothstep(.054,.084,ray.y);
        float horizon=mix(.19,1.2,sky)*(1.-.72*skyline)*(1.-.78*bar);
        // A thin film lifts red-gold near normal incidence and cools
        // the edges; clearcoat returns a narrow untinted incident lobe.
        vec3 phase=vec3(.4,2.1,4.2)+grazing*4.76;
        vec3 interference=.9+.26*cos(phase);
        vec3 dye=pow(max(diffuseColor.rgb,vec3(.0005)),vec3(.69));
        vec3 mirrored=dye*(horizon*interference+glass*2.7+.072);
        vec3 strip=mix(vec3(.132,.082,.041),vec3(.217,.304,.387),sky);
        glare*=1.-room*.96;
        totalEmissiveRadiance+=energy*(mirrored*.641+strip*(.012+rim*.407)+glare*(.38+1.91*dye));
        float edge=smoothstep(.063,.117,abs(vClay.x));
        diffuseColor.rgb*=mix(vec3(.74),vec3(.28,.65,.87),edge);
        metalnessFactor=.817;
        roughnessFactor=.115+.045*rim;
      }
`

// A height field made in the cloth's rest space follows every skinning
// motion. Coarser drops cling to the shoulders and immediately run off
// coated plastics. Dye remains damp well after the last bead disappears.
export const moisture=`
      float soaked=humidity.x;
      float film=humidity.y;
      float dose=soaked*(.425*cloth+.32*strap+.27*leather+.073*carbon);
      diffuseColor.rgb*=1.-dose;
      roughnessFactor=mix(roughnessFactor,.24,film*(.63*cloth+.71*strap+.51*leather+.59*paint));
      float bead=0.;
      float glint=0.;

      float clearSurface=min(1.,paint+chrome+visor+carbon+leather);
      float drizzle=(1.-smoothstep(.383,.997,pixel))*clearSurface;
      if(film>.005&&drizzle>.001){
        // A bead's centre moves only down its own cell on bare surfaces.
        vec3 uv=vClay*vec3(147.,119.,138.);
        vec3 bin=floor(uv);
        float id=grain(bin);
        float age=fract(humidity.z*.81+id*8.81);
        float run=smoothstep(.57,.98,id)*(1.-leather);
        vec3 jitter=sin(id*vec3(157.,231.,124.))*vec3(.196,.126,.19);
        vec3 centre=.5+jitter;
        centre.y-=run*smoothstep(.21,.89,age)*.119;
        vec3 off=(fract(uv)-centre)*vec3(.86,1.08-run*.36,.91);
        float r=.132+.139*id;
        vec3 n=off/r;
        float bulge=clamp(1.-dot(n,n),0.,1.);
        float presence=smoothstep(1.-film*.946,1.1-.946*film,grain(bin+vec3(3.2,6.43,4.36)));
        float drop=presence*drizzle*(1.-run*pow(abs(2.*age-1.),4.));
        bead=drop*(1.-(1.-bulge)*(1.-bulge));
        vec3 flash=n+vec3(.25,-.42,.09);
        glint=drop*(1.-smoothstep(.016,.413,dot(flash,flash)));
      }
      height+=bead*.000669;
      roughnessFactor=mix(roughnessFactor,.107,bead*.9);
      diffuseColor.rgb*=1.-bead*.159;
      totalEmissiveRadiance+=vec3(.43,.62,.78)*glint*.127;
`

// Woven ripstop is locally anisotropic. Offset the warp and weft around
// the larger folds. All patterns fade under a pixel to avoid shimmering.
export const fibreSurface=`
      float close=1.-smoothstep(.59,1.8,pixel);
      float crease=0.;
      float filaments=0.;
      if(cloth>.5||strap>.5){
        float tension=sin(28.*vClay.y+23.*vClay.z+.68*stain);
        float warp=uvw.y*2.63+tension*.35;
        float weft=(uvw.x+uvw.z*.73)*2.12+stain*.37;
        float over=cos(weft)*sin(warp);
        float twill=sin(weft+warp*.74)*sin(warp*.91-over);
        filaments=(over*.134+twill*.098)*close;
        float ripple=sin(1.33*worn+vClay.y*102.+sin(vClay.x*27.+.84*vClay.z)+tension*1.72);
        crease=pow(max(ripple,0.),4.)-.12;
        float play=.41+.519*abs(stain)+.201*worn;
        diffuseColor.rgb*=1.+filaments+cloth*play*(.19*stain-.23*crease);
        height+=.00029*filaments+.00086*play*cloth*crease;
      }
      if(chrome>.5||paint>.5||carbon>.5){
       vec2 flow=vec2(vClay.x+vClay.y*.37,vClay.z+vClay.y*.987-vClay.x*.366);
       float scratch=grain(floor(vec3(flow*vec2(67.,1460.),2.)));
       float wear=smoothstep(.93,.994,scratch)*close*(.357+.633*abs(worn));
       roughnessFactor+=.126*wear;
       diffuseColor.rgb+=vec3(.021,.022,.023)*wear;
       height-=wear*.000161;
      }
`
