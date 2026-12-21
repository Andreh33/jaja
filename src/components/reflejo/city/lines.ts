/** Offsets for a 13.8 m wooden cutter. +Z points towards the stem. */
export const stations=[
  [-6.04,2.351,.371],[-5.48,2.397,.278],[-4.82,2.441,.183],
  [-3.84,2.497,.082],[-2.65,2.538,.016],[-1.42,2.557,0],
  [.03,2.551,.012],[1.44,2.523,.054],[2.47,2.477,.123],
  [3.47,2.415,.201],[4.51,2.041,.349],[5.49,1.552,.516],
  [6.34,1.031,.714],[7.198,.448,.935],[7.807,.062,1.186],
] as const;
export const lofts=[[0,4],[4,9],[9,14]] as const;
export const sheer=3.149;
export const keel=.751;
export const chine=[
  [0,.039],[.021,.096],[.067,.198],[.131,.346],[.208,.511],
  [.293,.658],[.392,.779],[.491,.866],[.583,.911],[.662,.942],
  [.756,.964],[.859,.982],[.932,.99],[1,1]
] as const;
export function offset(z:number){
  const pos=Math.max(stations[0][0],Math.min(z,stations.at(-1)![0]));
  const i=Math.max(1,stations.findIndex(item=>item[0]>=pos));
  const [a,w,b]=stations[i-1],[end,r,h]=stations[i];
  const t=(pos-a)/(end-a);
  return {x:w+(r-w)*t,bottom:keel+b+(h-b)*t};
}
export function hullPoint(z:number,t:number):[number,number,number]{
  const {x,bottom}=offset(z);
  const i=Math.max(1,chine.findIndex(item=>item[0]>=t));
  const [s,a]=chine[i-1],[e,b]=chine[i];
  return [x*(a+(b-a)*(t-s)/(e-s)),bottom+t*(sheer-bottom),z];
}
export function plankExtent(i:number){
  const [a,b]=lofts[i];
  const slice=stations.slice(a,b+1);
  const x=Math.max(...slice.map(v=>v[1]));
  const x0=.003;
  const y=keel+Math.min(...slice.map(v=>v[2]));
  const start=stations[a][0],end=stations[b][0];
  return {x:(x+x0)/2,y:(y+sheer)/2,z:(start+end)/2,w:x-x0,h:sheer-y,d:end-start};
}
