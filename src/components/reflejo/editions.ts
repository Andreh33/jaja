// Optical centre and width of the *moving* object, not the shop window.
// The first pass is an establishing shot. The second isolates the gesture.
export type Lens=[x:number,y:number,z:number,span:number,azimuth:number,rise:number];
export type Edition={ink:string;accent:string;lining:'granite'|'limestone'|'plank'|'slate'|'marble'|'brick'|'powder'|'timber';subject:string;detail:string;wide:Lens;near:Lens;web:string};
function lens(ink:string,accent:string,lining:Edition['lining'],subject:string,detail:string,web:string,wide:Lens,near:Lens):Edition{
 return {ink,accent,lining,subject,detail,web,wide,near};
}
export const editions:Record<string,Edition>={
 'colegio-santo-tomas':lens('#254537','#fed48c','plank','El aula','La pizarra','Conocer el colegio',[-.26,1.36,.1,8.47,.138,.125],[-.35,1.79,-1.2,5.25,-.17,.085]),
 'granja-orea':lens('#49342a','#e4ba74','timber','El refugio','Junto al fuego','Visitar la granja',[-.39,1.45,-.3,8.8,-.138,.118],[-.51,1.24,-1.28,3.54,.257,.136]),
 'f5-arquitectos':lens('#404443','#e7c7a2','limestone','Mesa de estudio','La sección','Ver las obras',[-.315,1.39,.215,8.175,.235,.216],[-.376,1.775,.24,5.5,-.32,.374]),
 'quality-homes':lens('#07475b','#c0f6e5','marble','El residencial','Los balcones','Ver las viviendas',[-.416,1.49,.18,8.476,-.236,.237],[-.38,1.714,.337,5.65,.18,.099]),
 'megias-frutas':lens('#30503d','#ffcb6b','plank','El puesto','El pesaje','Ver las frutas',[0,1.25,0,8.75,.12,.17],[-.44,1.522,1.045,2.994,-.31,.32]),
 zonasport:lens('#272851','#c9fb63','plank','A pie de pista','El aro','Ir a la tienda',[0,1.6,.1,9.3,.14,.12],[.758,2.218,.132,4.623,-.339,.125]),
 panelex:lens('#122540','#90d9ff','powder','Panel sándwich','El aislamiento','Ver los paneles',[0,1.36,0,8.98,.14,.23],[-1.28,1.502,.58,5.16,.22,.316]),
 monopatinmonkey:lens('#241d1c','#ff9045','brick','Los patinetes','Las ruedas','Visitar Monkey',[0,1.26,.1,8.9,.12,.13],[-.38,1.06,1.15,4.6,-.33,.16]),
 'toldos-noa':lens('#5b4530','#feca75','limestone','La terraza','La lona','Ver los toldos',[-.48,1.428,.39,10.48,-.156,.264],[-.622,2.19,-.25,6.286,.45,.32]),
 'autoescuela-agora':lens('#142439','#f9d44f','slate','El coche de prácticas','Al volante','Conocer Ágora',[-.53,1.087,-.227,8.13,.205,.168],[.5,.9,1,4.45,-.4,.17]),
 'precios-locos':lens('#211c40','#ff8384','powder','La máquina','El gancho','Ver el catálogo',[0,1.4,.45,8.88,-.11,.14],[-.526,1.543,.823,3.86,.19,.111]),
 'los-leones-nuptiae':lens('#362c25','#e3c697','timber','La sastrería','El tejido','Ver la colección',[-.277,1.442,.644,9.36,.096,.092],[-.532,1.7,1.532,3.18,-.21,.045]),
 'my-special-hair':lens('#4c2c32','#fac7c0','marble','El estudio','El tocador','Conocer el estudio',[0,1.3,.1,8.9,-.11,.12],[-.753,1.623,.12,3.9,.262,.145]),
 'gigantes-street-food':lens('#681e1c','#ffad44','brick','La cocina','Capa a capa','Ver la carta',[-.352,1.75,.41,10.38,.135,.117],[-.541,1.886,1.16,4.93,-.19,.119]),
 'autos-rs-montijo':lens('#0c223e','#8fc8ff','slate','El expositor','Al volante','Ver los coches',[-.27,1.13,0,8.36,.12,.17],[.4,.9,1,4.1,-.4,.18]),
 'jdc-gallery':lens('#503b37','#efc2b9','marble','El probador','Las prendas','Ver la colección',[-.15,1.961,.23,9.43,-.12,.129],[-.558,1.68,1.552,3.44,.244,.065]),
 '05-maquinaria':lens('#202b32','#ff8637','powder','El taller','El mecanismo','Ver la maquinaria',[0,1.31,.2,8.8,-.1,.17],[-.397,1.827,.448,4.76,-.3,.257]),
 'gonzalez-del-viejo':lens('#123750','#65bdff','granite','El banco de trabajo','La herramienta','Ir a la ferretería',[0,1.37,0,8.85,.1,.18],[.12,1.709,.402,5.217,-.273,.303])
};
