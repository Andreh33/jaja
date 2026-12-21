export type Benefit={equip:string;action:string;hint:string;delay:number};
const benefit=(equip:string,action:string,hint:string,delay=0):Benefit=>({equip,action,hint,delay});
export const powers:Record<string,Benefit>={
 'zonasport':benefit('Calzar la zapatilla','Sprint','Corre a toda velocidad y salta más lejos.'),
 'granja-orea':benefit('Poner la mochila','Soltar emú','Suelta un emú que embiste los edificios.',4),
 'precios-locos':benefit('Cargar neveras','Lanzar nevera','Apunta y lanza una nevera.',.93),
 'autoescuela-agora':benefit('Reto al revés','Invertido','Gas, marcha atrás y volante al revés.'),
 'autos-rs-montijo':benefit('Ford Kuga turbo','Turbo','El Kuga sale con el turbo activado.'),
 'jdc-gallery':benefit('Cambiar de look','Otro traje','Prueba otro traje y cambia de color.',.31),
 'los-leones-nuptiae':benefit('Llamar a la comitiva','Comitiva','Todo el que te vea te seguirá.'),
 '05-maquinaria':benefit('Equipar sierra','Disco de corte','Corta los obstáculos con un disco.',1.28),
 'gigantes-street-food':benefit('Menú gigante','Hamburguesa','Lanza una hamburguesa gigante.',.87),
 'megias-frutas':benefit('Cesta de sandías','Sandía','Lanza sandías que rebotan y explotan.',.53),
 'colegio-santo-tomas':benefit('Salto de recreo','Super salto','Salta otra vez en el aire para alcanzar los tejados.',.43),
 'toldos-noa':benefit('Abrir el ala','Planear','Despliega el ala con un impulso extra.',.53),
 'f5-arquitectos':benefit('Restaurar manzana','Reconstruir','Reconstruye los edificios a tu alrededor.',3.1),
 'quality-homes':benefit('Guardar mi hogar','Volver a casa','Vuelve a este punto desde cualquier calle.',1.7),
 'monopatinmonkey':benefit('Patín eléctrico','Impulso','Deslízate en la dirección que miras.',1.21),
 'my-special-hair':benefit('Secador gigante','Vendaval','Una ráfaga levanta a los peatones frente a ti.',1.37),
 'gonzalez-del-viejo':benefit('Equipar maza','Mazazo','Abre paso con un golpe de demolición.',1.17),
 'panelex':benefit('Retirar paneles','Desmontar','Desmonta una franja de fachada de arriba abajo.',1.9),
};
export function atCouncil(point:{x:number;y:number;z:number}){
 return Math.abs(point.x)<=11&&point.z>=-115&&point.z<=-100.55&&point.y>.64;
}
export function momentum(id:string){return id==='zonasport'?3.26:id==='monopatinmonkey'?1.61:1}
export type Perk={id:string;time:number;mayor:boolean};
