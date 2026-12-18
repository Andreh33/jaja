import { projects } from './projects';

const proof = {
  web:['autos-rs-montijo', 'f5-arquitectos','colegio-santo-tomas'],
  shop:['05-maquinaria','jdc-gallery','gonzalez-del-viejo','zonasport','monopatinmonkey'],
  ai:['quality-homes','gigantes-street-food','granja-orea'],
  home:['autos-rs-montijo','jdc-gallery','quality-homes'],
};
const local: Record<string, string[]> = {
  'ciudad-real':['quality-homes','gigantes-street-food','f5-arquitectos','colegio-santo-tomas','megias-frutas','granja-orea'],
  montijo:['05-maquinaria','autos-rs-montijo','gonzalez-del-viejo','jdc-gallery','autoescuela-agora','precios-locos'],
  badajoz:['jdc-gallery','05-maquinaria','autos-rs-montijo','zonasport','panelex','my-special-hair','autoescuela-agora'],
  merida:['los-leones-nuptiae','autoescuela-agora','zonasport'],
  madrid:['toldos-noa','f5-arquitectos','my-special-hair'],
  barcelona:['monopatinmonkey','toldos-noa','jdc-gallery'],
  murcia:['megias-frutas','panelex','zonasport'],
  valencia:['panelex','megias-frutas','jdc-gallery'],
  granada:['los-leones-nuptiae','granja-orea','colegio-santo-tomas'],
  malaga:['quality-homes','f5-arquitectos','autos-rs-montijo'],
  sevilla:['gigantes-street-food','panelex','megias-frutas'],
  alicante:['jdc-gallery','quality-homes','f5-arquitectos'],
  cordoba:['megias-frutas','los-leones-nuptiae','precios-locos'],
  zaragoza:['panelex','autos-rs-montijo','precios-locos'],
  valladolid:['granja-orea','megias-frutas','colegio-santo-tomas'],
  vigo:['panelex','megias-frutas','toldos-noa'],
  'a-coruna':['jdc-gallery','monopatinmonkey','megias-frutas'],
  bilbao:['panelex','f5-arquitectos','autos-rs-montijo'],
};

export function selectedWork(context: string, city?: string) {
  const key = context === 'tienda-online' ? 'shop' : context === 'agente-ia' ? 'ai' : context === 'diseno-web' ? 'web' : context;
  const ids = key==='shop' || key==='ai' || key==='home' ? proof[key] : proof.web;
  const regional = city ? local[city] ?? [] : [];
  const order = key==='web' ? [...regional,...ids]
    : key==='shop' && city ? [...regional.filter(id=>[...ids,'precios-locos','my-special-hair'].includes(id)),...ids] : ids;
  return Array.from(new Set(order)).slice(0,3).map(id => projects.find(p=>p.id===id)!);
}
