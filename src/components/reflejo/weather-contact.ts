import type { Ground } from './ground';

// Keep the same support for soles, wheel spray and audio. The height of the
// raised plaza is local and is not equivalent to the district's zero level.
export function sheltered(ground: Ground, x:number, y:number, z:number) {
  if(x<=350)return false;
  if(y < -2.5)return true;
  const land=ground.extension;
  return land?.canopy ? land.canopy(x,z)>y+.2 :
    Number.isFinite(land?.ceiling?.(x,z,y));
}

export function wetContact(ground: Ground, x:number, y:number, z:number, wheel=false) {
  const lift=x>350 ? ground.extension?.paving?.(x,z) ?? 0 : 0;
  const gap=y-lift;
  return gap>=(wheel?-.15:-.085) && gap<=(wheel?.31:.218) && !sheltered(ground,x,y,z);
}

// A toroidal 48 m window covers the entire 38 m field of falling drops.
// Refresh only newly visible strips, except after a collapse or repair.
export const rainSide=64, rainCell=.75;
export function rainCover(ground:Ground) {
  const data=new Uint8Array(rainSide*rainSide);
  let left=Infinity,top=Infinity,version=-1;
  function update(x:number,z:number){
    const land=ground.extension;
    if(x<=330 || !land?.canopy)return false;
    const a=Math.floor(x/rainCell)-rainSide/2,b=Math.floor(z/rainCell)-rainSide/2;
    const next=land.canopyVersion??0,changed=version!==next;
    if(!changed && left===a && top===b)return false;
    const mask=rainSide-1;
    for(let j=b;j<b+rainSide;j++){
      const all=changed || j<top || j>=top+rainSide;
      const first=all||a<left ? a : Math.max(a,left+rainSide);
      const end=all||a>=left ? a+rainSide : Math.min(a+rainSide,left);
      for(let i=first;i<end;i++){
        const height=land.canopy((i+.5)*rainCell,(j+.5)*rainCell);
        data[(j&mask)*rainSide+(i&mask)]=Math.min(255,Math.ceil(height*255/60));
      }
    }
    version=next;left=a;top=b;
    return true;
  }
  return {data,update};
}
