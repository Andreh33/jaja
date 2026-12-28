import * as T from 'three';

// Three bytes on the existing batch. A shared key across all four corners
// keeps the same room and the same lights as the player walks past.
export function paneCoordinates(geometry: T.BufferGeometry, panes: number[]) {
  if (!panes.length) return;
  const vertices = geometry.getAttribute('position');
  const data = new Uint8Array(vertices.count * 3);
  for (const i of panes) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const hash = Math.sin(x * 63.43 + y * 4.77 + z * 13.9) * 3719.43;
    const id = 1 + Math.floor((hash - Math.floor(hash)) * 255);
    data.set([0, 0, id, 255, 0, id, 255, 255, id, 0, 255, id], i * 3);
  }
  geometry.setAttribute('pane', new T.Uint8BufferAttribute(data, 3, true));
}

export const panelVertex = 'attribute vec3 pane; varying vec3 vPane;\n';
export const panelLight = `
varying vec3 vPane;
vec3 windowLight(vec3 site,vec3 worldN,vec3 toEye,float dusk,float rain){
  vec3 ray=normalize(toEye*mat3(viewMatrix));
  vec3 tangent=normalize(vec3(worldN.z,.0001,-worldN.x));
  float cosV=abs(dot(ray,worldN));
  float key=vPane.z;
  vec2 panePoint=vPane.xy;
  vec2 velocity=vec2(dot(ray,tangent),ray.y*.76)/max(.18,cosV);
  float nearFrame=min(min(panePoint.x,panePoint.y),min(1.-panePoint.x,1.-panePoint.y));
  // Intersect a recessed reveal and its back wall, including the ceiling
  // seen through the fanlight. Parallax stays inside the actual window.
  vec2 edge=mix(1.-panePoint,panePoint,step(vec2(0.),velocity));
  vec2 corner=edge/max(vec2(.001),abs(velocity));
  float depth=.31+.44*key;
  float travel=min(depth,min(corner.x,corner.y));
  vec2 inside=panePoint-velocity*travel;
  float shadow=mix(.39,.92,smoothstep(.0,.11,nearFrame));
  float ceiling=smoothstep(.94,1.,inside.y);
  float back=step(depth,travel);
  float seam=smoothstep(.016,.06,abs(inside.x-.57));
  float head=1.-smoothstep(.0,.13,1.-inside.y);
  float pale=.47+.21*key+.18*seam*back+.18*ceiling-.19*head;
  float lit=smoothstep(.07,.53,key)*smoothstep(.26,.91,dusk);
  float curtainWidth=.075+.23*fract(key*6.37);
  float fold=panePoint.x-.069*velocity.x+.017*sin(panePoint.y*5.+key*7.);
  float curtain=1.-smoothstep(curtainWidth-.014,curtainWidth+.017,min(fold,1.-fold));
  float frequency=fwidth(panePoint.x);
  float voile=.69+.21*cos(fold*78.)*(1.-smoothstep(.02,.07,frequency));
  float nearView=1.-smoothstep(.035,.18,frequency);
  float fabric=curtain*voile*step(.22,fract(key*5.2))*nearView;
  vec3 paper=mix(vec3(.033,.023,.019),vec3(.029,.053,.064),key);
  vec3 ambient=paper*(.64+.65*back)*(1.-.94*dusk)+vec3(.083,.066,.048)*fabric;
  vec3 lamp=mix(vec3(.692,.276,.071),vec3(.45,.324,.213),fract(key*3.23));
  vec3 room=ambient+lamp*lit*pale*(.95-.73*fabric);
  vec3 r=reflect(-ray,worldN);
  float direction=dot(r,tangent)*3.1+dot(site.xz,vec2(.044,.032));
  float roof=.165+.076*cos(3.*direction)+.044*sin(7.*direction);
  float opened=smoothstep(roof-.016,roof+.017,r.y+.029*site.y);
  float bays=smoothstep(.23,.36,abs(fract(direction*2.19)-.5));
  vec3 street=mix(vec3(.134,.114,.086),vec3(.05,.074,.068),bays);
  vec3 sky=mix(vec3(.53,.621,.751),vec3(.211,.424,.671),smoothstep(.09,.64,r.y));
  vec3 glaze=mix(street,sky,opened)*(1.-.934*dusk)*(1.-.37*rain);
  float angle=1.-cosV;
  float fresnel=.122+.58*angle*angle*angle;
  return shadow*room*(1.-fresnel)+glaze*fresnel;
}
`;
