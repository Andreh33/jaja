export type Print={image:string;aspect:number;caption:string};
function print(label:string,aspect:number,caption:string,folder='/district/reflejo/estudio/'):Print{
 return {image:folder+label+'.webp',aspect,caption};
}
const city=(name:string,aspect:number,caption:string)=>print(name,aspect,caption,'/district/reflejo/showroom/');
const portfolio=(name:string,aspect:number,caption:string)=>print(name,aspect,caption,'/estudio/');
const wall=(name:string,caption:string)=>print(name,16/9,caption,'/district/backdrops/');
const detail=(name:string,aspect:number,caption:string)=>print(name,aspect,caption,'/district/details/');
export const archive:Record<string,Print[]>={
 'autoescuela-agora':[
  portfolio('agora-montijo',4/3,'La sede de Montijo'),city('agora-puebla',4/3,'La sede de Puebla de la Calzada'),
  print('golf-agora',1.5,'El Golf de prácticas')
 ],
 'autos-rs-montijo':[
  portfolio('ford-kuga',4/3,'Ford Kuga'),portfolio('mini-countryman',4/3,'MINI Countryman'),
  print('ford-puma',4/3,'Ford Puma'),portfolio('t-roc',4/3,'Volkswagen T-Roc'),portfolio('skoda-karoq',4/3,'Škoda Karoq')
 ],
 'colegio-santo-tomas':[
  print('fachada-santo-tomas',.75,'La entrada al colegio'),print('aula-santo-tomas',.75,'En el aula'),
  city('santo-tomas',4/3,'El patio'),wall('colegio-santo-tomas','En la escuela infantil')
 ],
 'granja-orea':[
  city('orea-campo',.75,'Los caballos de la granja'),city('orea-cuadra',.75,'En las cuadras'),
  print('entrada-orea',.75,'La entrada de Orea'),city('orea-mural',.75,'El mural de la granja'),wall('granja-orea','La sala de monturas')
 ],
 'f5-arquitectos':[
  wall('f5-arquitectos','Roche 03 · La fachada al jardín'),city('roche-porche',16/9,'Roche 03 · El porche'),
  city('roche-cenital',16/9,'Roche 03 desde el aire')
 ],
 'quality-homes':[
  city('qc-piscina',16/9,'Q Cinco · La piscina'),city('qc-jardin',16/9,'Q Cinco · La zona común'),
  portfolio('q-cinco',16/9,'Q Cinco desde la calle'),wall('quality-homes','El salón')
 ],
 'megias-frutas':[
  print('cajas-naranjas',.75,'Naranjas'),city('megias-tomates',.666,'Tomates'),
  wall('megias-frutas','Detalle de los cítricos')
 ],
 panelex:[
  print('almacen-panelex',4/3,'El perfil del panel'),city('panelex-teja',1.5,'Cubierta imitación teja'),
  print('obra-merida',1.5,'Almacén vinícola de Mérida'),wall('panelex','La línea de producción')
 ],
 monopatinmonkey:[
  print('monkey-entrada',.5625,'La tienda de Tarragona'),print('monkey-taller',.563,'Bicicletas en exposición'),
  city('monkey-tarragona',.961,'El escaparate al anochecer'),wall('monopatinmonkey','En el interior')
 ],
 'toldos-noa':[
  print('pergola-noa',1.3,'La pérgola'),print('lona-noa',1.293,'El brazo articulado'),
  city('noa-terraza',1.194,'Sombra en la terraza'),wall('toldos-noa','El toldo de la piscina')
 ],
 'my-special-hair':[
  print('sistema-capilar',1,'El sistema capilar'),print('tratamiento',1,'Cuidado diario'),
  wall('my-special-hair','Ajuste del corte'),detail('tinte',16/9,'En el salón')
 ],
 'los-leones-nuptiae':[
  print('esmoquin',2/3,'Esmoquin clásico'),print('tierra',2/3,'Traje tierra'),
  detail('ceremonia',.607,'Ceremonia'),wall('los-leones-nuptiae','El último ajuste')
 ],
 'jdc-gallery':[
  print('salon-jdc',.75,'El salón de JDC'),print('sara-r',.714,'Colección de fiesta'),
  wall('jdc-gallery','La tienda de Montijo'),portfolio('duna',1,'Duna'),portfolio('lola',1,'Lola'),portfolio('lucy',1,'Lucy')
 ],
 zonasport:[
  print('padel',4/3,'En la pista'),print('campo',1.5,'Running'),wall('zonasport','Baloncesto')
 ],
 'precios-locos':[
  city('bosch',.717,'Lavadora Bosch'),city('corbero',1.111,'Horno Corberó'),
  wall('precios-locos','Pequeño electrodoméstico')
 ],
 'gigantes-street-food':[
  print('clasica',.75,'La Clásica'),print('cowboy',.75,'Cowboy'),print('smash-txuleta',.75,'Smash Txuleta'),
  print('cinco-quesos',1,'5 quesos'),print('cachopo',1,'Cachopo burger'),print('iberica',1,'Ibérica'),
  detail('nachos',1,'Nachos'),detail('gyoza',1,'Gyozas'),wall('gigantes-street-food','El salón de GIGANTES')
 ],
 '05-maquinaria':[
  portfolio('tienda-05',1.594,'La tienda de Montijo'),print('modelo-05',4/3,'La identificación del modelo'),
  portfolio('120-mark-ii',1.332,'Husqvarna 120 Mark II'),print('baterias',.89,'Las baterías')
 ],
 'gonzalez-del-viejo':[
  portfolio('taladro-gdv',1.455,'El taladro del catálogo'),wall('gonzalez-del-viejo','En el banco de trabajo')
 ]
};
