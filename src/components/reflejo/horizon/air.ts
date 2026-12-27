// Exp2 fog. Keep ~10% of clear-day contrast at four fifths of the
// distant mesh range. Retain the old density while the map is offline.
export function valleyHaze(range:number,mobile:boolean,height:number){
 const local=mobile?.00583:.00536;
 if(!(range>0))return local;
 const above=Math.min(1,Math.max(0,(height-4)/18));
 const horizon=Math.min(local,Math.max(.0021,(mobile?1.8:1.88)/range));
 return horizon*(1-.09*above);
}
